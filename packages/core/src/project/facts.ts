/**
 * What there is to say about an analysis, before any wording (spec §10.5–10.6). The iʿrāb gives
 * a group's role to its head word, so every word and group knows the edge whose role it
 * *carries*: its own, or its group's when it fills the group's head slot. Position, relations
 * and reading order are settled here once; the renderers (`irab.ts`, `narrative.ts`) only choose
 * words. Nothing here is analysis: it reads the learner's labels and tree.
 */
import { positionOf, readingOrder } from '../model/derive.ts';
import type {
  CompositionNode,
  Id,
  ImplicitNode,
  LeafNode,
  Node,
  Position,
  TermId,
} from '../model/doc.ts';
import type { View, ViewChild } from '../model/view.ts';
import { constructionOf, roleOf, rootClass } from '../registry/index.ts';

/** A relation said on the node it starts from. */
export interface RelationFact {
  type: TermId;
  /** The node at the other end. */
  to: Id;
}

interface NodeFacts {
  id: Id;
  /** The edge that attaches the node to its parent. */
  edge: ViewChild | undefined;
  /** The edge whose role the node carries in iʿrāb: its own, or its group's when it is the head. */
  carried: ViewChild | undefined;
  /** Head roles passed on the way down from that edge, outermost first («وهو مضاف»). */
  inner: TermId[];
  /** Case position (المحل) of the carried edge. */
  position: Position | undefined;
  /**
   * The sibling the node's own role is "of": the فعل of a فاعل, the حرف جر of a مجرور (the role's
   * `of` in the registry), else the head of its group (the منعوت of a نعت, the مضاف of a مضاف إليه).
   */
  of: Id | undefined;
  /** What a متعلِّق is connected with: a drawn تعلّق, else the sibling its role is "of". */
  attachTo: Id | undefined;
}

export interface WordFacts extends NodeFacts {
  kind: 'word';
  node: LeafNode | ImplicitNode;
  /** Place in reading order. */
  index: number;
  /** Relations that start at this word, in the document's order. */
  relations: RelationFact[];
  /**
   * For a hidden pronoun (مستتر): the word it is inside. Its clause's verb, looking out through
   * the groups the pronoun heads (ذو الحال + حال); else the word beside it (كائن).
   */
  inside: Id | undefined;
  /** The hidden pronouns inside this word, in reading order. */
  hidden: Id[];
  /** A drawn, active governor (rel/amil): a word of this view, or an abstract one (الابتداء). */
  governor: { node: Id } | { abstract: TermId } | undefined;
}

export interface GroupFacts extends NodeFacts {
  kind: 'group';
  node: CompositionNode;
  category: TermId | undefined;
  /** Does the construction name a head slot? A group without one gets its own iʿrāb sentence. */
  headed: boolean;
  members: ViewChild[];
  /** Reading-order index of the first and last word under the group (-1 when it has none). */
  first: number;
  last: number;
  /** A drawn تعلّق starting at the group; `to` is set when it reaches a node of this view. */
  attach: { to: Id | undefined } | undefined;
}

export interface Facts {
  view: View;
  /** Leaves and implicit nodes, in reading order. */
  words: WordFacts[];
  /** Groups, children before parents. */
  groups: GroupFacts[];
  get: (id: Id) => WordFacts | GroupFacts | undefined;
}

