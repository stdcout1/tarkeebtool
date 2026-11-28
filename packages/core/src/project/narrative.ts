/**
 * The tarkīb narrative (spec §10.6, registry `proj/tarkib_narrative_en`): every word with its
 * label, then one sentence per join, bottom-up, ending with the sentence label, as in *Solving
 * Tarkeeb*. This projection is the reference; its output for the examples is pinned in
 * test/fixtures/narrative (test/narrative.test.ts). It only reads labels already stored in the
 * analysis and the registry; it adds no analysis. A part or group that is not labelled yet has
 * no line: the text never prints a blank.
 */

import { segmentText, surfaceText } from '../model/derive.ts';
import type { AnalysisDoc, CompositionNode, Node, Segment } from '../model/doc.ts';
import { makeView, type View, type ViewChild, type ViewSpec } from '../model/view.ts';
import {
  categoryOf,
  classOf,
  constructionOf,
  facetOf,
  findValue,
  proseLabel,
  qualifierOf,
  rootClass,
  valuePath,
} from '../registry/index.ts';
import { type Style, styleOf } from './wording.ts';

export const NARRATIVE_PROJECTION = 'proj/tarkib_narrative_en';

/** The templates this renderer fills and the slots it supplies (checked by registry.test.ts). */
export const NARRATIVE_TEMPLATES: Record<string, readonly string[]> = {
  leaf: ['word', 'label'],
  role_class: ['role', 'class'],
  pronoun_inside: ['host', 'text', 'role'],
  host_verb: [],
  host_word: ['word'],
  implied: ['text', 'role'],
  no_text: [],
  single: ['surface', 'role'],
  joined: ['head', 'rest'],
  and: [],
  join: ['joined', 'role', 'surface'],
  sentence: ['joined', 'name'],
};

/**
 * A sentence's name. With a stored structure: «جملة» + the structure + خبرية or إنشائية (the top
 * of the modality tree, so a command is «جملة فعلية إنشائية», not «جملة فعلية أمر»). Without
 * one, the construction's own tarkīb label («جملة القسم»). Empty when neither is known.
 */
function sentenceName(n: CompositionNode, s: Style): string {
  const f = n.facets ?? {};
  const structure = f['facet/structure'];
  if (structure) {
    const modality = f['facet/modality'];
    return [
      categoryOf('cat/jumla')?.ar,
      findValue(facetOf('facet/structure')?.values, structure)?.ar,
      modality ? valuePath(facetOf('facet/modality')?.values, modality)[0]?.ar : undefined,
    ]
      .filter(Boolean)
      .join(' ');
  }
  return s.label(n.construction);
}

export interface NarrativeLine {
  text: string;
  /** The node the line describes (a leaf, implicit node or composition). */
  nodeId: string;
  kind: 'word' | 'join' | 'sentence';
}

export function narrative(doc: AnalysisDoc, spec: ViewSpec | View = {}): NarrativeLine[] {
  const view = 'resolve' in spec ? spec : makeView(doc, spec);
  const s = styleOf(NARRATIVE_PROJECTION);
  const { silent, label: tarkib } = s;
  const lines: NarrativeLine[] = [];
  const edgeQuals = new Map<string, string[]>();

  const word = (n: Node) =>
    n.kind === 'leaf'
      ? segmentText(doc, doc.segments[n.segmentId] as Segment)
      : n.kind === 'implicit'
        ? (n.text ?? s.t('no_text'))
        : '';

  const isWord = (k: ViewChild) => k.node.kind === 'leaf' || k.node.kind === 'implicit';
  const isVerb = (k: ViewChild) =>
    k.role === 'role/fiil' ||
    ((k.node.kind === 'leaf' || k.node.kind === 'implicit') &&
      rootClass(k.node.wordClass) === 'fiil');

  /**
   * Where a hidden pronoun sits: "the verb" when its clause has one (looking out through the
   * groups the pronoun heads, as in ذو الحال + حال), else the word beside it (كائن).
   */
  const hostOf = (n: Node): string | undefined => {
    let beside: ViewChild | undefined;
    let at = n.id;
    for (let depth = 0; depth < 8; depth++) {
      const parent = view.parentOf.get(at)?.parent;
      if (!parent) break;
      const others = view.children(parent).filter((k) => k.node.id !== at && isWord(k));
      if (others.some(isVerb)) return s.t('host_verb');
      if (depth === 0) beside = others.find((k) => !silent(k.role));
      if (constructionOf(parent.construction)?.category === 'cat/jumla') break;
      at = parent.id;
    }
    return beside ? s.t('host_word', { word: word(beside.node) }) : undefined;
  };

  const visit = (n: Node, edgeRole: string | null = null) => {
    if (n.kind === 'leaf') {
      const klass = proseLabel(classOf(n.wordClass)?.ar ?? '');
      const base = edgeRole ? tarkib(edgeRole) : '';
      const q = edgeQuals.get(n.id);
      const role = base && q?.length ? `${base} ${q.join(' ')}` : base;
      const label = !role
        ? klass
        : !klass || klass === base || base.startsWith(klass)
          ? role
          : // A verb's class says its role too («فعل ماض»); any other class is added to the role.
            klass.startsWith(base) && rootClass(n.wordClass) === 'fiil'
            ? klass
            : s.t('role_class', { role, class: klass });
      if (label)
        lines.push({ text: s.t('leaf', { word: word(n), label }), nodeId: n.id, kind: 'word' });
      return;
    }
    if (n.kind === 'implicit') {
      const role = edgeRole ? tarkib(edgeRole) : '';
      if (!role) return;
      const hidden = n.implicitKind === 'mustatir' || n.implicitKind === 'contained';
      const host = hidden ? hostOf(n) : undefined;
      lines.push({
        text: host
          ? s.t('pronoun_inside', { host, text: word(n), role })
          : s.t('implied', { text: word(n), role }),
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
        return t ? [proseLabel(t.ar)] : [];
      });
      if (q.length) edgeQuals.set(k.node.id, q);
    }
    for (const k of kids) visit(k.node, k.role);
    const members = kids.filter((k) => !silent(k.role));
    // No join until every part of the group that is named in it has its role.
    if (!members.length || members.some((k) => !k.role)) return;
    const named = members.map((k) => tarkib(k.role));
    const surface = surfaceText(view, n);
    if (named.length === 1 && edgeRole) {
      lines.push({
        text: s.t('single', { surface, role: tarkib(edgeRole) }),
        nodeId: n.id,
        kind: 'join',
      });
      return;
    }
    const [head, ...rest] = named;
    const joined = s.t('joined', { head, rest: rest.join(s.t('and')) });
    if (edgeRole) {
      lines.push({
        text: s.t('join', { joined, role: tarkib(edgeRole), surface }),
        nodeId: n.id,
        kind: 'join',
      });
    } else {
      const name = sentenceName(n, s);
      if (name)
        lines.push({
          text: s.t('sentence', { joined, name }),
          nodeId: n.id,
          kind: 'sentence',
        });
    }
  };

  // The text root only lists its sentences; other roots print nothing.
  for (const r of view.roots) {
    if (r.kind === 'composition' && r.construction === 'cx/nass') {
      for (const k of view.children(r)) visit(k.node);
    }
  }
  return lines;
}

/** The narrative as plain text, one line per statement. */
export const narrativeText = (doc: AnalysisDoc, spec?: ViewSpec) =>
  narrative(doc, spec)
    .map((l) => l.text)
    .join('\n');
