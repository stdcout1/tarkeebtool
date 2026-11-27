/**
 * Turns a book file (and its chapter files) into what the database stores: the book's details,
 * its contents with position ranges, and its sentences in order. Nothing is fixed silently:
 * every problem comes back as an issue with a path such as `qisas › story 1 › part 4 ›
 * sentence 3`, and a book with any issue is not imported.
 */
import type { z } from 'zod';
import { checkImportText } from '../text/importCheck.ts';
import {
  BOOK_FORMAT,
  BookFile,
  type BookFileT,
  type ChapterEntryT,
  ChapterFile,
  LegacyBookFile,
  type SentenceEntryT,
} from './format.ts';
import {
  type BookContents,
  type ContentsChapter,
  type ContentsGroup,
  type ContentsNames,
  DEFAULT_NAMES,
} from './outline.ts';

export interface BookIssue {
  path: string;
  message: string;
}

export interface AssembledSentence {
  position: number;
  text: string;
  reference: string | null;
  kind: 'heading' | 'text';
  /** A spec example to start from (docs/tarkib-spec/examples). */
  analysis?: string;
}

export interface AssembledBook {
  slug: string;
  /** English title: only as the source gives it or a person wrote it. */
  title: string | null;
  titleAr: string | null;
  shortTitle: string;
  author: string | null;
  source: string | null;
  license: string | null;
  sortOrder: number;
  contents: BookContents;
  sentences: AssembledSentence[];
}

export type AssembleResult =
  | { ok: true; book: AssembledBook }
  | { ok: false; slug: string | null; issues: BookIssue[] };

/** Reads a chapter file named by `{ "file": … }` (the caller owns the file system). */
export type ReadChapter = (file: string) => unknown;

const zodIssues = (where: string, err: z.ZodError): BookIssue[] =>
  err.issues.map((i) => ({
    path: [where, ...i.path.map(String)].filter(Boolean).join(' › '),
    message: i.message,
  }));

/** A pre-format file: flat sentences with explicit positions, which must run 1, 2, 3… */
function fromLegacy(json: unknown, issues: BookIssue[]): BookFileT | null {
  const parsed = LegacyBookFile.safeParse(json);
  if (!parsed.success) {
    issues.push(...zodIssues('', parsed.error));
    return null;
  }
  const b = parsed.data;
  b.sentences.forEach((s, i) => {
    if (s.position !== i + 1)
      issues.push({
        path: `${b.slug} › sentence ${i + 1}`,
        message: `position ${s.position} is out of order (expected ${i + 1})`,
      });
  });
  return {
    format: BOOK_FORMAT,
    slug: b.slug,
    title: b.title,
    titleAr: b.titleAr,
    source: b.source,
    license: b.license,
    sentences: b.sentences.map((s) => ({
      text: s.text,
      ...(s.reference ? { reference: s.reference } : {}),
      ...(s.analysis ? { analysis: s.analysis } : {}),
    })),
  };
}

function reference(s: SentenceEntryT): string | null {
  if (s.reference !== undefined) return s.reference || null;
  const parts = [s.page ? `p. ${s.page}` : null, s.quote ?? null].filter(Boolean);
  return parts.length ? parts.join(' · ') : null;
}

