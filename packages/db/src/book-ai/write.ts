/**
 * The pipeline's outputs: the chapter file and its book.json (docs/book-format.md), and for the
 * person reviewing it, review.md (every disagreement and doubt) and report.json.
 */
import { readFile, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { BOOK_FORMAT, CHAPTER_FORMAT } from '@tarkeeb/core';
import type { Flag } from './guards.ts';
import type { StructureT } from './schemas.ts';
import type { PlacedSection } from './structure.ts';
import { diffLists, markWordDiff } from './text.ts';
import type { PageTranscript } from './transcribe.ts';

export const repoRoot = new URL('../../../../', import.meta.url).pathname;

export const schemaRef = (fromDir: string, which: 'book' | 'chapter') =>
  relative(fromDir, join(repoRoot, 'docs/book-format', `${which}.schema.json`));

export async function readJson(path: string): Promise<Record<string, unknown> | null> {
  if (!(await stat(path).catch(() => null))) return null;
  return JSON.parse(await readFile(path, 'utf8'));
}

export const json = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;

type Json = Record<string, unknown>;

function sentenceJson(s: PlacedSection['sentences'][number]): Json {
  return {
    text: s.text,
    ...(s.kind === 'heading' ? { kind: 'heading' } : {}),
    page: s.page,
    ...(s.quote ? { quote: s.quote } : {}),
    origin: s.origin,
    ...(s.note ? { note: s.note } : {}),
  };
}

export function chapterJson(o: {
  dir: string;
  structure: StructureT;
  sections: PlacedSection[];
  chapterSentences: boolean;
  pdfName: string;
}): Json {
  const c = o.structure.chapter;
  const body = o.chapterSentences
    ? { sentences: (o.sections[0]?.sentences ?? []).map(sentenceJson) }
    : {
        sections: o.sections.map((s) => ({
          key: s.key,
          ...(s.num ? { num: s.num } : {}),
          titleAr: s.titleAr,
          sentences: s.sentences.map(sentenceJson),
        })),
      };
  return {
    $schema: schemaRef(o.dir, 'chapter'),
    format: CHAPTER_FORMAT,
    key: c.key,
    ...(c.num ? { num: c.num } : {}),
    titleAr: c.titleAr,
    ...(c.titleLatin
      ? {
          titleLatin: c.titleLatin,
          provenance: {
            titleLatin: { from: `The source PDF's file name: ${o.pdfName}`, checked: false },
          },
        }
      : {}),
    ...body,
  };
}

export const aiSource = (pdfName: string, model: string, review: string) =>
  `AI-transcribed from ${pdfName} by ${model}: two independent readings of each page image, ` +
  'their disagreements decided by the model on a third look, then split into sentences by the ' +
  `model (a program checked that it only split the text). Not proofread by a person; see ${review}.`;

/** A book.json for a book that has none yet, from what its pages print. */
export function newBookJson(o: {
  dir: string;
  slug: string;
  file: string;
  structure: StructureT;
  source: string;
  model: string;
}): Json {
  const { titleAr, authorAr } = o.structure.book;
  const from = { from: `The title page, read by ${o.model}`, checked: false };
  const provenance: Json = {};
  if (titleAr) provenance.titleAr = from;
  if (authorAr) provenance.authorAr = from;
  return {
    $schema: schemaRef(o.dir, 'book'),
    format: BOOK_FORMAT,
    slug: o.slug,
    titleAr: titleAr ?? null,
    ...(authorAr ? { authorAr } : {}),
    source: o.source,
    license: null,
    ...(Object.keys(provenance).length ? { provenance } : {}),
    chapters: [{ file: o.file }],
  };
}

/** The target book with this chapter listed (appended if new). Null if nothing changes. */
export function withChapter(book: Json, file: string): Json | null {
  if (Array.isArray(book.sentences))
    throw new Error('the book holds sentences directly, so it cannot take a chapter file');
  const chapters = (book.chapters as Json[] | undefined) ?? [];
  if (chapters.some((c) => c.file === file)) return null;
  return { ...book, chapters: [...chapters, { file }] };
}

/** A copy of the target book that holds only the new chapter, under its own slug. */
export function scratchBookJson(o: {
  original: Json | null;
  dir: string;
  slug: string;
  file: string;
  structure: StructureT;
  source: string;
  model: string;
}): Json {
  const scratchSlug = `${o.slug}-ai`;
  if (!o.original)
    return newBookJson({ ...o, slug: scratchSlug, source: o.source, model: o.model });
  const provenance = { ...((o.original.provenance as Json | undefined) ?? {}) };
  delete provenance.shortTitle;
  const short = (o.original.shortTitle ?? o.original.titleLatin ?? o.slug) as string;
  return {
    ...o.original,
    $schema: schemaRef(o.dir, 'book'),
    slug: scratchSlug,
    shortTitle: `${short} (AI)`,
    source: o.source,
    order: ((o.original.order as number | undefined) ?? 100) + 1,
    ...(Object.keys(provenance).length ? { provenance } : { provenance: undefined }),
    chapters: [{ file: o.file }],
  };
}

/** The sentence texts of a chapter file, in order. */
export function chapterTexts(chapter: Json | null): string[] {
  if (!chapter) return [];
  const own = (chapter.sentences as Json[] | undefined) ?? [];
  const inSections = ((chapter.sections as Json[] | undefined) ?? []).flatMap(
    (s) => (s.sentences as Json[]) ?? [],
  );
  return [...own, ...inSections].map((s) => s.text as string);
}

export interface TextDiff {
  same: number;
  removed: number;
  added: number;
  hunks: { was: string[]; now: string[] }[];
}

export function diffTexts(was: string[], now: string[]): TextDiff {
  const ops = diffLists(was, now);
  const out: TextDiff = { same: 0, removed: 0, added: 0, hunks: [] };
  let hunk: { was: string[]; now: string[] } | null = null;
  for (const o of ops) {
    if (o.op === 'same') {
      out.same++;
      hunk = null;
      continue;
    }
    if (!hunk) {
      hunk = { was: [], now: [] };
      out.hunks.push(hunk);
    }
    if (o.op === 'del') {
      out.removed++;
      hunk.was.push(o.a as string);
    } else {
      out.added++;
      hunk.now.push(o.b as string);
    }
  }
  return out;
}

const quoteLine = (s: string | null | undefined) => (s ? `“${s}”` : '—');

export function reviewMarkdown(o: {
  chapterFile: string;
  pdfName: string;
  model: string;
  pages: PageTranscript[];
  printed: Map<number, string>;
  flags: Flag[];
  doubts: string[];
  splitDoubts: string[];
  diff: { against: string; diff: TextDiff } | null;
}): string {
  const out: string[] = [];
  const disputes = o.pages.reduce((n, p) => n + p.disputes.length, 0);
  const low = o.pages.reduce(
    (n, p) => n + p.disputes.filter((d) => !d.verdict || d.verdict.confidence === 'low').length,
    0,
  );
  out.push(
    `# Review: ${o.chapterFile}`,
    '',
    `From \`${o.pdfName}\`, by \`${o.model}\`. Nothing here was checked by a person. Each page was`,
    'read twice, independently; every line the readings disagree on is below, with what the model',
    'decided on a third look. Check those against the page first: the lines both readings agree on',
    'are likelier to be right, but are not proven right.',
    '',
    `- ${disputes} disagreements, ${low} of them low-confidence or undecided`,
    `- ${o.flags.filter((f) => f.level === 'error').length} errors, ${o.flags.filter((f) => f.level === 'warning').length} warnings`,
    '',
    '## Checks',
    '',
  );
  if (!o.flags.length) out.push('All passed.', '');
  for (const f of o.flags)
    out.push(
      `- **${f.level}** ${f.page === null ? '' : `(PDF page ${f.page}) `}\`${f.code}\`: ${f.message}`,
    );
  if (o.flags.length) out.push('');
  out.push('## Disagreements between the two readings', '');
  for (const p of o.pages) {
    if (!p.disputes.length) continue;
    out.push(`### Page ${o.printed.get(p.pdfPage) ?? '?'} (PDF page ${p.pdfPage})`, '');
    for (const d of p.disputes) {
      const marked = d.a && d.b ? markWordDiff(d.a.text, d.b.text) : { a: d.a?.text, b: d.b?.text };
      const meta = (l: typeof d.a) =>
        l && (l.role !== 'body' || l.number || l.citations.length)
          ? ` _(${[l.role, l.number && `number ${l.number}`, l.citations.length && l.citations.join(', ')].filter(Boolean).join('; ')})_`
          : '';
      const v = d.verdict;
      const verdict = !v
        ? '**undecided**: kept A, or B where A has no line'
        : `**${v.choice}**${v.choice === 'other' ? ` ${quoteLine(v.line?.text)}` : ''} (${v.confidence === 'low' ? '**low confidence**' : 'high confidence'}): ${v.reason}`;
      out.push(
        `- **${d.id}**, after ${quoteLine(d.after)}`,
        `  - A: ${quoteLine(marked.a)}${meta(d.a)}`,
        `  - B: ${quoteLine(marked.b)}${meta(d.b)}`,
        `  - → ${verdict}`,
      );
    }
    out.push('');
  }
  if (!disputes) out.push('None.', '');
  out.push('## Sentence splits to glance at', '');
  const all = [...o.doubts.map((d) => `model: ${d}`), ...o.splitDoubts];
  out.push(...(all.length ? all.map((d) => `- ${d}`) : ['None.']), '');
  if (o.diff) {
    const { diff, against } = o.diff;
    out.push(
      `## Against \`${against}\``,
      '',
      `${diff.same} sentences the same, ${diff.removed} only in \`${against}\`, ${diff.added} only in the new text.`,
      '',
    );
    for (const h of diff.hunks) {
      if (h.was.length === 1 && h.now.length === 1) {
        const m = markWordDiff(h.was[0] as string, h.now[0] as string);
        out.push(`- was: “${m.a}”<br>now: “${m.b}”`);
      } else
        out.push(
          `- ${[...h.was.map((t) => `was: “${t}”`), ...h.now.map((t) => `now: “${t}”`)].join('<br>')}`,
        );
    }
    out.push('');
  }
  return `${out.join('\n')}\n`;
}
