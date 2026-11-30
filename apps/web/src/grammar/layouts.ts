import {
  type GraphLayout,
  type GraphView,
  isUserTerm,
  layoutGraph,
  type MapOpen,
  registry,
  viewGraph,
} from '@tarkeeb/core';
import { elkEngine } from './elk.ts';
import { viewKey } from './routes.ts';

const openKey = (open: MapOpen | undefined) => {
  if (!open) return 'all';
  const k = (s: ReadonlySet<string> | 'all' | undefined) =>
    s === undefined || s === 'all' ? '*' : [...s].sort().join(',');
  return `${k(open.families)}|${k(open.classes)}|${k(open.cats)}`;
};

const cache = new Map<string, Promise<GraphLayout>>();

/**
 * The learner's terms in the registry (applyOverlay), as one string: what changes the graph, unlike
 * `registryVersion`, which also counts overlays that change nothing.
 */
export function termsKey(): string {
  const own = [...registry.roles, ...registry.constructions, ...registry.classes].filter((t) =>
    isUserTerm(t.id),
  );
  return own.length ? JSON.stringify(own) : '';
}

/** `open` folds the map and the focus view; the other views have nothing to fold. */
const folds = (view: GraphView) => view.kind === 'map' || view.kind === 'focus';

const keyOf = (view: GraphView, open?: MapOpen) =>
  `${termsKey()}#${viewKey(view)}#${folds(view) ? openKey(open) : ''}`;

/**
 * A view laid out (the map or a focus view folded by `open`; undefined draws everything, as in
 * the files). Cached
 * per set of the learner's terms, so their terms loading or changing lays it out again.
 */
export function layoutFor(view: GraphView, open?: MapOpen): Promise<GraphLayout> {
  const key = keyOf(view, open);
  let hit = cache.get(key);
  if (!hit) {
    const g = viewGraph(view, open);
    hit = elkEngine().then((elk) => layoutGraph(g, elk));
    hit.catch(() => cache.delete(key));
    cache.set(key, hit);
  }
  return hit;
}

// Laying out ahead (what a hover or the map's first paint makes likely next), one at a time, so a
// click's own layout waits behind at most one of them in the worker.
const ahead: { key: string; run: () => Promise<unknown> }[] = [];
let busy = false;
/** How many guesses to keep; older ones are dropped. */
const AHEAD_MAX = 12;

function pump() {
  if (busy) return;
  const job = ahead.shift();
  if (!job) return;
  busy = true;
  job
    .run()
    .catch(() => {})
    .finally(() => {
      busy = false;
      pump();
    });
}

/** Lays a view out in the background, if it isn't already; `soon` puts it first (a hover). */
export function layoutAhead(view: GraphView, open?: MapOpen, soon = false) {
  const key = keyOf(view, open);
  if (cache.has(key)) return;
  const i = ahead.findIndex((j) => j.key === key);
  if (i >= 0) ahead.splice(i, 1);
  const job = { key, run: () => layoutFor(view, open) };
  if (soon) ahead.unshift(job);
  else ahead.push(job);
  ahead.length = Math.min(ahead.length, AHEAD_MAX);
  pump();
}
