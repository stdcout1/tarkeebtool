/**
 * The compiled grammar registry (spec §12). Every label, menu and advisory in the app comes from
 * here; nothing grammatical is hard-coded. Source: docs/tarkib-spec/registry/*.yaml, compiled by
 * scripts/build-registry.ts. Types follow docs/tarkib-spec/schema/registry.ts.
 */

import type { TermId } from '../model/doc.ts';
import { stripMarks } from '../text/arabic.ts';
import compiled from './registry.json';

export interface Label {
  ar: string;
  en?: string;
  school?: TermId;
  note?: string;
  verify?: boolean;
}

export interface TermBase {
  id: TermId;
  ar: string;
  en?: string;
  alt?: Label[];
  note?: string;
  sources?: TermId[];
  status?: 'core' | 'extended' | 'draft';
  verify?: boolean;
}

export type CaseSpec = 'rafa' | 'nasb' | 'jarr' | 'jazm' | 'none' | 'follows' | 'by_construction';

/**
 * facet/clause_function of a clause filling the role: a fixed value; `follows` (a follower:
 * decided by what it follows); or a value per case position of the edge (جواب الشرط).
 */
export type ClauseFunctionSpec = string | { by_position: Partial<Record<string, string>> };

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
  family: TermId;
  defn?: string;
  case: CaseSpec;
  parents: TermId[];
  accepts?: Acceptance[];
  requires?: Condition[];
  implicit?: string[];
  clause_function?: ClauseFunctionSpec | null;
  expects_relation?: TermId;
  governor?: Record<string, string>;
  qac?: string | null;
}

export interface Construction extends TermBase {
  kind: 'clause' | 'phrase' | 'compound' | 'wrapper' | 'text';
  category: TermId | 'by_children' | null;
  head: TermId | null;
  content: string;
  order: 'canonical' | 'free' | 'fixed';
  discontinuous?: 'allowed';
  facets?: Record<TermId, string>;
  label?: string;
  tarkib?: string;
  origin: 'T' | 'P' | 'E';
  derived_from?: { cx: TermId; map: Record<string, string> };
}

export interface Preset {
  id: TermId;
  ar: string;
  expands_to: string;
  note?: string;
}

export interface WordClass extends TermBase {
  parent?: TermId;
  qac?: string;
  lexgroup?: TermId;
  implicit_only?: boolean;
}

export interface Value {
  id: string;
  ar: string;
  en?: string;
  note?: string;
  children?: Value[];
  authorities?: TermId[];
  mahall?: boolean;
}

export interface Attribute extends TermBase {
  on: 'leaf' | 'edge' | 'node';
  values?: Value[];
  open?: boolean;
}

export interface Facet extends TermBase {
  source: 'user' | 'default' | 'derived';
  values: Value[];
}

export interface RelationType extends TermBase {
  from: string[];
  to: string[];
  attrs?: Record<string, unknown>;
}

export interface Qualifier extends TermBase {
  applies_to: TermId[];
}

export interface Family {
  id: TermId;
  ar: string;
  en?: string;
}

interface Compiled {
  name: string;
  version: string;
  defaults: { school: TermId };
  schools: TermBase[];
  authorities: TermBase[];
  sources: TermBase[];
  families: Family[];
  roles: Role[];
  constructions: Construction[];
  presets: Preset[];
  categories: (TermBase & { parent?: TermId })[];
  classDefaults: Record<TermId, TermId[]>;
  classes: WordClass[];
  lexgroups: TermBase[];
  attributes: Attribute[];
  relations: RelationType[];
  abstractGovernors: TermBase[];
  facets: Facet[];
  qualifiers: Qualifier[];
  predicates: TermBase[];
}

export const registry = compiled as unknown as Compiled;
export const REGISTRY_NAME = 'tarkib-registry';
export const REGISTRY_VERSION = registry.version;

const byId = <T extends { id: string }>(xs: T[]) => new Map(xs.map((x) => [x.id, x]));
const roleMap = byId(registry.roles);
const cxMap = byId(registry.constructions);
const classMap = byId(registry.classes);
const facetMap = byId(registry.facets);
const attrMap = byId(registry.attributes);
const relMap = byId(registry.relations);
const qualMap = byId(registry.qualifiers);
const presetMap = byId(registry.presets);
const familyMap = byId(registry.families);
const abstractMap = byId(registry.abstractGovernors);
const schoolMap = byId([...registry.schools, ...registry.authorities]);
const catMap = byId(registry.categories);

