/**
 * Tarkib analysis document model — draft v0.1.
 *
 * Layers (bottom to top):
 *   0. SourceText    the exact text, never rewritten by analysis
 *   1. Segments      user-made atomic units (morphemes, words), stand-off over the text
 *   2. Analysis      nodes (leaf | implicit | composition | choice) + role edges + relations
 *   3. Views         a selection of alternatives that yields one renderable forest
 *
 * The grammatical representation never stores layout. Renderers read a View.
 * Registry terms are referenced by stable string IDs ("role/fail"); custom terms use "user/...".
 */

export type Id = string; // ULID or UUIDv7, stable for the object's lifetime
export type TermId = string; // registry ID, e.g. "role/fail", "cx/murakkab_idafi", "user/role/x"
export type Position = 'rafa' | 'nasb' | 'jarr' | 'jazm' | 'none';

// ---------------------------------------------------------------- provenance & overrides

export interface Provenance {
  source: TermId | string; // "src/mughni" or free text
  locator?: string; // page, verse, section
  note?: string;
}

/** Silences one advisory on a node or edge. Kept and displayed, never discarded. */
export interface Override {
  rule: string; // advisory rule ID, e.g. "role/khabar#requires[0]"
  reason?: string;
  source?: Provenance;
  by?: string;
  at?: string; // ISO timestamp
}

export type AttrValue = string | string[];
export type AttrMap = Partial<Record<TermId, AttrValue>>;

// ---------------------------------------------------------------- layer 0: text

export interface SourceText {
  id: Id;
  text: string; // as entered; normalisation (NFC) happens at input, never later
  revision: number;
  locator?: { work?: string; ref?: string }; // e.g. { work: "Qur'an", ref: "56:75-77" }
  reading?: string; // qira'a or riwaya, e.g. "Hafs 'an 'Asim" — analyses are tied to a reading
}

// ---------------------------------------------------------------- layer 1: segments

export interface Segment {
  id: Id;
  sourceId: Id;
  /** UTF-16 offsets, half-open, aligned to grapheme-cluster boundaries (letter + its marks). */
  span: { start: number; end: number };
  /** W3C Web Annotation style quote, used to re-anchor after the text is edited. */
  quote: { exact: string; prefix?: string; suffix?: string };
  /**
   * Underlying form when orthography fuses morphemes or drops letters:
   * عمّ = عن + ما, لله = لِ + الله, ألّا = أنْ + لا. Spans may then overlap on the shared letter.
   */
  restored?: string;
  /** Index of the whitespace-delimited word the segment belongs to (derived). */
  wordIndex: number;
  /** Set when a text edit made the anchor unreliable; the user must confirm or repair. */
  stale?: boolean;
}

// ---------------------------------------------------------------- layer 2: nodes

interface NodeBase {
  id: Id;
  attrs?: AttrMap;
  notes?: string;
  provenance?: Provenance[];
  overrides?: Override[];
}

export interface LeafNode extends NodeBase {
  kind: 'leaf';
  segmentId: Id;
  wordClass?: TermId; // class/...
}

export interface ImplicitNode extends NodeBase {
  kind: 'implicit';
  /** 'contained' (v0.2): tarkib's "pronoun inside the verb", named by its independent form,
   *  used even when the pronoun is a visible suffix the user chose not to segment. */
  implicitKind: 'mustatir' | 'mahdhuf' | 'muqaddar' | 'contained';
  necessity?: 'wujuban' | 'jawazan';
  /** Taqdir text, optional on purpose: a class-only empty node is a legitimate analysis. */
  text?: string;
  wordClass?: TermId;
  /** Where the renderer draws it in linear order. */
  anchor?: { segmentId: Id; side: 'before' | 'after' | 'inside' };
}

