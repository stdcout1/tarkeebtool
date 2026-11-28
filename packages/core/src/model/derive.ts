/**
 * Values derived from a view, never stored (spec §10.2): surface order, spans, discontinuity,
 * text of a subtree, the case position of an edge, and كبرى/صغرى.
 */
import { type CaseSpec, constructionOf, facetOf, findValue, roleOf } from '../registry/index.ts';
import type {
  AnalysisDoc,
  CompositionNode,
  Id,
  ImplicitNode,
  LeafNode,
  Node,
  Position,
  Segment,
} from './doc.ts';
import type { View, ViewChild } from './view.ts';

/** Segments in surface order (by offset). */
export function segmentsInOrder(doc: AnalysisDoc): Segment[] {
  return Object.values(doc.segments).sort(
    (a, b) => a.span.start - b.span.start || a.span.end - b.span.end,
  );
}

/** The exact text of a segment. */
export const segmentText = (doc: AnalysisDoc, s: Segment) =>
  doc.source.text.slice(s.span.start, s.span.end);

/**
 * A segment as its own word: the restored form when one is set (عمّ → عن + ما, gap G6), else the
 * written text. The iʿrāb names each part by it; the diagram and the narrative show what is
 * written.
 */
export const segmentWord = (doc: AnalysisDoc, s: Segment) => s.restored ?? segmentText(doc, s);

/** Leaves (and implicit nodes) under a node in this view, in child (canonical) order. */
export function terminals(view: View, n: Node): Node[] {
  if (n.kind === 'leaf' || n.kind === 'implicit') return [n];
  if (n.kind !== 'composition') return [];
  return view.children(n).flatMap((c) => terminals(view, c.node));
}

/**
 * Leaves and implicit nodes of the view in reading order: a leaf at its segment; an implicit
 * node beside its anchor (before it, inside it, or after it), or at the end when it has none.
 * Implicit nodes at one place keep the order in which the view reaches them.
 */
export function readingOrder(view: View): (LeafNode | ImplicitNode)[] {
  const segs = Object.values(view.doc.segments).sort((a, b) => a.span.start - b.span.start);
  const segIndex = new Map(segs.map((s, i) => [s.id, i]));
  const at: { n: LeafNode | ImplicitNode; order: number }[] = [];
  view.reached.forEach((n, k) => {
    if (n.kind === 'leaf') at.push({ n, order: segIndex.get(n.segmentId) ?? 0 });
    else if (n.kind === 'implicit') {
      const a = n.anchor ? segIndex.get(n.anchor.segmentId) : undefined;
      const side = n.anchor?.side ?? 'after';
      at.push({
        n,
        order:
          a === undefined
            ? segs.length + k
            : a + (side === 'before' ? -0.5 : side === 'inside' ? 0.25 : 0.5) + k * 0.001,
      });
    }
  });
  return at.sort((x, y) => x.order - y.order).map((x) => x.n);
}

/** Surface indexes (in `segmentsInOrder`) of the leaves under a node. */
export function leafPositions(view: View, n: Node): number[] {
  const order = new Map(segmentsInOrder(view.doc).map((s, i) => [s.id, i]));
  return terminals(view, n)
    .flatMap((t) => (t.kind === 'leaf' ? [order.get(t.segmentId) ?? -1] : []))
    .filter((i) => i >= 0);
}

/** A composition is discontinuous when its leaves leave a gap in surface order (spec §8). */
export function isDiscontinuous(view: View, n: Node): boolean {
  const pos = [...new Set(leafPositions(view, n))].sort((a, b) => a - b);
  return pos.length > 0 && (pos.at(-1) as number) - (pos[0] as number) + 1 !== pos.length;
}

/** Display text of an implicit node: its taqdīr text, or ∅. */
export const implicitText = (n: Node) => (n.kind === 'implicit' ? (n.text ?? '∅') : '');

/**
 * The surface of a subtree as the narrative prints it: leaves of
 * one written word are joined without a space; implicit nodes appear in parentheses.
 */
export function surfaceText(view: View, n: Node): string {
  const doc = view.doc;
  let out = '';
  let last: number | null | undefined;
  let first = true;
  for (const t of terminals(view, n)) {
    let w: string;
    let wi: number | null;
    if (t.kind === 'leaf') {
      const s = doc.segments[t.segmentId] as Segment;
      w = segmentText(doc, s);
      wi = s.wordIndex;
    } else {
      w = `(${implicitText(t)})`;
      wi = null;
    }
    out += wi !== null && !first && wi === last ? w : (out ? ' ' : '') + w;
    last = wi;
    first = false;
  }
  return out;
}

const CASES = new Set<Position>(['rafa', 'nasb', 'jarr', 'jazm', 'none']);

