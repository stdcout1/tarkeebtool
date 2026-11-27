/** Small text helpers for the AI book pipeline: normalising, digits, counting, diffing. */

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN = '۰۱۲۳۴۵۶۷۸۹';

/** NFC, tatweel and bidi controls dropped, whitespace collapsed. Never touches letters or marks. */
export function normalizeLine(s: string): string {
  return s
    .normalize('NFC')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    .replace(/\u0640/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function toWesternDigits(s: string): string {
  return s.replace(/[٠-٩۰-۹]/g, (d) => {
    const i = ARABIC_INDIC.indexOf(d);
    return String(i >= 0 ? i : PERSIAN.indexOf(d));
  });
}

export function toArabicDigits(s: string): string {
  return s.replace(/[0-9]/g, (d) => ARABIC_INDIC[Number(d)] as string);
}

const MARKS = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g;
/** Letters only: marks, punctuation, digits dropped; spaces kept (single). */
export function lettersOnly(s: string): string {
  return normalizeLine(
    s
      .normalize('NFKC')
      .replace(MARKS, '')
      .replace(/[^\u0621-\u064A\u0671-\u06D3\s]/g, ' '),
  );
}

/**
 * Arabic letters counted without the alef and hamza family (ا أ إ آ ء ؤ ئ ى) or tatweel. A damaged PDF text
 * layer turns marks into stray أ and drops others, so this count survives it; it is a length
 * check only, never a source of text.
 */
export function skeletonCount(s: string): number {
  let n = 0;
  for (const ch of s.normalize('NFKC'))
    if (ch >= '\u0621' && ch <= '\u064A' && ch !== '\u0640' && !'اأإآءؤئى'.includes(ch)) n++;
  return n;
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++)
      cur[j] = Math.min(
        (prev[j] as number) + 1,
        (cur[j - 1] as number) + 1,
        (prev[j - 1] as number) + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    prev = cur;
  }
  return prev[b.length] as number;
}

/** 1 for equal, 0 for nothing in common, on letters only. */
export function similarity(a: string, b: string): number {
  const x = lettersOnly(a);
  const y = lettersOnly(b);
  const len = Math.max(x.length, y.length);
  return len ? 1 - levenshtein(x, y) / len : 1;
}

export type DiffOp<T> = { op: 'same' | 'del' | 'add'; a?: T; b?: T };

/** Longest-common-subsequence diff of two lists. */
export function diffLists<T>(a: T[], b: T[], eq: (x: T, y: T) => boolean = Object.is): DiffOp<T>[] {
  const n = a.length;
  const m = b.length;
  const lcs = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      (lcs[i] as number[])[j] = eq(a[i] as T, b[j] as T)
        ? ((lcs[i + 1] as number[])[j + 1] as number) + 1
        : Math.max((lcs[i + 1] as number[])[j] as number, (lcs[i] as number[])[j + 1] as number);
  const out: DiffOp<T>[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (eq(a[i] as T, b[j] as T)) out.push({ op: 'same', a: a[i++], b: b[j++] });
    else if (((lcs[i + 1] as number[])[j] as number) >= ((lcs[i] as number[])[j + 1] as number))
      out.push({ op: 'del', a: a[i++] });
    else out.push({ op: 'add', b: b[j++] });
  }
  while (i < n) out.push({ op: 'del', a: a[i++] });
  while (j < m) out.push({ op: 'add', b: b[j++] });
  return out;
}

/** Two readings of a line with the words that differ marked ⟦…⟧, for a person to compare. */
export function markWordDiff(a: string, b: string): { a: string; b: string } {
  const ops = diffLists(a.split(' '), b.split(' '));
  const left: string[] = [];
  const right: string[] = [];
  for (const o of ops) {
    if (o.op === 'same') {
      left.push(o.a as string);
      right.push(o.b as string);
    } else if (o.op === 'del') left.push(`⟦${o.a}⟧`);
    else right.push(`⟦${o.b}⟧`);
  }
  return { a: left.join(' '), b: right.join(' ') };
}