export const roleOf = (id: TermId | null | undefined): Role | undefined =>
  id ? roleMap.get(id) : undefined;
export const constructionOf = (id: TermId | null | undefined): Construction | undefined =>
  id ? cxMap.get(id) : undefined;
export const classOf = (id: TermId | null | undefined): WordClass | undefined =>
  id ? classMap.get(id) : undefined;
export const facetOf = (id: TermId) => facetMap.get(id);
export const attributeOf = (id: TermId) => attrMap.get(id);
export const relationTypeOf = (id: TermId | null | undefined) => (id ? relMap.get(id) : undefined);
export const qualifierOf = (id: TermId) => qualMap.get(id);
export const presetOf = (id: TermId) => presetMap.get(id);
export const familyOf = (id: TermId) => familyMap.get(id);
export const abstractGovernorOf = (id: TermId) => abstractMap.get(id);
export const schoolOf = (id: TermId) => schoolMap.get(id);
export const categoryOf = (id: TermId) => catMap.get(id);

/** Every registry ID with its kind, for integrity check I1. */
export const termKinds: ReadonlyMap<TermId, string> = new Map([
  ...registry.roles.map((x) => [x.id, 'role'] as const),
  ...registry.constructions.map((x) => [x.id, 'construction'] as const),
  ...registry.classes.map((x) => [x.id, 'class'] as const),
  ...registry.qualifiers.map((x) => [x.id, 'qualifier'] as const),
  ...registry.relations.map((x) => [x.id, 'relation'] as const),
  ...registry.abstractGovernors.map((x) => [x.id, 'abstract'] as const),
  ...registry.facets.map((x) => [x.id, 'facet'] as const),
  ...registry.attributes.map((x) => [x.id, 'attribute'] as const),
  ...registry.schools.map((x) => [x.id, 'school'] as const),
  ...registry.authorities.map((x) => [x.id, 'authority'] as const),
  ...registry.sources.map((x) => [x.id, 'source'] as const),
]);

/** A custom term (spec §12.5): any ID in the `user/` namespace. */
export const isUserTerm = (id: TermId) => id.startsWith('user/');

/** The term's last ID segment: `role/fail` → `fail` (content models use slugs). */
export const slugOf = (id: TermId) => id.slice(id.lastIndexOf('/') + 1);

/**
 * Display label for a term. `school/tarkib` labels are preferred when asked for (the tarkīb
 * narrative and diagram, spec §10.6); otherwise a label tagged with the analysis's school.
 */
export function labelOf(
  term: { ar: string; alt?: Label[]; id?: string } | undefined,
  prefer?: TermId,
): string {
  if (!term) return '';
  const alt = prefer ? term.alt?.find((a) => a.school === prefer) : undefined;
  return alt?.ar ?? term.ar;
}

export const TARKIB = 'school/tarkib';

/** Label for any term ID (role, construction, class, relation, qualifier…). */
export function termLabel(id: TermId | null | undefined, prefer?: TermId): string {
  if (!id) return '';
  const t =
    roleMap.get(id) ??
    cxMap.get(id) ??
    classMap.get(id) ??
    relMap.get(id) ??
    qualMap.get(id) ??
    facetMap.get(id) ??
    attrMap.get(id) ??
    abstractMap.get(id) ??
    schoolMap.get(id);
  return t ? labelOf(t, prefer) : isUserTerm(id) ? slugOf(id).replace(/_/g, ' ') : id;
}

/** Finds a value (at any depth) in a facet's or attribute's value tree. */
export function findValue(values: Value[] | undefined, id: string): Value | undefined {
  for (const v of values ?? []) {
    if (v.id === id) return v;
    const hit = findValue(v.children, id);
    if (hit) return hit;
  }
  return undefined;
}

/** Class ancestry, nearest first: class/fiil_madi → [fiil_madi, fiil]. */
export function classAncestry(id: TermId | undefined): TermId[] {
  const out: TermId[] = [];
  let cur = classOf(id);
  while (cur && !out.includes(cur.id)) {
    out.push(cur.id);
    cur = classOf(cur.parent);
  }
  return out;
}