export interface RoleEdge {
  id: Id;
  /** null = a hole: the slot exists (top-down editing) but has no filler yet. */
  childId: Id | null;
  /** null = unassigned role (allowed while editing). */
  role: TermId | null;
  qualifiers?: TermId[];
  /** Overrides the position derived from role + construction + governor. */
  position?: Position;
  overrides?: Override[];
}

export interface CompositionNode extends NodeBase {
  kind: 'composition';
  /** null = untyped group, a legitimate intermediate state. */
  construction: TermId | null;
  /** Child order here is canonical/editing order; surface order always comes from segments. */
  children: RoleEdge[];
  facets?: Partial<Record<TermId, string>>;
}

/**
 * An OR-node: alternative analyses (وجوه) of the same material.
 * A View selects exactly one alternative per choice node it reaches.
 */
export interface ChoiceNode extends NodeBase {
  kind: 'choice';
  label?: string; // e.g. "إعراب «هدى»"
  alternatives: Alternative[];
}

export interface Alternative {
  id: Id;
  label?: string; // e.g. "حال" / "خبر ثان"
  nodeId: Id; // root of the subtree used when this alternative is selected
  /**
   * Role (and qualifiers) of the incoming edge while this alternative is selected.
   * Lets an analysis vary only the role (حال vs خبر ثان) without duplicating the subtree.
   */
  role?: TermId | null;
  qualifiers?: TermId[];
  /** Relations that only hold under this alternative. */
  relationIds?: Id[];
  schools?: TermId[];
  provenance?: Provenance[];
}

export type Node = LeafNode | ImplicitNode | CompositionNode | ChoiceNode;

// ---------------------------------------------------------------- non-structural relations

export type Endpoint =
  | { node: Id }
  | { edge: Id }
  | { abstract: TermId } // "abstract/ibtida"
  | { external: { doc: Id; node?: Id; segment?: Id } }
  | { context: string }; // a dalil from context rather than from words

export interface Relation {
  id: Id;
  type: TermId; // rel/...
  from: Endpoint;
  to: Endpoint;
  attrs?: Record<string, string>;
  provenance?: Provenance[];
}

// ---------------------------------------------------------------- readings (linked choices)

/** A named, consistent selection across several choice nodes (e.g. one book's i'rab of a verse). */
export interface Reading {
  id: Id;
  label: string;
  select: Record<Id, Id>; // choiceNodeId -> alternativeId
  schools?: TermId[];
  provenance?: Provenance[];
}

// ---------------------------------------------------------------- the document

export interface AnalysisDoc {
  schema: 'tarkib-analysis@0.1' | 'tarkib-analysis@0.2';
  id: Id;
  registry: { name: 'tarkib-registry'; version: string; overlays?: string[] };
  source: SourceText;
  segments: Record<Id, Segment>;
  nodes: Record<Id, Node>;
  /** Structural forest roots in surface order (usually a single cx/nass). */
  roots: Id[];
  relations: Record<Id, Relation>;
  readings?: Record<Id, Reading>;
  meta?: {
    title?: string;
    schools?: TermId[];
    provenance?: Provenance[];
    createdBy?: string;
    updatedAt?: string;
  };
}

// ---------------------------------------------------------------- views

export interface ViewSpec {
  readingId?: Id;
  /** Explicit picks; fall back to each choice's first alternative. */
  select?: Record<Id, Id>;
  /** Relation types to draw; empty = none. */
  relations?: TermId[];
  labels?: 'tarkib' | 'irab' | 'both';
  /** Show computed governors (rel/amil) as dashed suggestions. Off by default. */
  showComputedGovernors?: boolean;
}

// ---------------------------------------------------------------- operations

export type EdgeTarget = { node: Id } | { edge: Id };

/**
 * Every edit is one of these. `apply` returns the new doc plus the inverse op, which the
 * undo stack stores. Ops preserve integrity invariants; they never enforce grammar.
 */
