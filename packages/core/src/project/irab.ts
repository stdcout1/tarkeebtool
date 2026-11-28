/**
 * Word-by-word iʿrāb (spec §10.5, registry `proj/irab_word`). Tarkīb labels groups; iʿrāb labels
 * head words. A group's role percolates through each construction's `head` to its head word;
 * exocentric groups (clauses, جار ومجرور، مصدر مؤول) get a group sentence instead. Relations add
 * clauses. What there is to say comes from `facts.ts`; every term comes from the registry and
 * every connecting word from the projection's templates (`projections.yaml`, gap G20). This file
 * only chooses which template applies. The projection renders the user's analysis; it adds none.
 */

import { segmentWord, surfaceText } from '../model/derive.ts';
import type { AnalysisDoc, Id, Position, Segment } from '../model/doc.ts';
import { makeView, type View, type ViewChild, type ViewSpec } from '../model/view.ts';
import {
  attributeOf,
  classOf,
  findValue,
  proseLabel,
  qualifierOf,
  relationTypeOf,
  slugOf,
  termLabel,
} from '../registry/index.ts';
import { analysisFacts, type GroupFacts, type WordFacts } from './facts.ts';
import { styleOf } from './wording.ts';

export const IRAB_PROJECTION = 'proj/irab_word';

/** The templates this renderer fills and the slots it supplies (checked by registry.test.ts). */
export const IRAB_TEMPLATES: Record<string, readonly string[]> = {
  word: ['label', 'body'],
  body: ['parts'],
  sep: [],
  implicit_label: ['text'],
  no_text: [],
  implicit: ['kind', 'necessity', 'text'],
  in_place: ['position'],
  no_place: [],
  no_place_clause: [],
  placed: ['place', 'role'],
  murab: ['role', 'state'],
  sign: ['state_noun', 'sign', 'sign_kind'],
  mabni: ['bina', 'rest'],
  inner: ['role'],
  attached: ['mutaalliq', 'target'],
  'rel.raabit': ['label', 'target'],
  'rel.aid': ['label', 'target'],
  'rel.dalil': ['label', 'target'],
  'rel.other': ['label', 'target'],
  group: ['lead', 'surface', 'attach', 'rest'],
  unplaced: ['role', 'place'],
};

export interface IrabLine {
  /** The leaf or implicit node the line describes, or the group for a group sentence. */
  nodeId: Id;
  kind: 'word' | 'group';
  /** Position (محل) in the parent, for colour. */
  position: Position | undefined;
  /** The word as written (or the implicit text in brackets); null for group sentences. */
  label: string | null;
  body: string;
  text: string;
}

const attrLabel = (attr: string, value: string | string[] | undefined) =>
  typeof value === 'string'
    ? (findValue(attributeOf(attr)?.values, value)?.ar ?? value)
    : undefined;

