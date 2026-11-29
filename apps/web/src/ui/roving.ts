import { type RefObject, useEffect } from 'react';
import { type KeyLike, type ListMotion, listMotion, matchKey } from '../editor/keymap.ts';
import { isField } from './focus.ts';

export { isField };

/**
 * The keyboard rules outside the diagram (labelling flow v2, carried to every screen): one Tab stop
 * per list with a roving tabindex, arrow keys and h j k l through it, `/` to the search, Esc clears
 * a search and then leaves it. Keys come from the one keymap table (keymap.ts, mode `list`).
 */

/** A modal is up: nothing behind it may answer a key. A modal sheet playing its exit is inert
 * and no longer counts (ui/Sheet). */
export const modalUp = () =>
  !!document.querySelector('dialog[open], [aria-modal="true"]:not([inert])');

const mid = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

/**
 * The item a list motion lands on, among `items` (in DOM order), from `from`. Left and right step
 * through DOM order (mirrored in a right-to-left container); up and down go to the nearest item on
 * the row above or below, by geometry, so grids and plain lists both work.
 */
export function gridStep(
  items: readonly HTMLElement[],
  from: Element | null,
  m: ListMotion,
  rtl = false,
): HTMLElement | null {
  const i = items.indexOf(from as HTMLElement);
  if (m === 'first') return items[0] ?? null;
  if (m === 'last') return items.at(-1) ?? null;
  if (i < 0) return items[0] ?? null;
  if (m === 'left' || m === 'right') {
    const forward = (m === 'right') !== rtl;
    return items[i + (forward ? 1 : -1)] ?? null;
  }
  const here = (items[i] as HTMLElement).getBoundingClientRect();
  const c = mid(here);
  const boxes = items.map((el) => ({ el, r: el.getBoundingClientRect() }));
  const beyond = boxes.filter(({ r }) =>
    m === 'down' ? mid(r).y > here.bottom - 1 : mid(r).y < here.top + 1,
  );
  if (!beyond.length) return null;
  const rowY =
    m === 'down'
      ? Math.min(...beyond.map(({ r }) => mid(r).y))
      : Math.max(...beyond.map(({ r }) => mid(r).y));
  const row = beyond.filter(({ r }) => Math.abs(mid(r).y - rowY) < here.height / 2);
  row.sort((a, b) => Math.abs(mid(a.r).x - c.x) - Math.abs(mid(b.r).x - c.x));
  return row[0]?.el ?? null;
}

/**
 * Arrow keys and h j k l among `items`: focuses the item it lands on and returns it, or null when
 * the key is not a list motion here (in a field, only ↑ ↓ count). Never acts on a modified key.
 */
export function rovingKey(
  e: KeyLike & { target: EventTarget | null; preventDefault: () => void },
  items: readonly HTMLElement[],
  opts: { rtl?: boolean; vertical?: boolean; horizontal?: boolean } = {},
): HTMLElement | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  const m = listMotion(e, isField(e.target));
  if (!m) return null;
  if (opts.vertical && (m === 'left' || m === 'right')) return null;
  if (opts.horizontal && (m === 'up' || m === 'down')) return null;
  const to = gridStep(items, e.target as Element, m, opts.rtl);
  if (!to) return null;
  e.preventDefault();
  to.focus();
  to.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  return to;
}

/** `/` goes to the page's search from anywhere on it (never from a field, never behind a modal). */
export function useSlashToSearch(search: RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (isField(e.target) || modalUp()) return;
      if (matchKey(e, 'list')?.id !== 'search') return;
      e.preventDefault();
      search.current?.focus();
      search.current?.select();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [search]);
}

/**
 * Keys in a page's search field: Esc clears it, a second Esc (empty) leaves it for the list; ↓
 * goes to the first result. `toList` focuses the list (and says whether there was anything).
 */
export function searchFieldKey(
  e: KeyLike & { preventDefault: () => void; stopPropagation: () => void },
  value: string,
  clear: () => void,
  toList: (where: 'first' | 'current') => boolean,
) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    if (value) clear();
    else toList('current');
    return;
  }
  if (e.key === 'ArrowDown' && toList('first')) e.preventDefault();
}
