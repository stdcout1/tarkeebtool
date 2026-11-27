/** The last sentence opened in the editor, for the vocab bank's "Back to sentence n". */
export interface LastSentence {
  href: string;
  position: number;
  bookTitle: string;
  /** "Sentence 3": numbered within its section, as the editor shows it. */
  title?: string;
}

/** "Back to sentence 3". */
export const backLabel = (s: LastSentence) =>
  `Back to ${(s.title ?? `Sentence ${s.position}`).toLowerCase()}`;

const KEY = 'tarkeeb:last-sentence';

export function rememberSentence(s: LastSentence) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Storage may be unavailable (private mode); the back link then goes to "/".
  }
}

export function lastSentence(): LastSentence | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as LastSentence) : null;
  } catch {
    return null;
  }
}

/** Signing out forgets it: the next learner on this browser starts from their own work. */
export function forgetSentence() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was stored.
  }
}

/**
 * Where a page's Back goes: the Library when the learner came from there (router state
 * `{ from: 'library' }`) or has opened no sentence yet, else the last sentence.
 */
export function backTarget(state: unknown) {
  const fromLibrary = (state as { from?: string } | null)?.from === 'library';
  const s = lastSentence();
  if (fromLibrary || !s) return { href: '/', label: 'Back to the library', bookTitle: 'Tarkeeb' };
  return { href: s.href, label: backLabel(s), bookTitle: s.bookTitle };
}