export type Op =
  | { op: 'segment.split'; segmentId: Id; cuts: number[]; newIds: Id[] }
  | { op: 'segment.merge'; segmentIds: Id[]; newId: Id }
  | { op: 'segment.setRestored'; segmentId: Id; restored?: string }
  | { op: 'leaf.create'; nodeId: Id; segmentId: Id; wordClass?: TermId }
  | {
      op: 'implicit.create';
      nodeId: Id;
      implicitKind: ImplicitNode['implicitKind'];
      text?: string;
      wordClass?: TermId;
      anchor?: ImplicitNode['anchor'];
    }
  | {
      op: 'group';
      nodeId: Id;
      childIds: Id[]; // may be non-adjacent: discontinuous groups are allowed
      edgeIds: Id[];
      construction?: TermId | null;
      roles?: (TermId | null)[];
    }
  | { op: 'ungroup'; nodeId: Id } // children move up to the former parent with role null
  | { op: 'construction.set'; nodeId: Id; construction: TermId | null }
  | { op: 'role.set'; edgeId: Id; role: TermId | null }
  | { op: 'qualifiers.set'; edgeId: Id; qualifiers: TermId[] }
  | { op: 'position.set'; edgeId: Id; position?: Position }
  | { op: 'slot.add'; parentId: Id; edgeId: Id; role: TermId; index?: number }
  | { op: 'slot.fill'; edgeId: Id; childId: Id }
  | { op: 'reparent'; nodeId: Id; newParentId: Id | null; edgeId?: Id; role?: TermId | null }
  | { op: 'node.delete'; nodeId: Id; mode: 'promoteChildren' | 'cascade' }
  | { op: 'attr.set'; target: EdgeTarget; attr: TermId; value?: AttrValue }
  | { op: 'facet.set'; nodeId: Id; facet: TermId; value?: string }
  | { op: 'relation.add'; relation: Relation }
  | { op: 'relation.remove'; relationId: Id }
  | { op: 'choice.wrap'; nodeId: Id; choiceId: Id; alternativeId: Id; label?: string }
  | { op: 'choice.addAlternative'; choiceId: Id; alternative: Alternative }
  | { op: 'choice.removeAlternative'; choiceId: Id; alternativeId: Id }
  | { op: 'reading.set'; reading: Reading }
  | { op: 'override.add'; target: EdgeTarget; override: Override }
  | { op: 'override.remove'; target: EdgeTarget; rule: string }
  | { op: 'text.edit'; fromRevision: number; patches: TextPatch[] }
  | { op: 'batch'; label: string; ops: Op[] }; // one undo step

export interface TextPatch {
  start: number;
  end: number;
  insert: string;
}

export interface OpRecord {
  seq: number;
  op: Op;
  inverse: Op;
  at: string;
  by?: string;
}

// ---------------------------------------------------------------- integrity (hard) checks

/**
 * Integrity invariants (always enforced; violations block save):
 *  I1  every ID unique; every reference resolves (segments, nodes, edges, relations, registry IDs or user/ IDs)
 *  I2  structural graph (composition -> child, choice -> alternative) is acyclic
 *  I3  a node has at most one structural parent per View; two parents are allowed only when they sit
 *      in different alternatives of a common choice node
 *  I4  segment spans lie inside the text, are grapheme-aligned, and do not overlap within one View
 *      unless one of them declares `restored`
 *  I5  a leaf's segment exists and is not stale (stale = warning until repaired)
 *  I6  a choice node has >= 1 alternative; a reading selects existing alternatives
 *  I7  relation endpoints exist in at least one View in which both are present
 *  I8  the document parses against the JSON Schema for its declared `schema` version
 * Everything else (roles allowed, cardinality, rabit present, agreement, order) is ADVISORY.
 */
export type IntegrityCode = 'I1' | 'I2' | 'I3' | 'I4' | 'I5' | 'I6' | 'I7' | 'I8';

export interface Advisory {
  rule: string;
  severity: 'info' | 'warn';
  target: EdgeTarget;
  message: { ar?: string; en?: string };
  overridden?: boolean;
}
