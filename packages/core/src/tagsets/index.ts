import type { Case, PhraseTag, WordType } from '../schema/analysis.ts';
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
export const phraseTags = phrasesJson as Record<PhraseTag, { ar: string; en: string }>;
export const relations = relationsJson as Record<string, string>;
export const roles = rolesJson as Role[];

const rolesById = new Map(roles.map((r) => [r.id, r]));
export const roleById = (id: string | undefined): Role | undefined =>
  id === undefined ? undefined : rolesById.get(id);

export const relationLabel = (relation: string): string => relations[relation] ?? relation;
