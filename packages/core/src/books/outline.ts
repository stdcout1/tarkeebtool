/**
 * A book's contents as stored (`books.contents`) and served: chapters and sections with the
 * positions they span. Positions are the book's sentence numbers, 1…total, inclusive ranges.
 * The helpers name a place in a book the way the Library and the editor's toolbar show it.
 */

export interface Noun {
  one: string;
  many: string;
}

export interface ContentsNames {
  chapter: Noun;
  section: Noun;
  sentence: Noun;
}

export interface ContentsGroup {
  key: string;
  num: string | null;
  /** English title: only as the source gives it or a person wrote it, never machine-made. */
  title: string | null;
  titleAr: string | null;
  /** First and last position, inclusive. */
  from: number;
  to: number;
}

export interface ContentsChapter extends ContentsGroup {
  /** Empty when the chapter holds its sentences directly. */
  sections: ContentsGroup[];
}

export interface BookContents {
  names: ContentsNames;
  total: number;
  /** Empty for a book that holds its sentences directly. */
  chapters: ContentsChapter[];
}

export const DEFAULT_NAMES: ContentsNames = {
  chapter: { one: 'chapter', many: 'chapters' },
  section: { one: 'section', many: 'sections' },
  sentence: { one: 'sentence', many: 'sentences' },
};

/** A chapter with no sections and more sentences than this is shown in runs of `RUN`. */
export const RUN_OVER = 60;
export const RUN = 20;

export const capitalise = (s: string) => (s ? s[0]?.toUpperCase() + s.slice(1) : s);

/** "1 story", "184 sentences". */
export const countOf = (n: number, noun: Noun) => `${n} ${n === 1 ? noun.one : noun.many}`;

/** The contents of a book stored before it had any (a flat list of sentences). */
export function flatContents(total: number): BookContents {
  return { names: DEFAULT_NAMES, total, chapters: [] };
}

export interface BookPlace {
  shortTitle: string;
  title: string | null;
  contents: BookContents | null;
}

export interface Where {
  chapter: ContentsChapter | null;
  section: ContentsGroup | null;
  /** 1-based place in the smallest group that holds the sentence, and that group's size. */
  index: number;
  size: number;
  /** Toolbar, first line: "Qisas 1.4", with the English title when there is one ("Qisas 2:
   * Long"). Arabic titles are not used here; the contents panel shows them. */
  label: string;
  /** "Sentence 2". */
  title: string;
  /** Toolbar, second line: "Sentence 2 of 13". */
  line: string;
  /** "Story 1: Sayyiduna Ibrahim › Part 1.4". */
  phrase: string;
}

const inside = (g: ContentsGroup, position: number) => position >= g.from && position <= g.to;

/** The chapter and section holding a position (null where the book has none). */
export function locate(contents: BookContents, position: number) {
  const chapter = contents.chapters.find((c) => inside(c, position)) ?? null;
  const section = chapter?.sections.find((s) => inside(s, position)) ?? null;
  return { chapter, section };
}

/** "Part 1.4", "Story 1: Sayyiduna Ibrahim", "Title page"; null with no number or English title. */
function named(noun: Noun, g: ContentsGroup): string | null {
  const num = g.num ? `${capitalise(noun.one)} ${g.num}` : null;
  if (num && g.title) return `${num}: ${g.title}`;
  return num ?? g.title;
}

export function where(book: BookPlace, position: number, total?: number): Where {
  const contents = book.contents ?? flatContents(total ?? position);
  const { chapter, section } = locate(contents, position);
  const group: ContentsGroup | null = section ?? chapter;
  const from = group?.from ?? 1;
  const to = group?.to ?? contents.total;
  const index = position - from + 1;
  const size = to - from + 1;
  const title = `${capitalise(contents.names.sentence.one)} ${index}`;
  let label = book.shortTitle;
  let phrase = book.title ?? book.shortTitle;
  if (chapter) {
    const num = section?.num ?? chapter.num;
    const name = section ? section.title : chapter.title;
    label = [book.shortTitle, num].filter(Boolean).join(' ') + (name ? `: ${name}` : '');
    phrase = [
      named(contents.names.chapter, chapter),
      section && named(contents.names.section, section),
    ]
      .filter(Boolean)
      .join(' › ');
    if (!phrase) phrase = book.title ?? book.shortTitle;
  }
  return { chapter, section, index, size, label, title, line: `${title} of ${size}`, phrase };
}

/** How a chapter's sentences are listed in the contents. */
export type ChapterBody =
  | { kind: 'sections'; groups: ContentsGroup[] }
  | { kind: 'runs'; groups: ContentsGroup[] }
  | { kind: 'squares'; from: number; to: number };

/** Runs of `RUN` over a span, numbered from the span's start: "Sentences 1–20". */
export function runsOf(from: number, to: number, names: ContentsNames): ContentsGroup[] {
  const out: ContentsGroup[] = [];
  for (let a = from; a <= to; a += RUN) {
    const b = Math.min(to, a + RUN - 1);
    const i = a - from + 1;
    const j = b - from + 1;
    out.push({
      key: `run-${i}`,
      num: `${i}–${j}`,
      title: `${capitalise(names.sentence.many)} ${i}–${j}`,
      titleAr: null,
      from: a,
      to: b,
    });
  }
  return out;
}

export function bodyOf(
  span: { from: number; to: number; sections?: ContentsGroup[] },
  names: ContentsNames,
): ChapterBody {
  if (span.sections?.length) return { kind: 'sections', groups: span.sections };
  if (span.to - span.from + 1 > RUN_OVER)
    return { kind: 'runs', groups: runsOf(span.from, span.to, names) };
  return { kind: 'squares', from: span.from, to: span.to };
}

/** "1 story · 211 sentences", or "5 sentences" for a book with no chapters. */
export function bookMeta(contents: BookContents | null, total: number): string {
  const c = contents ?? flatContents(total);
  const sentences = countOf(total, c.names.sentence);
  return c.chapters.length
    ? `${countOf(c.chapters.length, c.names.chapter)} · ${sentences}`
    : sentences;
}
