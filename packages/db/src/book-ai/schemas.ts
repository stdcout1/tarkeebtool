/**
 * What the model is asked to return, as Zod objects: each one becomes the request's strict JSON
 * Schema (`z.toJSONSchema`) and checks the response. Kept small and flat on purpose; the book
 * format's own schemas (records, unions, patterns) are a poor fit for strict structured output.
 */
import { z } from 'zod';

export const LineRole = z
  .enum(['title', 'heading', 'body', 'note'])
  .describe(
    'title: the title page or a story title; heading: a numbered or centred part heading; body: the running text; note: anything that is not the text (running header, footnote, caption)',
  );

export const ReadLine = z.object({
  text: z
    .string()
    .describe(
      'The paragraph exactly as printed, wrapped lines joined with one space; without a heading number and without printed verse citations',
    ),
  role: LineRole,
  number: z.string().nullable().describe('A heading\'s printed number as printed ("١"), else null'),
  citations: z
    .array(z.string())
    .describe('Printed Qur\'an citations on this paragraph, as "السورة ٥٩" or "السورة ٧٢–٧٤"'),
});
export type ReadLineT = z.infer<typeof ReadLine>;

export const PageReading = z.object({
  printedPage: z.string().nullable().describe('The page number printed on the page, or null'),
  lines: z.array(ReadLine),
});
export type PageReadingT = z.infer<typeof PageReading>;

export const Verdict = z.object({
  id: z.string().describe('The disagreement id, as given'),
  choice: z
    .enum(['a', 'b', 'other', 'neither'])
    .describe(
      'a or b: that reading is exactly what is printed; other: neither is exact, give the printed line; neither: the line is not on the page at all',
    ),
  line: ReadLine.nullable().describe('The line as printed, when choice is "other"; else null'),
  confidence: z.enum(['high', 'low']).describe('low: the print is unclear, a person should look'),
  reason: z.string().describe('One short sentence: what differs and what the page shows'),
});
export type VerdictT = z.infer<typeof Verdict>;

export const Adjudication = z.object({ verdicts: z.array(Verdict) });

export const StructSentence = z.object({
  text: z
    .string()
    .describe('A piece of the text, letter for letter: one grammatical sentence, or a heading'),
  kind: z.enum(['heading', 'text']),
  note: z
    .string()
    .nullable()
    .describe('An editorial note in English for the maintainer (a likely misprint…), else null'),
});

export const StructSection = z.object({
  key: z.string().describe('"title" for the title page, else the part number in Western digits'),
  num: z.string().nullable().describe('"<chapter num>.<part number>", null for the title page'),
  titleAr: z.string().describe("The section's heading text"),
  sentences: z.array(StructSentence),
});

export const Structure = z.object({
  book: z.object({
    titleAr: z
      .string()
      .nullable()
      .describe("The book's own title if the pages print it, else null"),
    authorAr: z.string().nullable().describe('The author in Arabic if printed, else null'),
  }),
  chapter: z.object({
    key: z.string().describe('Lower-case Latin letters, digits and hyphens: "1"'),
    num: z.string().nullable(),
    titleAr: z.string().describe("The chapter's (story's) Arabic title"),
    titleLatin: z
      .string()
      .nullable()
      .describe(
        'A transliteration only if the PDF file name gives one, else null; never a translation',
      ),
  }),
  sections: z.array(StructSection),
  doubts: z
    .array(z.string())
    .describe(
      'Anything a person should check: an unclear split, a likely misprint, a text problem',
    ),
});
export type StructureT = z.infer<typeof Structure>;
