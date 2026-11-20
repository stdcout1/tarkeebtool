import type { Analysis, Edge, Id } from '../schema/analysis.ts';
import { headEdges, segmentsInOrder } from './nodes.ts';

export interface Suggestion {
  /** Stable key, used to dismiss a suggestion. */
  key: string;
  edge: Edge;
  /** Role the dependent takes when the suggestion is accepted. */
  role: string;
  /** The حرف جر the suggestion follows. */
  headText: string;
}

/**
 * Suggestions (HANDOFF §3b, v1 rule): an ism right after a حرف جر that has no dependent
 * yet is its مجرور — suggest role ism_majrur and a `gen` link to the preposition.
 */
export function suggestions(a: Analysis, dismissed: ReadonlySet<string> = new Set()): Suggestion[] {
  const heads = headEdges(a);
  const hasDependent = new Set([...heads.values()].map((e) => e.head));
  const segs = segmentsInOrder(a);
  const out: Suggestion[] = [];
  segs.forEach((s, i) => {
    const prev = segs[i - 1];
    if (prev?.role !== 'harf_jarr' || hasDependent.has(prev.id) || heads.has(s.id)) return;
    const fits = s.role === 'ism_majrur' || (!s.role && s.type === 'ism');
    if (!fits) return;
    const key = `gen:${s.id}:${prev.id}`;
    if (dismissed.has(key)) return;
    out.push({
      key,
      role: 'ism_majrur',
      headText: prev.text,
      edge: {
        id: `suggested-${s.id}`,
        dep: s.id,
        head: prev.id,
        relation: 'gen',
        status: 'suggested',
      },
    });
  });
  return out;
}

export const suggestionFor = (a: Analysis, segId: Id, dismissed?: ReadonlySet<string>) =>
  suggestions(a, dismissed).find((s) => s.edge.dep === segId);
