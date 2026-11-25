/**
 * The tarkīb narrative (spec §10.6, registry `proj/tarkib_narrative_en`): every word with its
 * label, then one sentence per join, bottom-up, ending with the sentence label, as in *Solving
 * Tarkeeb*. A port of docs/tarkib-spec/tools/narrate.py; its output for the examples is the
 * golden reference (test/narrative.test.ts). It only reads labels already stored in the analysis
 * and the registry; it adds no analysis.
 */

import { segmentText, surfaceText } from '../model/derive.ts';
import type { AnalysisDoc, Node, Segment } from '../model/doc.ts';
import { makeView, type View, type ViewSpec } from '../model/view.ts';
import {
  classOf,
  constructionOf,
  facetOf,
  findValue,
  labelOf,
  qualifierOf,
  roleOf,
  TARKIB,
  termLabel,
} from '../registry/index.ts';

/** Particles are labelled but left out of join sentences, as in Solving Tarkeeb; إنّ-type stays. */
const silent = (role: string | null) =>
  !!role &&
  (role.startsWith('role/harf_') || role.startsWith('role/adat_')) &&
  role !== 'role/harf_nasikh';

const tarkib = (roleId: string | null) => {
  const r = roleOf(roleId);
  return r ? labelOf(r, TARKIB) : termLabel(roleId, TARKIB);
};

export interface NarrativeLine {
  text: string;
  /** The node the line describes (a leaf, implicit node or composition). */
  nodeId: string;
  kind: 'word' | 'join' | 'sentence';
}

export function narrative(doc: AnalysisDoc, spec: ViewSpec | View = {}): NarrativeLine[] {
  const view = 'resolve' in spec ? spec : makeView(doc, spec);
  const lines: NarrativeLine[] = [];
  const edgeQuals = new Map<string, string[]>();

  const word = (n: Node) =>
    n.kind === 'leaf'
      ? segmentText(doc, doc.segments[n.segmentId] as Segment)
      : n.kind === 'implicit'
        ? (n.text ?? '∅')
        : '';

  const visit = (n: Node, edgeRole: string | null = null) => {
    if (n.kind === 'leaf') {
      const klass = classOf(n.wordClass)?.ar ?? '';
      let role = edgeRole ? tarkib(edgeRole) : '';
      const q = edgeQuals.get(n.id);
      if (q?.length) role += ` (${q.join('، ')})`;
      const label =
        !klass || klass === role || role.startsWith(klass)
          ? role
          : klass.startsWith(role)
            ? klass
            : `${role} (${klass})`;
      lines.push({ text: `${word(n)} = ${label}.`, nodeId: n.id, kind: 'word' });
      return;
    }
    if (n.kind === 'implicit') {
      const role = edgeRole ? tarkib(edgeRole) : '';
      lines.push({
        text:
          n.implicitKind === 'mustatir' || n.implicitKind === 'contained'
            ? `The pronoun inside the verb, which is “${word(n)}”, is the ${role}.`
            : `“${word(n)}” (implied) = ${role}.`,
        nodeId: n.id,
        kind: 'word',
      });
      return;
    }
    if (n.kind !== 'composition') return;
    const kids = view.children(n);
    for (const k of kids) {
      const q = k.qualifiers.flatMap((id) => {
        const t = qualifierOf(id);
        return t ? [t.ar] : [];
      });
      if (q.length) edgeQuals.set(k.node.id, q);
    }
    for (const k of kids) visit(k.node, k.role);
    const named = kids.filter((k) => !silent(k.role)).map((k) => tarkib(k.role));
    if (!named.length) return;
    const surface = surfaceText(view, n);
    if (named.length === 1 && edgeRole) {
      lines.push({ text: `«${surface}» = ${tarkib(edgeRole)}.`, nodeId: n.id, kind: 'join' });
      return;
    }
    const [head, ...rest] = named;
    const joined = `The ${head}${rest.length ? ` along with its ${rest.join(' and ')}` : ''}`;
    if (edgeRole) {
      lines.push({
        text: `${joined} join up to become the ${tarkib(edgeRole)} («${surface}»).`,
        nodeId: n.id,
        kind: 'join',
      });
    } else {
      const f = n.facets ?? {};
      const parts = ['facet/structure', 'facet/modality']
        .filter((k) => k in f)
        .map((k) => findValue(facetOf(k)?.values, f[k] as string)?.ar);
      const cx = constructionOf(n.construction);
      const name = parts.some(Boolean)
        ? `جملة ${parts.filter(Boolean).join(' ')}`
        : cx
          ? labelOf(cx, TARKIB)
          : termLabel(n.construction, TARKIB);
      lines.push({
        text: `${joined} join up to become a ${name}.`,
        nodeId: n.id,
        kind: 'sentence',
      });
    }
  };

  // The text root only lists its sentences (narrate.py: other roots print nothing).
  for (const r of view.roots) {
    if (r.kind === 'composition' && r.construction === 'cx/nass') {
      for (const k of view.children(r)) visit(k.node);
    }
  }
  return lines;
}

/** The narrative as plain text, one line per statement (what narrate.py prints). */
export const narrativeText = (doc: AnalysisDoc, spec?: ViewSpec) =>
  narrative(doc, spec)
    .map((l) => l.text)
    .join('\n');