export function irab(doc: AnalysisDoc, spec: ViewSpec | View = {}): IrabLine[] {
  const view = 'resolve' in spec ? spec : makeView(doc, spec);
  const facts = analysisFacts(view);
  const s = styleOf(IRAB_PROJECTION);

  const place = (p: Position | undefined, clause = false) =>
    p === undefined
      ? undefined
      : p === 'none'
        ? s.t(clause ? 'no_place_clause' : 'no_place')
        : s.t('in_place', { position: attrLabel('attr/position', p) ?? p });

  const quals = (c: ViewChild | undefined) =>
    c?.qualifiers.length
      ? ` ${c.qualifiers.map((q) => proseLabel(qualifierOf(q)?.ar ?? termLabel(q))).join(' ')}`
      : '';

  const attached = (to: Id) =>
    s.t('attached', {
      mutaalliq: s.label('role/mutaalliq'),
      target: surfaceText(view, view.resolve(to)),
    });

  const groupLine = (g: GroupFacts, edge: ViewChild): IrabLine => {
    const n = g.node;
    const p = g.position;
    const isClause = g.category === 'cat/jumla';
    const lead =
      s.word('lead', g.category ? slugOf(g.category) : 'other') ?? s.word('lead', 'other') ?? '';
    // A role with two names («فعل الشرط / جملة الشرط») takes the clause's name on a clause.
    const clauseWord = `${s.word('clause', 'word') ?? ''} `;
    const names = s.names(edge.role);
    const name = (isClause ? names.find((x) => x.startsWith(clauseWord)) : undefined) ?? names[0];
    const named = edge.role && name ? `${name}${quals(edge)}` : '';
    // «والجملة … جملة ابتدائية» is said once: «والجملة … ابتدائية». «جملة القسم» stays whole.
    const role =
      isClause &&
      named.startsWith(clauseWord) &&
      !named.startsWith(`${clauseWord}${s.word('clause', 'article') ?? ''}`)
        ? named.slice(clauseWord.length)
        : named;
    const pos = place(p, isClause);
    let rest: string | undefined;
    if (edge.role === 'role/mutaalliq') {
      // A شبه جملة متعلق has no position of its own; the attachment (if drawn) names its head.
      if (!g.attach) rest = role;
    } else if (pos && p !== 'none') rest = s.t('placed', { place: pos, role }).trim();
    else if (role) rest = pos ? s.t('unplaced', { role, place: pos }) : role;
    const body = s.t('group', {
      lead,
      surface: surfaceText(view, n),
      attach: g.attach?.to ? attached(g.attach.to) : undefined,
      rest,
    });
    return { nodeId: n.id, kind: 'group', position: p, label: null, body, text: body };
  };

  const wordLine = (w: WordFacts): IrabLine => {
    const n = w.node;
    const got = w.carried;
    const label =
      n.kind === 'leaf'
        ? segmentWord(doc, doc.segments[n.segmentId] as Segment)
        : s.t('implicit_label', { text: n.text ?? s.t('no_text') });
    const clsLabel = classOf(n.wordClass)?.ar;
    const cls = clsLabel ? proseLabel(clsLabel) : undefined;
    const role = got?.role ? `${s.label(got.role)}${quals(got)}` : '';
    const p = w.position;
    const parts: string[] = [];
    if (n.kind === 'implicit') {
      parts.push(
        s
          .t('implicit', {
            kind: attrLabel('attr/implicit_kind', n.implicitKind),
            necessity: n.necessity ? qualifierOf(`qual/${n.necessity}`)?.ar : undefined,
            text: n.text,
          })
          .trim(),
      );
    } else if (cls && !(role && (cls === role || role.startsWith(cls) || cls.startsWith(role)))) {
      parts.push(cls);
    } else if (cls && role && cls.startsWith(role) && cls !== role) {
      parts.push(cls);
    }

    const a = n.attrs ?? {};
    const mabni = a['attr/irab_status'] === 'mabni';
    const state =
      typeof a['attr/inflection_state'] === 'string' ? a['attr/inflection_state'] : undefined;
    const sign = attrLabel('attr/irab_sign', a['attr/irab_sign']);
    const signKind =
      typeof a['attr/inflection_kind'] === 'string' && typeof a['attr/irab_sign'] === 'string'
        ? s.word('sign_kind', a['attr/irab_sign'], a['attr/inflection_kind'])
        : undefined;
    const roleShown = role && !(cls?.startsWith(role) && n.kind === 'leaf' && parts.includes(cls));
    const placed = (pos: Position) => s.t('placed', { place: place(pos), role });

    if (mabni) {
      parts.push(
        s.t('mabni', {
          bina:
            attrLabel('attr/bina_marker', a['attr/bina_marker']) ??
            attrLabel('attr/irab_status', 'mabni'),
          rest: roleShown && p ? placed(p) : roleShown ? role : p === 'none' ? place(p) : '',
        }),
      );
    } else if (n.kind === 'implicit') {
      if (roleShown) parts.push(p && p !== 'none' ? placed(p) : role);
    } else {
      parts.push(
        s
          .t('murab', {
            role: roleShown ? role : '',
            state: state ? s.word('state', state) : undefined,
          })
          .trim(),
      );
      if (state && sign)
        parts.push(
          s.t('sign', {
            state_noun: s.word('state_noun', state),
            sign,
            sign_kind: signKind,
          }),
        );
    }
    for (const id of w.inner) {
      const inner = s.label(id);
      if (inner !== role) parts.push(s.t('inner', { role: inner }));
    }
    for (const rel of w.relations) {
      if (rel.type === 'rel/marji') continue; // the antecedent is implied by the رابط/عائد
      if (rel.type === 'rel/taalluq') {
        parts.push(attached(rel.to));
        continue;
      }
      const key = `rel.${slugOf(rel.type)}`;
      parts.push(
        s.t(s.has(key) ? key : 'rel.other', {
          label: proseLabel(relationTypeOf(rel.type)?.ar ?? termLabel(rel.type)),
          target: surfaceText(view, view.resolve(rel.to)),
        }),
      );
    }
    const body = s.t('body', { parts: parts.filter(Boolean).join(s.t('sep')) });
    return {
      nodeId: n.id,
      kind: 'word',
      position: p,
      label,
      body,
      text: s.t('word', { label, body }),
    };
  };

  // Words in reading order; a group's sentence right after the last of its words (inner groups
  // before the groups that hold them).
  const groupLines = facts.groups.flatMap((g) =>
    !g.headed && g.carried && g.node.construction
      ? [{ at: g.last, line: groupLine(g, g.carried) }]
      : [],
  );
  const all = [
    ...facts.words.map((w) => ({ at: w.index, depth: 0, line: wordLine(w) })),
    ...groupLines.map((g, i) => ({ at: g.at, depth: 1 + i, line: g.line })),
  ];
  all.sort((x, y) => x.at - y.at || x.depth - y.depth);
  return all.map((x) => x.line);
}