export function analysisFacts(view: View): Facts {
  const doc = view.doc;
  const order = readingOrder(view);
  const index = new Map(order.map((n, i) => [n.id, i]));

  // Relations by the node they are said on. The evidence for an elided word (rel/dalil) is said
  // on the elided word, whichever way it was drawn.
  const relations = new Map<Id, RelationFact[]>();
  const attach = new Map<Id, { to: Id | undefined }>();
  const governors = new Map<Id, { node: Id } | { abstract: TermId }>();
  for (const rel of view.relations) {
    if (rel.type === 'rel/amil') {
      const active = !rel.attrs?.status || rel.attrs.status === 'active';
      if (active && 'node' in rel.to && !governors.has(rel.to.node)) {
        if ('abstract' in rel.from) governors.set(rel.to.node, { abstract: rel.from.abstract });
        else if ('node' in rel.from && doc.nodes[rel.from.node])
          governors.set(rel.to.node, { node: rel.from.node });
      }
      continue; // said on the governed word, not as a relation of the governor
    }
    if (!('node' in rel.from)) continue;
    const toNode = 'node' in rel.to && doc.nodes[rel.to.node] ? rel.to.node : undefined;
    if (rel.type === 'rel/taalluq' && !attach.has(rel.from.node))
      attach.set(rel.from.node, { to: toNode });
    if (!toNode) continue;
    let from = rel.from.node;
    let to = toNode;
    if (
      rel.type === 'rel/dalil' &&
      doc.nodes[to]?.kind === 'implicit' &&
      doc.nodes[from]?.kind !== 'implicit'
    )
      [from, to] = [to, from];
    const list = relations.get(from);
    if (list) list.push({ type: rel.type, to });
    else relations.set(from, [{ type: rel.type, to }]);
  }

  const byId = new Map<Id, WordFacts | GroupFacts>();
  const groups: GroupFacts[] = [];

  /** Reading-order index of the first word under each node visited (-1 when it has none). */
  const firstOf = new Map<Id, number>();

  /** Visits a node; returns the reading-order index of the last word under it. */
  const visit = (
    n: Node,
    edge: ViewChild | undefined,
    carried: ViewChild | undefined,
    inner: TermId[],
    of: Id | undefined,
  ): number => {
    const position = carried ? positionOf(view, carried.node.id) : undefined;
    const attachTo = attach.get(n.id)?.to ?? (edge?.role === 'role/mutaalliq' ? of : undefined);
    if (n.kind === 'leaf' || n.kind === 'implicit') {
      const at = index.get(n.id) ?? -1;
      firstOf.set(n.id, at);
      byId.set(n.id, {
        kind: 'word',
        id: n.id,
        node: n,
        index: at,
        edge,
        carried,
        inner,
        position,
        of,
        attachTo,
        relations: relations.get(n.id) ?? [],
        inside: undefined,
        hidden: [],
        governor: governors.get(n.id),
      });
      return at;
    }
    if (n.kind !== 'composition') return -1;
    const cx = constructionOf(n.construction);
    const headRole = cx?.head ?? null;
    const members = view.children(n);
    let last = -1;
    let first = -1;
    const head = headRole ? members.find((m) => m.role === headRole) : undefined;
    for (const c of members) {
      const wanted = roleOf(c.role)?.of;
      const whose =
        (wanted && members.find((m) => m !== c && m.role && wanted.includes(m.role))) ||
        (head !== c ? head : undefined);
      // The group's role goes to its head; the head's own role is said after it.
      const below =
        headRole && c.role === headRole && carried
          ? visit(c.node, c, carried, [...inner, c.role], whose?.node.id)
          : visit(c.node, c, c, [], whose?.node.id);
      if (below > last) last = below;
      const start = firstOf.get(c.node.id) ?? -1;
      if (start >= 0 && (first < 0 || start < first)) first = start;
    }
    firstOf.set(n.id, first);
    const facts: GroupFacts = {
      kind: 'group',
      id: n.id,
      node: n,
      edge,
      carried,
      inner,
      position,
      of,
      attachTo,
      category: cx?.category ?? undefined,
      headed: !!headRole,
      members,
      first,
      last,
      attach: attach.get(n.id),
    };
    byId.set(n.id, facts);
    groups.push(facts);
    return last;
  };
  for (const r of view.roots) visit(r, undefined, undefined, [], undefined);

  // Hidden pronouns and the words they are inside.
  const isWord = (k: ViewChild) => k.node.kind === 'leaf' || k.node.kind === 'implicit';
  const isVerb = (k: ViewChild) =>
    k.role === 'role/fiil' ||
    ((k.node.kind === 'leaf' || k.node.kind === 'implicit') &&
      rootClass(k.node.wordClass) === 'fiil');
  const isParticle = (k: ViewChild) =>
    !!k.role && (k.role.startsWith('role/harf_') || k.role.startsWith('role/adat_'));
  for (const n of order) {
    if (n.kind !== 'implicit' || (n.implicitKind !== 'mustatir' && n.implicitKind !== 'contained'))
      continue;
    let beside: ViewChild | undefined;
    let host: Node | undefined;
    let at = n.id;
    for (let depth = 0; depth < 8 && !host; depth++) {
      const parent = view.parentOf.get(at)?.parent;
      if (!parent) break;
      const others = view.children(parent).filter((k) => k.node.id !== at && isWord(k));
      host = others.find(isVerb)?.node;
      if (depth === 0) beside = others.find((k) => !isParticle(k));
      if (constructionOf(parent.construction)?.category === 'cat/jumla') break;
      at = parent.id;
    }
    const inside = byId.get((host ?? beside?.node)?.id ?? '');
    const self = byId.get(n.id);
    if (inside?.kind === 'word' && self?.kind === 'word') {
      self.inside = inside.id;
      inside.hidden.push(n.id);
    }
  }

  return {
    view,
    words: order.flatMap((n) => {
      const w = byId.get(n.id);
      return w?.kind === 'word' ? [w] : [];
    }),
    groups,
    get: (id) => byId.get(id),
  };
}
