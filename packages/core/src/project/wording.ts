/**
 * A projection's wording, read from the registry (`projections.yaml`): its templates, its tables
 * of connecting words and its labels. Renderers hold no wording of their own; they choose which
 * template applies and supply the slots.
 */
import type { TermId } from '../model/doc.ts';
import {
  attributeOf,
  facetOf,
  findValue,
  labelOf,
  type Projection,
  projectionOf,
  proseLabel,
  roleOf,
  termLabel,
} from '../registry/index.ts';
import { fill, type Slots } from './fill.ts';

export interface Style {
  projection: Projection;
  /** Fills the template `key`; an unknown key gives an empty string. */
  t: (key: string, slots?: Slots) => string;
  has: (key: string) => boolean;
  /** A connecting word from a table («مرفوع» for state/rafa; «الظاهر» for sign_kind/sukun/zahir). */
  word: (table: string, key: string, sub?: string) => string | undefined;
  /**
   * A term's label as this projection says it: its own override, else the preferred school's
   * label, else the term's; always as running text (`proseLabel`). Empty when it is not said.
   */
  label: (id: TermId | null | undefined) => string;
  /** Every name a term has in this projection («فعل الشرط», «جملة الشرط»), each as running text. */
  names: (id: TermId | null | undefined) => string[];
  /** Is the role labelled on its word but left out of join sentences? */
  silent: (role: TermId | null) => boolean;
  /** The projection's English gloss for a term, if it has one. */
  gloss: (id: TermId | null | undefined) => string | undefined;
  /** Another form of a term's label that the projection lists (`join`, `adj`…). */
  form: (id: TermId | null | undefined, name: string) => string | undefined;
  /** An attribute's or facet's value as this projection says it, with its gloss. */
  value: (
    of: TermId,
    value: string | undefined,
  ) => { ar: string | undefined; en: string | undefined };
}

const NO_SLOTS: Slots = {};
const styles = new Map<TermId, Style>();

export function styleOf(id: TermId): Style {
  const known = styles.get(id);
  if (known) return known;
  const projection = projectionOf(id);
  if (!projection) throw new Error(`unknown projection ${id}`);
  const templates = projection.templates ?? {};
  const raw = (termId: TermId | null | undefined): string => {
    if (!termId) return '';
    const own = projection.terms?.[termId];
    if (own && 'ar' in own) return own.ar ?? '';
    const role = roleOf(termId);
    return role ? labelOf(role, projection.prefer) : termLabel(termId, projection.prefer);
  };
  const style: Style = {
    projection,
    t: (key, slots = NO_SLOTS) => {
      const template = templates[key];
      return template === undefined ? '' : fill(template, slots);
    },
    has: (key) => key in templates,
    word: (table, key, sub) => {
      const v = projection.words?.[table]?.[key];
      return typeof v === 'string' ? v : sub === undefined ? undefined : v?.[sub];
    },
    label: (termId) => proseLabel(raw(termId)),
    names: (termId) => raw(termId).split(' / ').map(proseLabel).filter(Boolean),
    silent: (role) =>
      !!role &&
      !!projection.silent?.prefixes.some((p) => role.startsWith(p)) &&
      !projection.silent?.except?.includes(role),
    gloss: (termId) => (termId ? projection.terms?.[termId]?.en : undefined) ?? undefined,
    form: (termId, name) => (termId ? projection.terms?.[termId]?.[name] : undefined) ?? undefined,
    value: (of, value) => {
      if (!value) return { ar: undefined, en: undefined };
      const own = projection.terms?.[`${of}:${value}`];
      const values = (attributeOf(of) ?? facetOf(of))?.values;
      return {
        ar: own && 'ar' in own ? (own.ar ?? undefined) : findValue(values, value)?.ar,
        en: own?.en ?? undefined,
      };
    },
  };
  styles.set(id, style);
  return style;
}
