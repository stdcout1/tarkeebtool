/** The last sentence opened in the editor, for the vocab bank's "Back to sentence n". */
export interface LastSentence {
  href: string;
  position: number;
  bookTitle: string;
}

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