/**
 * Case position (المحل) of a node in its parent (spec §10.2): the edge override wins; else the
 * role's case; a follower takes the position of what it follows (the group's head); a role whose
 * case depends on its construction (`by_construction`) has none unless overridden. Undefined
 * when the node has no parent or no role.
 */
export function positionOf(view: View, nodeId: Id, seen = new Set<Id>()): Position | undefined {
  const p = view.parentOf.get(nodeId);
  if (!p || seen.has(nodeId)) return undefined;
  seen.add(nodeId);
  if (p.child.edge.position) return p.child.edge.position;
  const spec: CaseSpec | undefined = roleOf(p.child.role)?.case;
  if (!spec) return undefined;
  if (CASES.has(spec as Position)) return spec as Position;
  if (spec === 'follows') return followedPosition(view, p.parent, nodeId, seen);
  return undefined;
}

/**
 * The followed position: the position of the follower group (whose head is what is followed),
 * or, for a follower attached directly in a clause, nothing known.
 */
function followedPosition(
  view: View,
  group: CompositionNode,
  _from: Id,
  seen: Set<Id>,
): Position | undefined {
  const cx = constructionOf(group.construction);
  if (cx?.kind === 'phrase' || cx?.kind === 'compound') return positionOf(view, group.id, seen);
  return undefined;
}

/** The child holding a construction's head slot (spec §10.5), if any. */
export function headChild(view: View, n: CompositionNode): ViewChild | undefined {
  const head = constructionOf(n.construction)?.head;
  return head ? view.children(n).find((c) => c.role === head) : undefined;
}

/** Is the node a clause, looking through groups that take their category from their head? */
function yieldsClause(view: View, n: Node): boolean {
  if (n.kind !== 'composition') return false;
  const cx = constructionOf(n.construction);
  if (cx?.category === 'cat/jumla') return true;
  if (cx?.category !== 'by_children') return false;
  const h = headChild(view, n);
  return !!h && yieldsClause(view, h.node);
}

/**
 * وظيفة الجملة (facet/clause_function, derived; spec §3): what a clause is in its host, from the
 * role of its edge. Most roles fix the value. A follower (`follows`) is التابعة لمفرد when what it
 * follows is not a clause, else لجملة لها محل or لما لا محل له by what it follows. جواب الشرط
 * depends on the edge's position, so it is unknown until that is set. The followed clause itself
 * (the head of a coordination, badal or tawkid group) has the function of its group. Undefined
 * for anything that is not a clause.
 */
export function clauseFunctionOf(view: View, nodeId: Id, seen = new Set<Id>()): string | undefined {
  const p = view.parentOf.get(nodeId);
  if (!p || seen.has(nodeId) || !yieldsClause(view, p.child.node)) return undefined;
  seen.add(nodeId);
  const group = p.parent;
  const head = headChild(view, group);
  const spec = roleOf(p.child.role)?.clause_function;
  if (!spec) {
    const byChildren = constructionOf(group.construction)?.category === 'by_children';
    return byChildren && head?.node.id === nodeId
      ? clauseFunctionOf(view, group.id, seen)
      : undefined;
  }
  if (typeof spec === 'object') {
    const pos = positionOf(view, nodeId);
    return pos ? spec.by_position[pos] : undefined;
  }
  if (spec !== 'follows') return spec;
  if (!head || head.node.id === nodeId) return undefined;
  if (!yieldsClause(view, head.node)) return 'tabia_li_mufrad';
  const groupFn = clauseFunctionOf(view, group.id, seen);
  const known = groupFn
    ? findValue(facetOf('facet/clause_function')?.values, groupFn)?.mahall
    : undefined;
  const pos = positionOf(view, group.id);
  const mahall = known ?? (pos ? pos !== 'none' : undefined);
  if (mahall === undefined) return undefined;
  return mahall ? 'tabia_li_jumla_dhat_mahall' : 'tabia_li_ma_la_mahall';
}

/** كبرى / صغرى (facet/complexity, derived): kubra if a khabar is a clause; sughra if it is one. */
export function complexityOf(view: View, n: CompositionNode): string | undefined {
  const isClause = (x: Node) =>
    x.kind === 'composition' && constructionOf(x.construction)?.category === 'cat/jumla';
  if (!isClause(n)) return undefined;
  const khabars = new Set(['role/khabar', 'role/khabar_kana', 'role/khabar_inna']);
  const kubra = view.children(n).some((c) => c.role && khabars.has(c.role) && isClause(c.node));
  const role = view.parentOf.get(n.id)?.child.role;
  const sughra = !!role && khabars.has(role);
  return kubra && sughra ? 'kubra_wa_sughra' : kubra ? 'kubra' : sughra ? 'sughra' : 'none';
}
