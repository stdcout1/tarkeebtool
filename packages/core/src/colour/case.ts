import { headEdges } from '../graph/nodes.ts';
import type { Analysis, Case, Id } from '../schema/analysis.ts';
import { roleById } from '../tagsets/index.ts';

/**
 * Case of a node (HANDOFF §5c): the role's case; a follower takes its head's case
 * (resolved through confirmed edges). A phrase with a role takes that role's case; phrases
 * without one and unlabelled parts are `none`.
 */
export function caseResolver(a: Analysis): (id: Id) => Case {
  const roleOf = new Map<Id, string | undefined>();
  for (const w of a.words) for (const s of w.segments) roleOf.set(s.id, s.role);
  for (const p of a.phrases) roleOf.set(p.id, p.role);
  const heads = headEdges(a);

  const resolve = (id: Id, seen: Set<Id>): Case => {
    const role = roleById(roleOf.get(id));
    if (!role) return 'none';
    if (role.case !== 'follow') return role.case;
    const head = heads.get(id)?.head;
    if (head === undefined || seen.has(head)) return 'none';
    seen.add(head);
    return resolve(head, seen);
  };
  return (id) => resolve(id, new Set([id]));
}

/** A link is coloured by its dependent. */
export function edgeCase(a: Analysis): (edgeId: Id) => Case {
  const caseOf = caseResolver(a);
  const byId = new Map(a.edges.map((e) => [e.id, e]));
  return (edgeId) => {
    const e = byId.get(edgeId);
    return e ? caseOf(e.dep) : 'none';
  };
}
