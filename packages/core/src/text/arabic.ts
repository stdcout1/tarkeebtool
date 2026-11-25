/** Harakat, tanween, shadda, sukun, dagger alif and other combining marks. */
const MARKS = /[ً-ٰٟ]/g;
const HARAKA = /[ً-ْ]/;

export const FATHA = 'َ';
export const SUKUN = 'ْ';

export const stripMarks = (s: string): string => s.replace(MARKS, '');

/** The last haraka/tanween/sukun on the final letter, or null if it carries none. */
export function finalMark(s: string): string | null {
  for (let i = s.length - 1; i >= 0; i--) {
    const ch = s[i] as string;
    if (HARAKA.test(ch)) return ch === 'ّ' ? null : ch; // skip shadda alone
    if (/[ٓ-ّٰٟ]/.test(ch)) continue;
    return null;
  }
  return null;
}

/** Replace the final mark with `mark` (or append it if the last letter is bare). */
export function withFinalMark(s: string, mark: string): string {
  const m = /[ً-ْ]+$/.exec(s);
  return (m ? s.slice(0, m.index) : s) + mark;
}
