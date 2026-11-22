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
}

export const posTags = posJson.tags as PosTag[];
export const phraseTags = phrasesJson as Record<
  PhraseTag,
  { ar: string; en: string; label: string }
>;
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
