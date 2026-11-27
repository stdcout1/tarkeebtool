/**
 * The structured book format (`tarkeeb-book/1`): what an import pipeline writes and the seed
 * reads. A book holds chapters (or, when it is short, sentences directly); a chapter holds
 * sections or sentences; a section holds sentences. Order in the file is reading order, and it
 * gives every sentence its position (1…N) in the book. A chapter may live in a file of its own
 * (`tarkeeb-chapter/1`), so a pipeline can emit one story at a time.
 *
 * The contract for writers is docs/book-format.md; the JSON Schemas beside it are generated from
 * these objects (`npm run book-schema`).
 */
import { z } from 'zod';

export const BOOK_FORMAT = 'tarkeeb-book/1' as const;
export const CHAPTER_FORMAT = 'tarkeeb-chapter/1' as const;

const Noun = z
  .strictObject({
    one: z.string().min(1).describe('Singular, lower case: "story"'),
    many: z.string().min(1).describe('Plural, lower case: "stories"'),
  })
  .describe('How the book names a level, in English');

export const BookNames = z
  .strictObject({
    chapter: Noun.optional(),
    section: Noun.optional(),
    sentence: Noun.optional(),
  })
  .describe('Defaults: chapter/chapters, section/sections, sentence/sentences');

export const SentenceEntry = z
  .strictObject({
    text: z
      .string()
      .min(1)
      .describe('The Arabic sentence, NFC, exactly as printed; it must pass the import check'),
    kind: z
      .enum(['heading', 'text'])
      .optional()
      .describe('"heading" for a title line kept as a sentence (default "text")'),
    page: z.string().optional().describe('Page in the source: "4" or "8–9"'),
    quote: z.string().optional().describe('Where a quotation comes from: "الأنبياء ٥٩"'),
    reference: z
      .string()
      .optional()
      .describe('A free-text locator, used as is instead of one built from page and quote'),
    analysis: z
      .string()
      .optional()
      .describe('A worked analysis to start from: a file in docs/tarkib-spec/examples'),
    origin: z
      .string()
      .optional()
      .describe('Provenance: where this entry came from ("transcription 42", "p. 6 line 3")'),
    note: z.string().optional().describe('An editorial note (not shown to learners)'),
  })
  .describe('One sentence: the unit a learner analyses');

/** Where one field's value came from, and whether anyone has checked it. */
export const FieldProvenance = z
  .strictObject({
    from: z
      .string()
      .min(1)
      .describe('Where the value came from: "the title page", "the source PDF\'s file name"'),
    checked: z
      .boolean()
      .optional()
      .describe('Checked against the source or an edition (default false)'),
    note: z.string().optional(),
  })
  .describe("Where one field's value came from");

const provenance = z
  .record(z.string(), FieldProvenance)
  .optional()
  .describe(
    'Where this object\'s fields came from, by field name: { "author": { "from": "…", "checked": false } }',
  );

const titleLatin = z
  .string()
  .min(1)
  .optional()
  .describe(
    'The Arabic title in Latin letters: a transliteration ("Qiṣaṣ an-Nabiyyīn"), not a translation',
  );

const groupFields = {
  key: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .describe('Stable id, unique among its siblings: "1", "title", "ex01"'),
  num: z.string().optional().describe('The number shown in the contents: "1", "3.1"'),
  title: z
    .string()
    .min(1)
    .optional()
    .describe(
      'English title, only as the source gives it or a person wrote it; never machine-translated (leave it out instead)',
    ),
  titleAr: z.string().optional().describe('Arabic title as printed'),
  titleLatin,
  provenance,
};

export const SectionEntry = z
  .strictObject({ ...groupFields, sentences: z.array(SentenceEntry).min(1) })
  .describe('A section of a chapter');

const chapterFields = {
  ...groupFields,
  sections: z.array(SectionEntry).min(1).optional().describe('Either sections…'),
  sentences: z.array(SentenceEntry).min(1).optional().describe('…or sentences, not both'),
};

export const ChapterEntry = z.strictObject(chapterFields).describe('A chapter (or story, surah…)');

export const ChapterRef = z
  .strictObject({
    file: z
      .string()
      .regex(/^[^/\\]+\.json$/)
      .describe('A tarkeeb-chapter/1 file in the same folder as book.json'),
  })
  .describe('A chapter kept in a file of its own');

export const ChapterFile = z
  .strictObject({
    $schema: z.string().optional(),
    format: z.literal(CHAPTER_FORMAT),
    ...chapterFields,
  })
  .describe('One chapter in a file of its own (tarkeeb-chapter/1)');

export const BookFile = z
  .strictObject({
    $schema: z.string().optional(),
    format: z.literal(BOOK_FORMAT),
    slug: z
      .string()
      .regex(/^[a-z0-9-]+$/)
      .describe('Unique id and URL part; never change it once learners have work in the book'),
    title: z
      .string()
      .min(1)
      .optional()
      .describe(
        'English title, only as the source gives it or a person wrote it; never machine-translated',
      ),
    titleAr: z.string().nullable().optional().describe('Arabic title'),
    titleLatin,
    shortTitle: z
      .string()
      .optional()
      .describe('Used in labels: "Qisas 1.4" (default: title, else slug)'),
    author: z.string().nullable().optional().describe('The author, in Latin letters'),
    authorAr: z.string().optional().describe('The author, in Arabic'),
    source: z.string().nullable().optional().describe('Where the text came from, and how'),
    license: z.string().nullable().optional(),
    order: z.number().int().optional().describe('Place in the Library, low first (default 100)'),
    names: BookNames.optional(),
    provenance,
    chapters: z
      .array(z.union([ChapterRef, ChapterEntry]))
      .min(1)
      .optional()
      .describe('Either chapters…'),
    sentences: z
      .array(SentenceEntry)
      .min(1)
      .optional()
      .describe('…or, for a short book, sentences directly'),
  })
  .describe('A book (tarkeeb-book/1)');

/** The flat shape books had before `tarkeeb-book/1`: still read, so old files keep importing. */
export const LegacyBookFile = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  titleAr: z.string().nullable().default(null),
  source: z.string().nullable().default(null),
  license: z.string().nullable().default(null),
  sentences: z
    .array(
      z.object({
        position: z.number().int().min(1),
        text: z.string().min(1),
        reference: z.string().nullable().default(null),
        analysis: z.string().optional(),
      }),
    )
    .min(1),
});

export type BookFileT = z.infer<typeof BookFile>;
export type ChapterEntryT = z.infer<typeof ChapterEntry>;
export type SectionEntryT = z.infer<typeof SectionEntry>;
export type SentenceEntryT = z.infer<typeof SentenceEntry>;
export type NounT = z.infer<typeof Noun>;
