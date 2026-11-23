import { stripMarks } from '../irab/arabic.ts';
import type { Case, PhraseTag, WordType } from '../schema/analysis.ts';
import hiddenJson from './hidden.json';
import phrasesJson from './phrases.json';
import posJson from './pos.json';
import relationsJson from './relations.json';
import rolesJson from './roles.json';

export interface PosTag {
  tag: string;
  ar: string;
  en: string;
  type: WordType;
}
export interface Role {
  id: string;
  ar: string;
  en: string;
  types: WordType[];
  case: Case | 'follow';
  /** Default relation used by Connect; null for roots and roles with no relation. */
  relation: string | null;
  /** Shown in the role step without searching (the canvas's set), for its first type. */
  common?: boolean;
}

export const posTags = posJson.tags as PosTag[];
export interface PhraseKind {
  ar: string;
  en: string;
  /** Drawn under the bracket. */
  label: string;
  group: 'phrase' | 'clause';
  /** Links as متعلق (شبه جملة); takes no role. */
  attaches: boolean;
}
export const phraseTags = phrasesJson as Record<PhraseTag, PhraseKind>;
/** Bracket label for an unclassified phrase. */
export const PHRASE_PLACEHOLDER = 'مركب؟';
export const relations = relationsJson as Record<string, string>;
export const roles = rolesJson as Role[];
/** Common implied words offered by the Hidden tool (the ضمير مستتر), most common first. */
export const hiddenPresets = hiddenJson as { ar: string; en: string }[];

const rolesById = new Map(roles.map((r) => [r.id, r]));
export const roleById = (id: string | undefined): Role | undefined =>
  id === undefined ? undefined : rolesById.get(id);

/** Short label for a part's type chip: a pronoun shows ضمير, otherwise the type. */
export const typeLabel = (type: WordType | undefined, pos: string | undefined): string => {
  if (pos === 'PRON') return 'ضمير';
  return type === undefined ? '' : { ism: 'اسم', fil: 'فعل', harf: 'حرف' }[type];
};

export const relationLabel = (relation: string): string => relations[relation] ?? relation;

export type RoleGroupId = Case | 'follow' | 'fil' | 'harf';
export interface RoleGroup {
  id: RoleGroupId;
  ar: string;
  en: string;
  roles: Role[];
}

const GROUP_NAMES: Record<RoleGroupId, { ar: string; en: string }> = {
  raf: { ar: 'مرفوع', en: "raf' · nominative" },
  nasb: { ar: 'منصوب', en: 'nasb · accusative' },
  jarr: { ar: 'مجرور', en: 'jarr · genitive' },
  jazm: { ar: 'مجزوم', en: 'jazm · jussive' },
  none: { ar: 'مبني', en: 'no case of its own' },
  follow: { ar: 'تابع', en: "follower · takes its head's colour" },
  fil: { ar: 'فعل', en: 'verb · case shown where it has one' },
  harf: { ar: 'حرف', en: 'particle · no case of its own' },
};
const ISM_GROUPS: RoleGroupId[] = ['raf', 'nasb', 'jarr', 'jazm', 'none', 'follow'];

/**
 * The role step's menu for a type (docs/HANDOFF-labelling-flow.md §4d): اسم by case, فعل and
 * حرف as one group each. Without a query only the common roles show; a query searches every role
 * of the type by Arabic (harakat ignored), English or id. Empty groups are left out.
 */
export function rolesFor(type: WordType, query = ''): RoleGroup[] {
  const q = stripMarks(query.trim()).toLowerCase();
  const match = (r: Role) =>
    q
      ? stripMarks(r.ar).includes(q) || r.en.toLowerCase().includes(q) || r.id.includes(q)
      : // Common roles show under their main type only (معطوف is common for اسم, searchable for فعل).
        r.common === true && r.types[0] === type;
  const own = roles.filter((r) => r.types.includes(type) && match(r));
  const groups: { id: RoleGroupId; roles: Role[] }[] =
    type === 'ism'
      ? ISM_GROUPS.map((id) => ({ id, roles: own.filter((r) => r.case === id) }))
      : [{ id: type, roles: own }];
  return groups.filter((g) => g.roles.length > 0).map((g) => ({ ...g, ...GROUP_NAMES[g.id] }));
}
