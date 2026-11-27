import type { Deploy } from './deploys.ts';

/**
 * The newest deploy this browser has shown on the What's new page. Per browser, not per account,
 * and kept on sign-out: it only decides the Library's dot and the page's "New" pills.
 */
const KEY = 'tarkeeb:whats-new-seen';

export function seenId(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function markSeen(id: string) {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // Storage may be unavailable (private mode); the dot then shows on every visit.
  }
}

/** Is there a deploy this browser hasn't shown yet? With nothing stored, yes. */
export const hasUnseen = (deploys: readonly Deploy[], seen: string | null) =>
  deploys[0] !== undefined && deploys[0].id !== seen;

/**
 * The deploys newer than the one last shown. With nothing stored, or an id that is no longer
 * listed, only the newest counts: a first visit shouldn't mark the whole history as new.
 */
export function newSince(deploys: readonly Deploy[], seen: string | null): Set<string> {
  const at = seen === null ? -1 : deploys.findIndex((d) => d.id === seen);
  const count = at === -1 ? Math.min(1, deploys.length) : at;
  return new Set(deploys.slice(0, count).map((d) => d.id));
}
