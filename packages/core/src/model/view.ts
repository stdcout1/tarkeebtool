/**
 * Views (spec §10.1 layer 4): one alternative per choice node, picked directly or through a
 * named reading, falling back to each choice's first alternative. A view yields a plain forest
 * plus the relations active under the selection. Renderers and projections only see views.
 */
import type {
  AnalysisDoc,
  ChoiceNode,
  CompositionNode,
  Id,
  Node,
  Relation,
  RoleEdge,
  TermId,
} from './doc.ts';

export interface ViewSpec {
  readingId?: Id;
  /** Explicit picks (choiceId → alternativeId); they win over the reading. */
  select?: Record<Id, Id>;
}

/** A resolved child: the edge, the node it reaches (choices resolved), and its role there. */
export interface ViewChild {
  edge: RoleEdge;
  /** The choice node between the edge and the node, if any. */
  choiceId?: Id;
  node: Node;
  /** The edge's role, or the selected alternative's role when it overrides it. */
  role: TermId | null;
  qualifiers: TermId[];
}

export interface View {
  doc: AnalysisDoc;
  /** choiceId → selected alternativeId, for every choice node. */
  selection: Record<Id, Id>;
  /** Follows choice nodes down to the selected node. */
  resolve: (id: Id) => Node;
  /** Children of a composition with choices resolved (holes are skipped). */
  children: (n: CompositionNode) => ViewChild[];
  /** Roots of the forest, resolved. */
  roots: Node[];
  /** Structural parent of each node reached in this view, with the edge that attaches it. */
  parentOf: ReadonlyMap<Id, { parent: CompositionNode; child: ViewChild }>;
  /** Relations active in this view (alternative-scoped ones only under their alternative). */
  relations: Relation[];
  /** Nodes reached in this view, in pre-order. */
  reached: Node[];
}

export function selectionFor(doc: AnalysisDoc, spec: ViewSpec = {}): Record<Id, Id> {
  const reading = spec.readingId ? doc.readings?.[spec.readingId] : undefined;
  const out: Record<Id, Id> = {};
  for (const n of Object.values(doc.nodes)) {
    if (n.kind !== 'choice') continue;
    const want = spec.select?.[n.id] ?? reading?.select[n.id];
    const alt = n.alternatives.find((a) => a.id === want) ?? n.alternatives[0];
    if (alt) out[n.id] = alt.id;
  }
  return out;
}

const selectedAlt = (c: ChoiceNode, selection: Record<Id, Id>) =>
  c.alternatives.find((a) => a.id === selection[c.id]) ?? c.alternatives[0];

export function makeView(doc: AnalysisDoc, spec: ViewSpec = {}): View {
  const selection = selectionFor(doc, spec);

  const resolve = (id: Id): Node => {
    let n = doc.nodes[id] as Node;
    const seen = new Set<Id>();
    while (n?.kind === 'choice' && !seen.has(n.id)) {
      seen.add(n.id);
      const alt = selectedAlt(n, selection);
      if (!alt) break;
      n = doc.nodes[alt.nodeId] as Node;
    }
    return n;
  };

  const children = (n: CompositionNode): ViewChild[] =>
    n.children.flatMap((edge) => {
      if (!edge.childId || !doc.nodes[edge.childId]) return [];
      const direct = doc.nodes[edge.childId] as Node;
      let role = edge.role;
      let qualifiers = edge.qualifiers ?? [];
      let choiceId: Id | undefined;
      if (direct.kind === 'choice') {
        choiceId = direct.id;
        const alt = selectedAlt(direct, selection);
        if (alt && alt.role !== undefined) role = alt.role;
        if (alt?.qualifiers) qualifiers = alt.qualifiers;
      }
      const node = resolve(edge.childId);
      return node ? [{ edge, choiceId, node, role, qualifiers }] : [];
    });

  const parentOf = new Map<Id, { parent: CompositionNode; child: ViewChild }>();
  const reached: Node[] = [];
  const seen = new Set<Id>();
  const walk = (n: Node) => {
    if (seen.has(n.id)) return;
    seen.add(n.id);
    reached.push(n);
    if (n.kind !== 'composition') return;
    for (const c of children(n)) {
      if (!parentOf.has(c.node.id)) parentOf.set(c.node.id, { parent: n, child: c });
      walk(c.node);
    }
  };
  const roots = doc.roots.map(resolve).filter(Boolean);
  for (const r of roots) walk(r);

  // Alternative-scoped relations hold only while their alternative is selected.
  const inactive = new Set<Id>();
  for (const n of Object.values(doc.nodes)) {
    if (n.kind !== 'choice') continue;
    for (const a of n.alternatives) {
      if (a.id !== selection[n.id]) for (const r of a.relationIds ?? []) inactive.add(r);
    }
  }
  const relations = Object.values(doc.relations).filter((r) => !inactive.has(r.id));

  return { doc, selection, resolve, children, roots, parentOf, relations, reached };
}

/** Every view of a document: all combinations of choice selections (for checks and tests). */
export function allSelections(doc: AnalysisDoc): Record<Id, Id>[] {
  const choices = Object.values(doc.nodes).filter((n): n is ChoiceNode => n.kind === 'choice');
  let combos: Record<Id, Id>[] = [{}];
  for (const c of choices) {
    combos = combos.flatMap((sel) => c.alternatives.map((a) => ({ ...sel, [c.id]: a.id })));
  }
  return combos;
}