export function assembleBook(json: unknown, readChapter?: ReadChapter): AssembleResult {
  const issues: BookIssue[] = [];
  const isNew =
    typeof json === 'object' && json !== null && 'format' in (json as Record<string, unknown>);
  let book: BookFileT | null = null;
  if (isNew) {
    const parsed = BookFile.safeParse(json);
    if (parsed.success) book = parsed.data;
    else issues.push(...zodIssues('', parsed.error));
  } else {
    book = fromLegacy(json, issues);
  }
  if (!book) return { ok: false, slug: slugOf(json), issues };
  const slug = book.slug;

  const names: ContentsNames = {
    chapter: book.names?.chapter ?? DEFAULT_NAMES.chapter,
    section: book.names?.section ?? DEFAULT_NAMES.section,
    sentence: book.names?.sentence ?? DEFAULT_NAMES.sentence,
  };

  // Resolve chapter files.
  const chapters: ChapterEntryT[] = [];
  for (const c of book.chapters ?? []) {
    if (!('file' in c)) {
      chapters.push(c);
      continue;
    }
    const where = `${slug} › ${c.file}`;
    if (!readChapter) {
      issues.push({ path: where, message: 'chapter files can only be read from a folder' });
      continue;
    }
    let raw: unknown;
    try {
      raw = readChapter(c.file);
    } catch (e) {
      issues.push({ path: where, message: `cannot read: ${(e as Error).message}` });
      continue;
    }
    const parsed = ChapterFile.safeParse(raw);
    if (!parsed.success) {
      issues.push(...zodIssues(where, parsed.error));
      continue;
    }
    const d = parsed.data;
    chapters.push({
      key: d.key,
      num: d.num,
      title: d.title,
      titleAr: d.titleAr,
      titleLatin: d.titleLatin,
      provenance: d.provenance,
      sections: d.sections,
      sentences: d.sentences,
    });
  }

  if (!!book.chapters === !!book.sentences)
    issues.push({ path: slug, message: 'a book has either chapters or sentences, not both' });
  if (!book.title && !book.titleAr)
    issues.push({ path: slug, message: 'a book needs a title or titleAr' });
  /** `provenance` may only speak of fields the object has. */
  const checkProvenance = (obj: object, path: string) => {
    const o = obj as Record<string, unknown> & { provenance?: Record<string, unknown> };
    for (const field of Object.keys(o.provenance ?? {}))
      if (field === 'provenance' || o[field] === undefined || o[field] === null)
        issues.push({ path, message: `provenance names "${field}", which is not set here` });
  };
  checkProvenance(book, slug);

  const sentences: AssembledSentence[] = [];
  const take = (list: SentenceEntryT[], path: string) => {
    for (const [i, s] of list.entries()) {
      const at = `${path} › sentence ${i + 1}`;
      if (s.text !== s.text.trim())
        issues.push({ path: at, message: `leading or trailing space: “${s.text}”` });
      for (const problem of checkImportText(s.text))
        issues.push({ path: at, message: `${problem.message}: “${s.text}”` });
      sentences.push({
        position: sentences.length + 1,
        text: s.text,
        reference: reference(s),
        kind: s.kind ?? 'text',
        ...(s.analysis ? { analysis: s.analysis } : {}),
      });
    }
  };
  const group = (
    g: {
      key: string;
      num?: string | undefined;
      title?: string | undefined;
      titleAr?: string | undefined;
    },
    from: number,
  ): ContentsGroup => ({
    key: g.key,
    num: g.num ?? null,
    title: g.title ?? null,
    titleAr: g.titleAr ?? null,
    from,
    to: sentences.length,
  });
  const untitled = (g: { title?: string | undefined; titleAr?: string | undefined }) =>
    !g.title && !g.titleAr;

  const contentsChapters: ContentsChapter[] = [];
  const chapterKeys = new Set<string>();
  for (const c of chapters) {
    const path = `${slug} › ${names.chapter.one} ${c.num ?? c.key}`;
    if (chapterKeys.has(c.key)) issues.push({ path, message: `chapter key "${c.key}" repeats` });
    chapterKeys.add(c.key);
    if (!!c.sections === !!c.sentences)
      issues.push({ path, message: 'a chapter has either sections or sentences, not both' });
    if (untitled(c)) issues.push({ path, message: 'a chapter needs a title or titleAr' });
    checkProvenance(c, path);
    const from = sentences.length + 1;
    const sections: ContentsGroup[] = [];
    const sectionKeys = new Set<string>();
    for (const s of c.sections ?? []) {
      const spath = `${path} › ${names.section.one} ${s.num ?? s.key}`;
      if (sectionKeys.has(s.key))
        issues.push({ path: spath, message: `section key "${s.key}" repeats` });
      sectionKeys.add(s.key);
      if (untitled(s)) issues.push({ path: spath, message: 'a section needs a title or titleAr' });
      checkProvenance(s, spath);
      const sfrom = sentences.length + 1;
      take(s.sentences, spath);
      sections.push(group(s, sfrom));
    }
    if (c.sentences) take(c.sentences, path);
    contentsChapters.push({ ...group(c, from), sections });
  }
  if (book.sentences) take(book.sentences, slug);

  if (issues.length) return { ok: false, slug, issues };
  return {
    ok: true,
    book: {
      slug,
      title: book.title ?? null,
      titleAr: book.titleAr ?? null,
      shortTitle: book.shortTitle ?? book.title ?? slug,
      author: book.author ?? null,
      source: book.source ?? null,
      license: book.license ?? null,
      sortOrder: book.order ?? 100,
      contents: { names, total: sentences.length, chapters: contentsChapters },
      sentences,
    },
  };
}

function slugOf(json: unknown): string | null {
  const s = (json as { slug?: unknown } | null)?.slug;
  return typeof s === 'string' ? s : null;
}