/** The tripartite root of a class: ism, fiil or harf. */
export function rootClass(id: TermId | undefined): 'ism' | 'fiil' | 'harf' | undefined {
  const top = classAncestry(id).at(-1);
  return top === 'class/ism'
    ? 'ism'
    : top === 'class/fiil'
      ? 'fiil'
      : top === 'class/harf'
        ? 'harf'
        : undefined;
}

/** Direct subclasses of a class, in registry order. */
export const subclassesOf = (id: TermId) => registry.classes.filter((c) => c.parent === id);

// ---------------------------------------------------------------- search (spec §12.4)

/** Normalised search key: no harakat, alif/yāʾ/tāʾ marbūṭa variants folded, lower case. */
export function searchKey(s: string): string {
  return stripMarks(s)
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ـ/g, '')
    .toLowerCase()
    .trim();
}

const haystack = (t: TermBase) =>
  [t.ar, t.en ?? '', t.id, ...(t.alt ?? []).map((a) => a.ar)].map(searchKey).join(' | ');

/** Terms whose Arabic, alternative labels, English or ID contain the query. */
export function searchTerms<T extends TermBase>(terms: T[], query: string): T[] {
  const q = searchKey(query);
  return q ? terms.filter((t) => haystack(t).includes(q)) : terms;
}

/**
 * A custom term the learner defined (spec §12 "user overlays"): a role, construction or word
 * class in the `user/` namespace, with only what menus and labels need. Stored per user (the
 * `user_terms` table), merged into the registry at runtime by `applyOverlay`.
 */
export interface UserTerm {
  id: TermId;
  kind: 'role' | 'cx' | 'class';
  ar: string;
  en?: string | null;
  /** Role: its family (a registry family id) and case; the constructions it is a slot of. */
  family?: TermId | null;
  case?: CaseSpec | null;
  parents?: TermId[];
  /** Class: its parent class (e.g. class/ism), which puts it under that type. */
  parent?: TermId | null;
}

/** The slug part of a custom term id is lower-case Latin, digits and underscores. */
export const USER_TERM_ID = /^user\/(role|cx|class)\/[a-z0-9_]+$/;

const termOf = (t: UserTerm) => ({
  id: t.id,
  ar: t.ar,
  ...(t.en ? { en: t.en } : {}),
  status: 'core' as const,
});

/**
 * Replaces the custom terms in the registry with `terms` (spec §12: overlays load after the core
 * registry). Built-in terms are never touched; an id that clashes with one is ignored. Menus,
 * labels, search and fit read the merged registry from then on.
 */
export function applyOverlay(terms: readonly UserTerm[]): void {
  const keep = <T extends { id: string }>(xs: T[]) => {
    const own = xs.filter((x) => !isUserTerm(x.id));
    xs.length = 0;
    xs.push(...own);
  };
  keep(registry.roles);
  keep(registry.constructions);
  keep(registry.classes);
  for (const map of [roleMap, cxMap, classMap] as Map<string, unknown>[])
    for (const id of [...map.keys()]) if (isUserTerm(id)) map.delete(id);
  for (const t of terms) {
    if (!USER_TERM_ID.test(t.id)) continue;
    if (t.kind === 'role') {
      const r: Role = {
        ...termOf(t),
        family: t.family ?? 'fam/umda',
        case: t.case ?? 'none',
        parents: t.parents ?? [],
      };
      registry.roles.push(r);
      roleMap.set(r.id, r);
    } else if (t.kind === 'cx') {
      const c: Construction = {
        ...termOf(t),
        kind: 'phrase',
        category: null,
        head: null,
        content: '',
        order: 'free',
        origin: 'E',
      };
      registry.constructions.push(c);
      cxMap.set(c.id, c);
    } else {
      const c: WordClass = { ...termOf(t), ...(t.parent ? { parent: t.parent } : {}) };
      registry.classes.push(c);
      classMap.set(c.id, c);
    }
  }
  overlayVersion++;
}

let overlayVersion = 0;
/** Bumped by every `applyOverlay`, so memoised menus can recompute. */
export const registryVersion = () => overlayVersion;
