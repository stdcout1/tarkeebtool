import type { Analysis, Id, Phrase, Segment } from '../schema/analysis.ts';

export type NodeKind = 'segment' | 'phrase' | 'hidden';

/** Segments in reading order (hidden words included where they sit). */
export function segmentsInOrder(a: Analysis): Segment[] {
  return a.words.flatMap((w) => w.segments);
}

export function segmentIndex(a: Analysis): Map<Id, number> {
  return new Map(segmentsInOrder(a).map((s, i) => [s.id, i]));
}

/** Every id an edge may point at, with its kind. */
export function nodeKinds(a: Analysis): Map<Id, NodeKind> {
  const kinds = new Map<Id, NodeKind>();
  for (const w of a.words) {
    if (w.kind === 'hidden') kinds.set(w.id, 'hidden');
    for (const s of w.segments) kinds.set(s.id, 'segment');
  }
  for (const p of a.phrases) kinds.set(p.id, 'phrase');
  return kinds;
}

/** Inclusive [start, end] segment-index span of a phrase, or null if it can't be resolved. */
export function phraseSpan(p: Phrase, index: Map<Id, number>): [number, number] | null {
  const from = index.get(p.from);
  const to = index.get(p.to);
  if (from === undefined || to === undefined || from > to) return null;
  return [from, to];
}

/** Map dependent → confirmed edge (first one wins if there are several). */
export function headEdges(a: Analysis) {
  const byDep = new Map<Id, Analysis['edges'][number]>();
  for (const e of a.edges) {
    if (e.status === 'confirmed' && !byDep.has(e.dep)) byDep.set(e.dep, e);
  }
  return byDep;
}
