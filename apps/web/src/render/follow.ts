import type { Scene } from '@tarkeeb/core';
import { create } from 'zustand';
import { cubicBezier, DUR, EASE } from '../ui/motion.ts';

/**
 * The diagram's scroller on a phone (docs/HANDOFF-mobile.md §4h, phase 3): it follows the cursor,
 * keeps bracket labels in the part of their bracket that shows, and fades the edges that can
 * scroll. The pure pieces live here (unit-tested in follow.test.ts); Diagram.tsx runs them.
 */

/** What the diagram's view shares with the rest of the editor. `overview`: the whole sentence
 * scaled to the width (its button sits in the diagram's corner until the card header has room
 * for it, phase 2); `canOverview`: the sentence is wider than the scroller, so there is something
 * to zoom out of. `bottomInset`: the height a bottom sheet covers (phase 4 feeds it; 0 without
 * one); the cursor's node is kept 12 px above it. */
export const useDiagramView = create<{
  overview: boolean;
  canOverview: boolean;
  bottomInset: number;
}>(() => ({ overview: false, canOverview: false, bottomInset: 0 }));
export const setOverview = (overview: boolean) => useDiagramView.setState({ overview });
export const setBottomInset = (bottomInset: number) => useDiagramView.setState({ bottomInset });

/** Room kept between the cursor's node and a bottom sheet's top edge (§4h). */
export const ABOVE_SHEET = 12;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** The scroll offset that puts a box (x, width) in the middle of a view, clamped to the ends. */
export function centredLeft(x: number, width: number, view: number, scrollWidth: number): number {
  return clamp(Math.round(x + width / 2 - view / 2), 0, Math.max(0, scrollWidth - view));
}

/** The smallest scroll that shows a box whole (inside `pad` of each edge), or the scroll as is. */
export function nearestLeft(
  x: number,
  width: number,
  left: number,
  view: number,
  scrollWidth: number,
  pad = 0,
): number {
  const max = Math.max(0, scrollWidth - view);
  if (x - pad < left) return clamp(Math.floor(x - pad), 0, max);
  if (x + width + pad > left + view) return clamp(Math.ceil(x + width + pad - view), 0, max);
  return left;
}

/** One bracket's labels as a block: the construction label, its role, holes and the small
 * buttons beside them, and the bracket they belong under. */
export interface LabelBlock {
  /** The block's left and right edges, as laid out (centred under the bracket). */
  lo: number;
  hi: number;
  /** The bracket's extent: the block stays inside it while it fits. */
  x1: number;
  x2: number;
}

/** The blocks of a scene's brackets, in `S.brackets` order. `side` is the room the alternatives
 * marker (before the label) and the collapse button (after it) take. */
export function labelBlocks(S: Scene, side: { before: number; after: number }): LabelBlock[] {
  return S.brackets.map((b) => {
    const xs = [b.label.x, ...(b.role ? [b.role.x] : []), ...b.holes.map((h) => h.x)];
    const ends = [
      b.label.x + b.label.width,
      ...(b.role ? [b.role.x + b.role.width] : []),
      ...b.holes.map((h) => h.x + h.width),
    ];
    return {
      lo: Math.min(...xs) - (b.choiceId ? side.before : 0),
      hi: Math.max(...ends) + side.after,
      x1: b.x1,
      x2: b.x2,
    };
  });
}

/**
 * How far a bracket's labels move sideways so they show while the diagram scrolls (phase 3d):
 * into the visible part of the view, but never out of their own bracket. A block wider than its
 * bracket stays where it is; one wider than the view keeps its start edge in view.
 */
export function keepIn(b: LabelBlock, viewLeft: number, viewRight: number): number {
  const lo = Math.min(0, b.x1 - b.lo);
  const hi = Math.max(0, b.x2 - b.hi);
  const toLeft = viewRight - b.hi; // ≤ 0 when the block sticks out on the right
  const toRight = viewLeft - b.lo; // ≥ 0 when it sticks out on the left
  const inView = toRight > 0 ? toRight : toLeft < 0 ? Math.max(toLeft, toRight) : 0;
  return Math.round(clamp(inView, lo, hi));
}

/** The CSS custom property that carries bracket `i`'s sideways shift (set on the host). */
export const shiftVar = (i: number) => `--label-shift-${i}`;

const standard = cubicBezier(EASE.standard);

/**
 * Scrolls `el` sideways (or the page down) to `to` over `DUR.moderate` with `--ease-standard`,
 * frame by frame, or jumps with reduced motion (§5 row 47). `stop` ends it where it is.
 */
export function animateScroll(
  el: Element,
  axis: 'left' | 'top',
  to: number,
  reduced: boolean,
): { to: number; running: () => boolean; stop: () => void } {
  const prop = axis === 'left' ? 'scrollLeft' : 'scrollTop';
  const from = el[prop];
  if (reduced || Math.abs(to - from) < 1) {
    el[prop] = to;
    return { to, running: () => false, stop: () => {} };
  }
  let raf = 0;
  let done = false;
  const t0 = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / DUR.moderate);
    el[prop] = from + (to - from) * standard(t);
    if (t < 1) raf = requestAnimationFrame(step);
    else done = true;
  };
  raf = requestAnimationFrame(step);
  return {
    to,
    running: () => !done,
    stop: () => {
      done = true;
      cancelAnimationFrame(raf);
    },
  };
}
