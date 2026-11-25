/**
 * Word-by-word iʿrāb (spec §10.5, registry `proj/irab_word`). Tarkīb labels groups; iʿrāb labels
 * head words. A group's role percolates through each construction's `head` to its head word;
 * exocentric groups (clauses, جار ومجرور، مصدر مؤول) get a group sentence instead. Relations add
 * clauses. Every term comes from the registry; only the connecting words below are wording
 * (G20: configurable). The projection renders the user's analysis; it adds none.
 */

import { positionOf, segmentText, surfaceText } from '../model/derive.ts';
import type { AnalysisDoc, Id, Node, Position, Segment } from '../model/doc.ts';
import { makeView, type View, type ViewChild, type ViewSpec } from '../model/view.ts';
import {
  attributeOf,
  classOf,
  constructionOf,
  findValue,
  qualifierOf,
  relationTypeOf,
  termLabel,
} from '../registry/index.ts';

/** Connecting words (not grammar): adjectives and pronoun forms for a case or mood. */
const W = {
  stateAdj: { rafa: 'مرفوع', nasb: 'منصوب', jarr: 'مجرور', jazm: 'مجزوم' } as Record<
    string,
    string
  >,
  stateNoun: { rafa: 'رفعه', nasb: 'نصبه', jarr: 'جره', jazm: 'جزمه' } as Record<string, string>,
  kind: { zahir: 'الظاهرة', muqaddar: 'المقدرة' } as Record<string, string>,
  inPosition: (p: string) => `في محل ${p}`,
  noPosition: 'لا محل له من الإعراب',
  noPositionClause: 'لا محل لها من الإعراب',
  andIs: (role: string) => `وهو ${role}`,
  taqdir: (t: string) => `تقديره ${t}`,
  clause: 'والجملة',
  shibh: 'وشبه الجملة',
  masdar: 'والمصدر المؤول',
  group: 'والمركب',
  attachedTo: (t: string) => `متعلق بـ«${t}»`,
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

const positionLabel = (p: Position | undefined, clause = false) =>
  p === undefined
    ? undefined
    : p === 'none'
      ? clause
        ? W.noPositionClause
        : W.noPosition
      : W.inPosition(attrLabel('attr/position', p) ?? p);

const quals = (c: ViewChild | undefined) =>
  c?.qualifiers.length
    ? ` ${c.qualifiers.map((q) => qualifierOf(q)?.ar ?? termLabel(q)).join(' ')}`
    : '';

export function irab(doc: AnalysisDoc, spec: ViewSpec | View = {}): IrabLine[] {
  const view = 'resolve' in spec ? spec : makeView(doc, spec);
  const order = new Map(
    Object.values(doc.segments)
      .sort((a, b) => a.span.start - b.span.start)
      .map((s, i) => [s.id, i]),
  );

  /** Where a node sits in reading order (implicit nodes beside their anchor). */
  const rank = (n: Node): number => {
    if (n.kind === 'leaf') return order.get(n.segmentId) ?? 0;
    if (n.kind === 'implicit') {
      const a = n.anchor ? (order.get(n.anchor.segmentId) ?? 0) : Number.POSITIVE_INFINITY;
      return a + (n.anchor?.side === 'before' ? -0.5 : 0.5);
    }
    if (n.kind === 'composition') {
      const ranks = view.children(n).map((c) => rank(c.node));
      return ranks.length ? Math.max(...ranks) + 0.25 : Number.POSITIVE_INFINITY;
    }
    return 0;
  };

  /** The role a node receives in i'rab: its own edge's, or (for a head) its group's. */
  const percolated = new Map<Id, { child: ViewChild; inner: string[] }>();
  const groupLines: { node: Node; at: number; line: IrabLine }[] = [];

  const visit = (n: Node, incoming: ViewChild | undefined, inner: string[]) => {
    if (n.kind === 'leaf' || n.kind === 'implicit') {
      if (incoming) percolated.set(n.id, { child: incoming, inner });
      return;
    }
    if (n.kind !== 'composition') return;
    const cx = constructionOf(n.construction);
    const headRole = cx?.head ?? null;
    for (const c of view.children(n)) {
      if (headRole && c.role === headRole && incoming) {
        // The group's role goes to its head; the head's own role is said after it.
        visit(c.node, incoming, [...inner, termLabel(c.role)]);
      } else visit(c.node, c, []);
    }
    if (!headRole && incoming && n.construction)
      groupLines.push({ node: n, at: rank(n), line: groupLine(n, incoming) });
  };

  const groupLine = (n: Extract<Node, { kind: 'composition' }>, edge: ViewChild): IrabLine => {
    const cx = constructionOf(n.construction);
    const p = positionOf(view, n.id);
    const surface = surfaceText(view, n);
    const lead =
      cx?.category === 'cat/jumla'
        ? W.clause
        : cx?.category === 'cat/shibh_jumla'
          ? W.shibh
          : cx?.category === 'cat/masdar_muawwal'
            ? W.masdar
            : W.group;
    const attach = view.relations.find(
      (r) => r.type === 'rel/taalluq' && 'node' in r.from && r.from.node === n.id,
    );
    const parts = [`${lead} «${surface}»`];
    if (attach && 'node' in attach.to && doc.nodes[attach.to.node]) {
      parts.push(W.attachedTo(surfaceText(view, view.resolve(attach.to.node))));
    }
    const role = edge.role ? `${termLabel(edge.role)}${quals(edge)}` : '';
    const pos = positionLabel(p, cx?.category === 'cat/jumla');
    if (edge.role === 'role/mutaalliq') {
      // A شبه جملة متعلق has no position of its own; the attachment (if drawn) names its head.
      if (!attach) parts.push(role);
    } else if (pos && p !== 'none') parts.push(`${pos} ${role}`.trim());
    else if (role) parts.push(pos ? `${role}، ${pos}` : role);
    const body = `${parts.join(' ')}.`;
    return { nodeId: n.id, kind: 'group', position: p, label: null, body, text: body };
  };

  for (const r of view.roots) visit(r, undefined, []);

  const wordLine = (n: Node): IrabLine | undefined => {
    if (n.kind !== 'leaf' && n.kind !== 'implicit') return undefined;
    const got = percolated.get(n.id);
    const label =
      n.kind === 'leaf'
        ? segmentText(doc, doc.segments[n.segmentId] as Segment)
        : `(${n.text ?? '∅'})`;
    const cls = classOf(n.wordClass)?.ar;
    const role = got?.child.role ? `${termLabel(got.child.role)}${quals(got.child)}` : '';
    // The position belongs to the edge that attaches the group (or the word itself).
    const p = got ? positionOf(view, got.child.node.id) : undefined;
    const parts: string[] = [];
    if (n.kind === 'implicit') {
      const kind = attrLabel('attr/implicit_kind', n.implicitKind);
      const nec = n.necessity ? qualifierOf(`qual/${n.necessity}`)?.ar : undefined;
      parts.push([kind, nec, n.text ? W.taqdir(n.text) : undefined].filter(Boolean).join(' '));
    } else if (cls && !(role && (cls === role || role.startsWith(cls) || cls.startsWith(role)))) {
      parts.push(cls);
    } else if (cls && role && cls.startsWith(role) && cls !== role) {
      parts.push(cls);
    }

    const a = n.attrs ?? {};
    const mabni = a['attr/irab_status'] === 'mabni';
    const state =
      typeof a['attr/inflection_state'] === 'string'
        ? (a['attr/inflection_state'] as string)
        : undefined;
    const sign = attrLabel('attr/irab_sign', a['attr/irab_sign']);
    const kind =
      typeof a['attr/inflection_kind'] === 'string'
        ? W.kind[a['attr/inflection_kind'] as string]
        : undefined;
    const roleShown = role && !(cls?.startsWith(role) && n.kind === 'leaf' && parts.includes(cls));

    if (mabni) {
      const marker = attrLabel('attr/bina_marker', a['attr/bina_marker']);
      parts.push(
        [
          marker ?? attrLabel('attr/irab_status', 'mabni'),
          roleShown && p
            ? `${positionLabel(p)} ${role}`
            : roleShown
              ? role
              : p === 'none'
                ? positionLabel(p)
                : '',
        ]
          .filter(Boolean)
          .join(' '),
      );
    } else if (n.kind === 'implicit') {
      if (roleShown) parts.push(p && p !== 'none' ? `${positionLabel(p)} ${role}` : role);
    } else {
      const roleState = [roleShown ? role : '', state ? W.stateAdj[state] : '']
        .filter(Boolean)
        .join(' ');
      if (roleState) parts.push(roleState);
      if (state && sign)
        parts.push(`وعلامة ${W.stateNoun[state] ?? ''} ${sign}${kind ? ` ${kind}` : ''}`);
    }
    for (const r of got?.inner ?? []) if (r !== role) parts.push(W.andIs(r));
    for (const rel of view.relations) {
      if (!('node' in rel.from) || rel.from.node !== n.id || !('node' in rel.to)) continue;
      const to = doc.nodes[rel.to.node];
      if (!to) continue;
      const t = relationTypeOf(rel.type);
      if (rel.type === 'rel/marji') continue; // the antecedent is implied by the رابط/عائد
      parts.push(
        `و${t?.ar.split(' ')[0] ?? termLabel(rel.type)} «${surfaceText(view, view.resolve(rel.to.node))}»`,
      );
    }
    const body = `${parts.filter(Boolean).join('، ')}.`;
    return { nodeId: n.id, kind: 'word', position: p, label, body, text: `${label}: ${body}` };
  };

  const words = view.reached
    .filter((n) => n.kind === 'leaf' || n.kind === 'implicit')
    .map((n) => ({ n, at: rank(n) }));
  const all = [
    ...words.flatMap(({ n, at }) => {
      const l = wordLine(n);
      return l ? [{ at, depth: 0, line: l }] : [];
    }),
    ...groupLines.map((g, i) => ({ at: g.at, depth: 1 + i, line: g.line })),
  ];
  all.sort((x, y) => x.at - y.at || x.depth - y.depth);
  return all.map((x) => x.line);
}
