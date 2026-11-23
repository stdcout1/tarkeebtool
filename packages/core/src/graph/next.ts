import type { Analysis, Id } from '../schema/analysis.ts';

/**
 * The next part without a role after `afterId`, in reading order (words, then their segments),
 * wrapping round to the start. Hidden-word segments count. Null when every part has a role.
 * (docs/HANDOFF-labelling-flow.md §3d)
 */
export function nextUnlabelled(a: Analysis, afterId: Id): Id | null {
  const parts = a.words.flatMap((w) => w.segments);
  const start = parts.findIndex((s) => s.id === afterId);
  for (let k = 1; k <= parts.length; k++) {
    const s = parts[(start + k) % parts.length];
    if (s && !s.role) return s.id;
  }
  return null;
}
