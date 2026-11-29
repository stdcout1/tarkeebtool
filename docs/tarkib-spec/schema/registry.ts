/**
 * Types for the compiled grammar registry (registry/*.yaml -> registry.json).
 * The YAML is the human-authored source of truth; a build step validates it,
 * resolves cross-references, builds indexes, and emits JSON + these types.
 */
import type { TermId } from './model';

export interface Label {
  ar: string;
  en?: string;
  school?: TermId; // terminology used by a particular school
  note?: string;
}

export interface TermBase {
  id: TermId;
  ar: string;
  en?: string;
  alt?: Label[];
  note?: string;
  sources?: TermId[];
  status?: 'core' | 'extended' | 'draft';
  verify?: boolean; // rests on general knowledge, not on a source checked in research
  deprecated?: boolean;
  replacedBy?: TermId;
}

export type CaseSpec = 'rafa' | 'nasb' | 'jarr' | 'jazm' | 'none' | 'follows' | 'by_construction';

/**
 * facet/clause_function of a clause filling the role: a fixed value; `follows` (a follower:
 * decided by what it follows); or a value per case position of the edge (جواب الشرط).
 */
export type ClauseFunctionSpec = string | { by_position: Partial<Record<string, string>> };

/** A predicate object; see predicates.yaml. Combinators: pred/all, pred/any, pred/not. */
export interface Condition {
  pred: TermId;
  [arg: string]: unknown;
}

export interface Acceptance {
  cat?: TermId;
  cx?: TermId;
  class?: TermId | TermId[];
  requires?: Condition[];
  schools?: TermId[];
  note?: string;
  verify?: boolean;
}

export interface Role extends TermBase {
  /** Sibling roles this role is said to be "of" in generated text (wording, not a governor). */
  of?: TermId[];
  family: TermId;
  defn?: string;
  case: CaseSpec;
  parents: (TermId | 'any' | 'any_clause')[];
  accepts: Acceptance[];
  requires?: Condition[];
  implicit?: ('mustatir' | 'mahdhuf' | 'muqaddar' | 'contained')[];
  cardinality?: { default: string; note?: string; verify?: boolean };
  clause_function?: ClauseFunctionSpec | null;
  expects_relation?: TermId;
  governor?: Record<string, string>;
  qac?: string | null;
  head_of?: TermId | null;
}

export interface Construction extends TermBase {
  kind: 'clause' | 'phrase' | 'compound' | 'wrapper' | 'text';
  category: TermId | 'by_children' | null;
  head: TermId | null;
  content: string; // content-model expression over role slugs
  order: 'canonical' | 'free' | 'fixed';
  discontinuous?: 'allowed';
  facets?: Record<TermId, string>;
  label?: string; // may contain {facet/...} placeholders
  tarkib?: string;
  origin: 'T' | 'P' | 'E';
}

export interface Preset {
  id: TermId;
  ar: string;
  expands_to: string;
  note?: string;
  sources?: TermId[];
}

export interface RelationType extends TermBase {
  from: string[];
  to: string[];
  attrs?: Record<string, unknown>;
  specializes?: TermId;
}

export interface Attribute extends TermBase {
  on: 'leaf' | 'edge' | 'node';
  values?: { id: string; ar: string; en?: string; children?: unknown[] }[];
  open?: boolean;
  derive?: string;
}

export interface Facet extends TermBase {
  source: 'user' | 'default' | 'derived';
  values: { id: string; ar: string; en?: string }[];
  derive?: string;
}

export interface WordClass extends TermBase {
  /** Every word of the class and its subclasses is built (مبني). */
  mabni?: boolean;
  parent?: TermId;
  qac?: string;
  lexgroup?: TermId;
  implicit_only?: boolean;
}

/** Indexes the build step derives so the editor can offer options without analysing text. */
/** A projection (analysis -> text) and its wording: `registry/projections.yaml`. */
export interface Projection {
  id: TermId;
  ar?: string;
  en?: string;
  status?: string;
  note?: string;
  /** The school whose labels the projection prefers. */
  prefer?: TermId;
  /** Roles labelled on their word but left out of join sentences. */
  silent?: { prefixes: string[]; except?: TermId[] };
  /** Slot templates by key: `{slot}` is replaced; `[...]` is kept only if every slot in it has a value. */
  templates?: Record<string, string>;
  /** Tables of connecting words, looked up by a value's ID (one level of nesting allowed). */
  words?: Record<string, Record<string, string | Record<string, string>>>;
  /** Per-projection labels: `ar` replaces a term's label (null: not said), `en` glosses it. */
  terms?: Record<string, Record<string, string | null>>;
}

/** A particle the generated i'rab can name in full: `registry/particles.yaml`. */
export interface Particle {
  form: string;
  cite: string;
  name?: string;
  class?: TermId;
  role?: TermId;
  irab?: string;
  source?: TermId;
}

export interface RegistryIndexes {
  /** role -> constructions offering it as a slot */
  roleParents: Record<TermId, TermId[]>;
  /** category/construction/class -> roles that accept it */
  acceptedBy: Record<TermId, TermId[]>;
  /** construction -> roles in its content model */
  slots: Record<TermId, TermId[]>;
  /** normalised search keys (Arabic without diacritics, transliteration, English) -> term IDs */
  search: Record<string, TermId[]>;
}

export interface CompiledRegistry {
  name: 'tarkib-registry';
  version: string;
  roles: Role[];
  constructions: Construction[];
  presets: Preset[];
  relations: RelationType[];
  attributes: Attribute[];
  facets: Facet[];
  classes: WordClass[];
  projections: Projection[];
  particles: Particle[];
  indexes: RegistryIndexes;
}
