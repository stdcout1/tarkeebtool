/**
 * Progress of an analysis, for the card's status and the sentence list. Not a grammar check:
 * it only counts what the learner has filled in (every part classified, every edge given a role,
 * every group given a construction, no empty slots), in the current view.
 */
import type { AnalysisDoc } from './doc.ts';
import { makeView, type ViewSpec } from './view.ts';

export type AnalysisStatus = 'not_started' | 'in_progress' | 'complete';

export interface Progress {
  /** Leaves and implicit nodes. */
  parts: number;
  /** Of those, how many have a word class and a role. */
  labelled: number;
  /** Groups with no construction yet. */
  untypedGroups: number;
  /** Edges with no role or no filler (holes). */
  openEdges: number;
}

export function progress(doc: AnalysisDoc, spec: ViewSpec = {}): Progress {
  const v = makeView(doc, spec);
  let parts = 0;
  let labelled = 0;
  let untypedGroups = 0;
  let openEdges = 0;
  for (const n of v.reached) {
    if (n.kind === 'leaf' || n.kind === 'implicit') {
      parts++;
      if (n.wordClass && v.parentOf.get(n.id)?.child.role) labelled++;
    } else if (n.kind === 'composition') {
      if (!n.construction) untypedGroups++;
      for (const e of n.children) if (!e.childId || !e.role) openEdges++;
    }
  }
  return { parts, labelled, untypedGroups, openEdges };
}

export function docStatus(doc: AnalysisDoc): AnalysisStatus {
  const p = progress(doc);
  const touched =
    p.labelled > 0 ||
    Object.values(doc.nodes).some(
      (n) =>
        ((n.kind === 'leaf' || n.kind === 'implicit') && n.wordClass) ||
        (n.kind === 'composition' && n.construction && n.construction !== 'cx/nass') ||
        (n.kind === 'composition' && n.children.some((e) => e.role)),
    ) ||
    Object.keys(doc.relations).length > 0;
  if (!touched) return 'not_started';
  return p.labelled === p.parts && p.untypedGroups === 0 && p.openEdges === 0
    ? 'complete'
    : 'in_progress';
}
