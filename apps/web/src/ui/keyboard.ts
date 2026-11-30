import { useSyncExternalStore } from 'react';
import { isField } from './focus.ts';

/**
 * The phone's keyboard (docs/HANDOFF-mobile.md §4j; phase 5d). While a text field has focus and
 * the visual viewport ends above the layout viewport's bottom, the keyboard covers the rest. The
 * root element carries it for the stylesheets while it is up: `data-keyboard`, `--keyboard-inset`
 * (the height it covers), `--visible-top` and `--visible-height` (the part of the page that
 * shows). A sheet's bottom sits on it (`ui/Sheet`), the action bar stays away, the toast rises
 * above it, and a focused field in a sheet is scrolled into the part that shows. Nothing animates
 * (mobile §5: the keyboard's arrival never does).
 */

/** Less than this is the browser's own bars moving, not a keyboard. */
const MIN_INSET = 80;
/** A field scrolled into view keeps this much room from its scroller's edges (--space-md). */
const REVEAL_ROOM = 16;

let inset = 0;
let started = false;
let frame = 0;
const subs = new Set<() => void>();

const VARS = ['--keyboard-inset', '--visible-top', '--visible-height'] as const;

function measure() {
  frame = 0;
  const vv = window.visualViewport;
  const typing = isField(document.activeElement);
  // Pinch-zoomed, the visual viewport is smaller too: that is not a keyboard.
  const covered =
    vv && typing && Math.abs(vv.scale - 1) < 0.01
      ? Math.round(window.innerHeight - vv.offsetTop - vv.height)
      : 0;
  const next = covered >= MIN_INSET ? covered : 0;
  const root = document.documentElement;
  if (next && vv) {
    root.setAttribute('data-keyboard', '');
    root.style.setProperty('--keyboard-inset', `${next}px`);
    root.style.setProperty('--visible-top', `${Math.round(vv.offsetTop)}px`);
    root.style.setProperty('--visible-height', `${Math.round(vv.height)}px`);
  } else if (root.hasAttribute('data-keyboard')) {
    root.removeAttribute('data-keyboard');
    for (const v of VARS) root.style.removeProperty(v);
  }
  if (next !== inset) {
    inset = next;
    for (const s of subs) s();
  }
  // Once the sheet has its new height: the field into the part that shows.
  if (next) requestAnimationFrame(revealFocused);
}

const schedule = () => {
  if (!frame) frame = requestAnimationFrame(measure);
};

/** Starts watching (once): the visual viewport's size and scroll, and focus moving. */
export function watchKeyboard() {
  if (started || typeof window === 'undefined') return;
  started = true;
  window.visualViewport?.addEventListener('resize', schedule);
  window.visualViewport?.addEventListener('scroll', schedule);
  window.addEventListener('resize', schedule);
  document.addEventListener('focusin', schedule);
  document.addEventListener('focusout', schedule);
  schedule();
}

/** The height the keyboard covers at the bottom of the screen, in px (0 when it is down). */
export const keyboardInset = () => inset;

/** Calls `fn` whenever the keyboard comes up, goes or changes height. */
export function onKeyboard(fn: () => void): () => void {
  watchKeyboard();
  subs.add(fn);
  return () => subs.delete(fn);
}

/** The keyboard's height (0 when it is down); re-renders when it changes. */
export function useKeyboard(): number {
  return useSyncExternalStore(onKeyboard, keyboardInset, () => 0);
}

/** The focused field, if it is in a sheet: scrolled inside its scroller into the part that shows. */
export function revealFocused() {
  const field = document.activeElement;
  if (!(field instanceof HTMLElement) || !isField(field)) return;
  const sheet = field.closest('[data-sheet]');
  if (!sheet) return;
  let box = field.parentElement;
  while (box && sheet.contains(box)) {
    const y = getComputedStyle(box).overflowY;
    if ((y === 'auto' || y === 'scroll') && box.scrollHeight > box.clientHeight) break;
    box = box.parentElement;
  }
  if (!box || !sheet.contains(box)) return;
  const f = field.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  if (f.bottom > b.bottom - REVEAL_ROOM) box.scrollTop += f.bottom - (b.bottom - REVEAL_ROOM);
  else if (f.top < b.top + REVEAL_ROOM) box.scrollTop -= b.top + REVEAL_ROOM - f.top;
}
