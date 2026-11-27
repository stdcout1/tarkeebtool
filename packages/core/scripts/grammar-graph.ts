/**
 * Draws the grammar registry (spec §12) as SVG: registry → graph → elkjs layout → SVG.
 *
 *   grammar.svg              construction → role slot → filler (category / construction / word
 *                            class) → word-class tree; roles grouped by family, coloured by case
 *   overview.svg             constructions and categories only, roles folded into edge labels
 *   constructions/<slug>.svg one per construction: its slots, what fills each, what else attaches
 *
 *   npm run graph                                  write docs/grammar-graph/
 *   npm run graph -- --out <dir>                   write somewhere else
 *   npm run graph -- --only grammar|overview|constructions
 *   npm run graph -- --embed-fonts                 embed Amiri (≈ +200 KB a file)
 *
 * Flow runs right to left, as Arabic reads. Construction nodes link to their own file.
 * Runs under tsx: plain node can't import registry/index.ts (its JSON import has no attribute).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ELK, { type ElkExtendedEdge, type ElkLabel, type ElkNode } from 'elkjs/lib/elk.bundled.js';
import { cmMax, cmOrder, cmRequired, contentModel } from '../src/advise/contentModel.ts';
import {
  type Case,
  caseColours,
  caseOfPosition,
  gold,
  ink,
  semantic,
} from '../src/colour/tokens.ts';
import {
  type Acceptance,
  type Construction,
  categoryOf,
  classAncestry,
  classOf,
  constructionOf,
  facetOf,
  familyOf,
  findValue,
  labelOf,
  type Role,
  registry,
  roleOf,
  slugOf,
  TARKIB,
} from '../src/registry/index.ts';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../../..');

// ---------------------------------------------------------------------------------------------
// Graph model
// ---------------------------------------------------------------------------------------------

/** `ref` stands in for a construction a role accepts, so the drawing stays acyclic. */
type Kind = 'cx' | 'role' | 'cat' | 'class' | 'any' | 'ref';
type Line = 'solid' | 'dashed' | 'dotted';

interface GNode {
  id: string;
  kind: Kind;
  ar: string;
  en?: string;
  /** Small extra line under the English (cardinality, kind…). */
  sub?: string;
  colour: Case;
  href?: string;
  title: string;
  head?: boolean;
  dashed?: boolean;
}

interface GEdge {
  source: string;
  target: string;
  line: Line;
  colour: string;
  label?: string;
  title?: string;
}

interface GGroup {
  id: string;
  /** `fills`: constructions that fill the same slot category; `family`: a role family. */
  kind: 'fills' | 'family';
  ar?: string;
  en?: string;
  members: string[];
}

interface Graph {
  nodes: GNode[];
  edges: GEdge[];
  groups: GGroup[];
  direction: 'LEFT' | 'DOWN';
  /** Keep the given child order (per-construction slots, right to left). */
  keepOrder?: boolean;
}

const roleCase = (r: Role): Case =>
  caseOfPosition(r.case === 'follows' || r.case === 'by_construction' ? undefined : r.case);

const CASE_NAME: Record<Role['case'], string> = {
  rafa: 'rafʿ',
  nasb: 'naṣb',
  jarr: 'jarr',
  jazm: 'jazm',
  none: 'no case',
  follows: 'follows its head',
  by_construction: 'by construction',
};

const KIND_EN: Record<Construction['kind'], string> = {
  clause: 'clause',
  phrase: 'phrase',
  compound: 'compound',
  wrapper: 'wrapper',
  text: 'text',
};
const ORIGIN_EN = { T: 'traditional', P: 'tarkīb (pedagogical)', E: 'engineering' } as const;
const ORIGIN_SHORT = { T: 'traditional', P: 'tarkīb', E: 'engineering' } as const;

const ar = (t: { ar: string; alt?: { ar: string; school?: string }[] } | undefined) =>
  labelOf(t, TARKIB);

const cxFile = (id: string) => `${slugOf(id)}.svg`;

/** Slots a construction's content model names, as role IDs, in canonical order. */
function slotsOf(cx: Construction): string[] {
  const cm = contentModel(cx.content);
  return cm ? cmOrder(cm).map((s) => `role/${s}`) : [];
}

/** Roles that name the construction in `parents` without being in its content model. */
function extraParentsOf(cx: Construction): Role[] {
  const slots = new Set(slotsOf(cx));
  return registry.roles.filter((r) => r.parents.includes(cx.id) && !slots.has(r.id));
}

/** Roles allowed in any construction (or any clause) through `parents: [any | any_clause]`. */
function anywhereRoles(cx: Construction): Role[] {
  return registry.roles.filter(
    (r) => r.parents.includes('any') || (cx.kind === 'clause' && r.parents.includes('any_clause')),
  );
}

/** Each acceptance's targets: categories, constructions, word classes. */
function targetsOf(a: Acceptance): string[] {
  const out: string[] = [];
  if (a.cat) out.push(a.cat);
  if (a.cx) out.push(a.cx);
  if (a.class) out.push(...(Array.isArray(a.class) ? a.class : [a.class]));
  return out;
}

const conditional = (a: Acceptance) => Boolean(a.requires?.length || a.schools?.length);

function describeAcceptance(a: Acceptance): string {
  const parts: string[] = [];
  if (a.schools?.length) parts.push(`only for ${a.schools.map(slugOf).join(', ')}`);
  for (const c of a.requires ?? []) parts.push(conditionText(c));
  if (a.note) parts.push(a.note);
  return parts.join('; ');
}

function conditionText(c: Record<string, unknown>): string {
  const args = Object.entries(c)
    .filter(([k]) => k !== 'pred' && k !== 'note')
    .map(([k, v]) => `${k}=${typeof v === 'object' ? JSON.stringify(v) : String(v)}`);
  return `${slugOf(String(c.pred))}(${args.join(', ')})`;
}

/** Role → filler edges, one per target; solid when any acceptance of it is unconditional. */
function acceptEdges(r: Role): { target: string; line: Line; title: string }[] {
  const byTarget = new Map<string, { unconditional: boolean; notes: string[] }>();
  for (const a of r.accepts ?? []) {
    for (const t of targetsOf(a)) {
      const e = byTarget.get(t) ?? { unconditional: false, notes: [] };
      if (!conditional(a)) e.unconditional = true;
      const d = describeAcceptance(a);
      if (d) e.notes.push(d);
      byTarget.set(t, e);
    }
  }
  return [...byTarget].map(([target, e]) => ({
    target,
    line: e.unconditional ? 'solid' : 'dashed',
    title: `${r.id} accepts ${target}${e.notes.length ? ` — ${e.notes.join(' | ')}` : ''}`,
  }));
}

function cxNode(cx: Construction, hrefBase: string, sub?: string): GNode {
  return {
    id: cx.id,
    kind: 'cx',
    ar: ar(cx),
    en: cx.en,
    sub: sub ?? `${KIND_EN[cx.kind]} · ${ORIGIN_SHORT[cx.origin]}`,
    colour: 'none',
    href: `${hrefBase}${cxFile(cx.id)}`,
    title: [cx.id, cx.en, cx.content && `content: ${cx.content}`, cx.note]
      .filter(Boolean)
      .join('\n'),
  };
}

function roleNode(r: Role, id = r.id, sub?: string): GNode {
  return {
    id,
    kind: 'role',
    ar: ar(r),
    en: r.en,
    sub,
    colour: roleCase(r),
    title: [
      r.id,
      r.en,
      `case: ${CASE_NAME[r.case]}`,
      `family: ${familyOf(r.family)?.en ?? r.family}`,
      r.defn,
      r.note,
    ]
      .filter(Boolean)
      .join('\n'),
  };
}

function fillerNode(id: string, hrefBase: string): GNode | undefined {
  const cx = constructionOf(id);
  if (cx) return cxNode(cx, hrefBase);
  const cat = categoryOf(id);
  if (cat)
    return {
      id,
      kind: 'cat',
      ar: cat.ar,
      en: cat.en,
      colour: 'none',
      title: [id, cat.en, cat.note].filter(Boolean).join('\n'),
    };
  const cls = classOf(id);
  if (cls)
    return {
      id,
      kind: 'class',
      ar: ar(cls),
      en: cls.en,
      colour: 'none',
      dashed: cls.implicit_only,
      title: [id, cls.en, cls.note].filter(Boolean).join('\n'),
    };
  return undefined;
}

const ANY: Record<'any' | 'any_clause', GNode> = {
  any: {
    id: 'any',
    kind: 'any',
    ar: 'أي تركيب',
    en: 'any construction',
    colour: 'none',
    dashed: true,
    title: 'Roles whose parents include `any`',
  },
  any_clause: {
    id: 'any_clause',
    kind: 'any',
    ar: 'أي جملة',
    en: 'any clause',
    colour: 'none',
    dashed: true,
    title: 'Roles whose parents include `any_clause` (every construction of kind clause)',
  },
};

const NEUTRAL = semantic.linkNeutral;
const STRUCT = gold[600];

/** A construction a role accepts, drawn next to the categories (the real node is on the right). */
function refNode(id: string, hrefBase: string): GNode | undefined {
  const cx = constructionOf(id);
  if (!cx) return undefined;
  return {
    id: `ref:${id}`,
    kind: 'ref',
    ar: ar(cx),
    en: 'this construction',
    colour: 'none',
    dashed: true,
    href: `${hrefBase}${cxFile(cx.id)}`,
    title: `${cx.id} (${cx.en}): accepted directly by a role; its own node is in the constructions column`,
  };
}

/** The short English of a category: `nominal (single word…)` → `nominal`. */
const catShort = (id: string) => (categoryOf(id)?.en ?? slugOf(id)).replace(/\s*\(.*$/, '');

/**
 * Constructions grouped by the slot category they fill (`cx.category`). The groups carry the
 * recursion: a role that accepts `جملة` takes any construction in the `جملة` group.
 */
function fillsGroups(): GGroup[] {
  const order: (string | null)[] = [
    ...registry.categories
      .map((c) => c.id)
      .filter((id) => registry.constructions.some((cx) => cx.category === id)),
    'by_children',
    null,
  ];
  return order.map((cat) => {
    const members = registry.constructions.filter((cx) => cx.category === cat).map((cx) => cx.id);
    const id = `fills:${cat ?? 'root'}`;
    if (cat === 'by_children')
      return { id, kind: 'fills', en: 'fills: whatever its parts fill', members };
    if (cat === null) return { id, kind: 'fills', en: 'the text root', members };
    return { id, kind: 'fills', ar: categoryOf(cat)?.ar, en: `fills: ${catShort(cat)}`, members };
  });
}

/**
 * (1) The whole structure, right to left: constructions (grouped by what they fill) → role
 * slots (grouped by family) → what each role accepts (categories, constructions, word classes) →
 * the word-class tree. Kept acyclic so the layers read as columns.
 */
function grammarGraph(): Graph {
  const href = 'constructions/';
  const nodes = new Map<string, GNode>();
  const edges: GEdge[] = [];
  for (const cx of registry.constructions) {
    const n = cxNode(cx, href);
    if (cx.derived_from) n.sub = `${n.sub} · from ${slugOf(cx.derived_from.cx)}`;
    nodes.set(cx.id, n);
  }
  for (const r of registry.roles) nodes.set(r.id, roleNode(r));
  for (const c of registry.categories) {
    const n = fillerNode(c.id, href) as GNode;
    if (c.parent) n.sub = `a kind of ${catShort(c.parent)}`;
    nodes.set(c.id, n);
  }
  for (const c of registry.classes) nodes.set(c.id, fillerNode(c.id, href) as GNode);

  for (const cx of registry.constructions) {
    for (const s of slotsOf(cx)) {
      const r = roleOf(s);
      if (r)
        edges.push({
          source: cx.id,
          target: s,
          line: 'solid',
          colour: caseColours[roleCase(r)].edge,
        });
    }
    for (const r of extraParentsOf(cx))
      edges.push({
        source: cx.id,
        target: r.id,
        line: 'dashed',
        colour: caseColours[roleCase(r)].edge,
        title: `${r.id} lists ${cx.id} as a parent; the content model does not name it`,
      });
  }
  for (const r of registry.roles) {
    for (const p of r.parents) {
      if (p !== 'any' && p !== 'any_clause') continue;
      nodes.set(p, ANY[p]);
      edges.push({ source: p, target: r.id, line: 'solid', colour: caseColours[roleCase(r)].edge });
    }
    for (const e of acceptEdges(r)) {
      let target = e.target;
      if (target.startsWith('cx/')) {
        const ref = refNode(target, href);
        if (!ref) continue;
        nodes.set(ref.id, ref);
        target = ref.id;
      }
      if (nodes.has(target)) edges.push({ source: r.id, colour: NEUTRAL, ...e, target });
    }
  }
  for (const [cls, cats] of Object.entries(registry.classDefaults))
    for (const cat of cats)
      edges.push({ source: cat, target: cls, line: 'dotted', colour: STRUCT });
  for (const c of registry.classes)
    if (c.parent) edges.push({ source: c.parent, target: c.id, line: 'solid', colour: STRUCT });

  const families: GGroup[] = registry.families.map((f) => ({
    id: f.id,
    kind: 'family',
    ar: f.ar,
    en: f.en,
    members: registry.roles.filter((r) => r.family === f.id).map((r) => r.id),
  }));
  return {
    nodes: [...nodes.values()],
    edges,
    groups: [...fillsGroups(), ...families],
    direction: 'LEFT',
  };
}

/** The category a filler stands for in the overview: classes fold into their default category. */
function overviewTarget(id: string): string | undefined {
  if (id.startsWith('cat/')) return id;
  if (id.startsWith('cx/')) return `ref:${id}`;
  for (const c of classAncestry(id)) {
    const cats = registry.classDefaults[c];
    if (cats?.[0]) return cats[0];
  }
  return undefined;
}

/**
 * (3a) Constructions (grouped by what they fill) → the categories their slots take, one arrow per
 * construction and category, labelled with the roles that take it.
 */
function overviewGraph(): Graph {
  const href = 'constructions/';
  const nodes = new Map<string, GNode>();
  for (const cx of registry.constructions) nodes.set(cx.id, cxNode(cx, href));
  for (const c of registry.categories) {
    const n = fillerNode(c.id, href) as GNode;
    if (c.parent) n.sub = `a kind of ${catShort(c.parent)}`;
    nodes.set(c.id, n);
  }
  const edges: GEdge[] = [];
  for (const cx of registry.constructions) {
    const byTarget = new Map<string, { roles: Role[]; conditionalOnly: boolean }>();
    for (const s of slotsOf(cx)) {
      const r = roleOf(s);
      if (!r) continue;
      for (const a of r.accepts ?? []) {
        for (const t0 of targetsOf(a)) {
          const t = overviewTarget(t0);
          if (!t) continue;
          if (t.startsWith('ref:') && !nodes.has(t)) nodes.set(t, refNode(t0, href) as GNode);
          const e = byTarget.get(t) ?? { roles: [], conditionalOnly: true };
          if (!e.roles.includes(r)) e.roles.push(r);
          if (!conditional(a)) e.conditionalOnly = false;
          byTarget.set(t, e);
        }
      }
    }
    for (const [t, e] of byTarget) {
      const cases = new Set(e.roles.map(roleCase));
      const only = cases.size === 1 ? [...cases][0] : undefined;
      edges.push({
        source: cx.id,
        target: t,
        line: e.conditionalOnly ? 'dashed' : 'solid',
        colour: only && only !== 'none' ? caseColours[only].edge : NEUTRAL,
        label: e.roles.map(ar).join('، '),
        title: `${cx.id} → ${t.replace('ref:', '')} through ${e.roles.map((r) => r.id).join(', ')}`,
      });
    }
  }
  return { nodes: [...nodes.values()], edges, groups: fillsGroups(), direction: 'LEFT' };
}

function cardinality(required: boolean, max: number): string {
  if (max === Number.POSITIVE_INFINITY) return required ? 'one or more' : 'any number';
  if (max > 1) return required ? `1 to ${max}` : `up to ${max}`;
  return required ? 'required' : 'optional';
}

/** (3b) One construction: slots right to left, each with what may fill it. */
function constructionGraph(cx: Construction): Graph {
  const cm = contentModel(cx.content);
  const required = cm ? cmRequired(cm) : new Set<string>();
  const max = cm ? cmMax(cm) : new Map<string, number>();
  const nodes: GNode[] = [cxNode(cx, '', `${KIND_EN[cx.kind]} · ${ORIGIN_EN[cx.origin]}`)];
  const edges: GEdge[] = [];
  const fillers = new Map<string, GNode>();
  const slotNodes: GNode[] = [];
  const add = (r: Role, sub: string, line: Line, title?: string) => {
    const n = roleNode(r, `slot:${r.id}`, sub);
    n.head = cx.head === r.id;
    if (n.head) n.sub = `head · ${sub}`;
    slotNodes.push(n);
    edges.push({ source: cx.id, target: n.id, line, colour: caseColours[roleCase(r)].edge, title });
    for (const e of acceptEdges(r)) {
      const f = fillers.get(e.target) ?? fillerNode(e.target, '');
      if (!f) continue;
      fillers.set(e.target, f);
      edges.push({ source: n.id, target: e.target, line: e.line, colour: NEUTRAL, title: e.title });
    }
  };
  for (const id of slotsOf(cx)) {
    const r = roleOf(id);
    if (r) add(r, cardinality(required.has(slugOf(id)), max.get(slugOf(id)) ?? 1), 'solid');
  }
  for (const r of extraParentsOf(cx))
    add(
      r,
      'listed by the role',
      'dashed',
      `${r.id} lists ${cx.id} as a parent, outside the content model`,
    );
  // Right to left: the first slot is drawn rightmost.
  nodes.push(...slotNodes.reverse(), ...[...fillers.values()].reverse());
  edges.reverse();
  return { nodes, edges, groups: [], direction: 'DOWN', keepOrder: true };
}

// ---------------------------------------------------------------------------------------------
// Text metrics (no canvas in Node: estimated, then padded)
// ---------------------------------------------------------------------------------------------

const AR_FONT = "Amiri, 'Noto Naskh Arabic', serif";
const EN_FONT = 'Inter, system-ui, sans-serif';
const MARK = /\p{Mn}/u;
const ARABIC = /\p{Script=Arabic}/u;

function textWidth(s: string, px: number): number {
  let em = 0;
  for (const ch of s) {
    if (MARK.test(ch)) continue;
    if (ch === ' ') em += 0.28;
    else if (ARABIC.test(ch)) em += 0.5;
    else if (/[A-Z]/.test(ch)) em += 0.68;
    else if (/[mwMW]/.test(ch)) em += 0.82;
    else if (/[iljtf.,:;'’ʿ()|·!]/.test(ch)) em += 0.3;
    else if (/[0-9]/.test(ch)) em += 0.58;
    else em += 0.55;
  }
  return em * px;
}

/** Greedy word wrap to a pixel width, at most `maxLines` (the last one ellipsed). */
function wrap(s: string, px: number, width: number, maxLines = 3): string[] {
  const lines: string[] = [];
  let cur = '';
  for (const w of s.split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && textWidth(next, px) > width) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = `${lines[maxLines - 1]}…`;
  }
  return lines;
}

// ---------------------------------------------------------------------------------------------
// Node boxes
// ---------------------------------------------------------------------------------------------

const PAD_X = 12;
const PAD_Y = 8;
const AR_PX: Record<Kind, number> = { cx: 19, role: 17, cat: 17, class: 15, any: 16, ref: 15 };
const EN_PX = 11;
const SUB_PX = 10;
const EN_WRAP: Record<Kind, number> = {
  cx: 210,
  role: 200,
  cat: 170,
  class: 140,
  any: 140,
  ref: 140,
};

interface Box {
  w: number;
  h: number;
  en: string[];
}

function box(n: GNode): Box {
  const arPx = AR_PX[n.kind];
  const en = n.en ? wrap(n.en, EN_PX, EN_WRAP[n.kind], n.kind === 'cx' ? 3 : 2) : [];
  const widths = [
    textWidth(n.ar, arPx),
    ...en.map((l) => textWidth(l, EN_PX)),
    // The sub line is bold: allow for the heavier weight.
    n.sub ? textWidth(n.sub, SUB_PX) * 1.12 : 0,
  ];
  const h = PAD_Y * 2 + arPx * 1.5 + en.length * EN_PX * 1.35 + (n.sub ? SUB_PX * 1.6 : 0);
  return { w: Math.ceil(Math.max(...widths) + PAD_X * 2), h: Math.ceil(h), en };
}

// ---------------------------------------------------------------------------------------------
// Layout (elkjs)
// ---------------------------------------------------------------------------------------------

interface Placed {
  node: GNode;
  box: Box;
  x: number;
  y: number;
}
interface PlacedGroup {
  group: GGroup;
  x: number;
  y: number;
  w: number;
  h: number;
}
interface PlacedEdge {
  edge: GEdge;
  points: { x: number; y: number }[];
  label?: { x: number; y: number; w: number; h: number; lines: string[] };
}
interface Layout {
  w: number;
  h: number;
  nodes: Placed[];
  groups: PlacedGroup[];
  edges: PlacedEdge[];
}

const LABEL_PX = 13;
const GROUP_TITLE = 44;

async function layout(g: Graph): Promise<Layout> {
  const boxes = new Map(g.nodes.map((n) => [n.id, box(n)]));
  const inGroup = new Set(g.groups.flatMap((gr) => gr.members));
  const leaf = (n: GNode): ElkNode => {
    const b = boxes.get(n.id) as Box;
    return { id: n.id, width: b.w, height: b.h };
  };
  const byId = new Map(g.nodes.map((n) => [n.id, n]));
  const children: ElkNode[] = [
    ...g.nodes.filter((n) => !inGroup.has(n.id)).map(leaf),
    ...g.groups.map((gr) => ({
      id: gr.id,
      layoutOptions: {
        'elk.padding': `[top=${GROUP_TITLE},left=14,bottom=14,right=14]`,
        'elk.nodeSize.constraints': 'MINIMUM_SIZE',
        'elk.nodeSize.minimum': `(${Math.ceil(groupTitleWidth(gr) * 1.1) + 32}, 0)`,
      },
      children: gr.members.map((id) => leaf(byId.get(id) as GNode)),
    })),
  ];
  const labels = new Map<string, string[]>();
  const edges: ElkExtendedEdge[] = g.edges.map((e, i) => {
    const id = `e${i}`;
    const out: ElkExtendedEdge = { id, sources: [e.source], targets: [e.target] };
    if (e.label) {
      const lines = wrapArabicList(e.label, 180);
      labels.set(id, lines);
      const w = Math.max(...lines.map((l) => textWidth(l, LABEL_PX))) + 8;
      const lab: ElkLabel = {
        id: `${id}l`,
        text: e.label,
        width: w,
        height: lines.length * LABEL_PX * 1.45 + 4,
      };
      out.labels = [lab];
    }
    return out;
  });
  const options: Record<string, string> = {
    'elk.algorithm': 'layered',
    'elk.direction': g.direction,
    'elk.edgeRouting': 'ORTHOGONAL',
    'elk.json.shapeCoords': 'ROOT',
    'elk.json.edgeCoords': 'ROOT',
    'elk.padding': '[top=24,left=24,bottom=24,right=24]',
    'elk.spacing.nodeNode': g.direction === 'DOWN' ? '28' : '14',
    'elk.layered.spacing.nodeNodeBetweenLayers': g.direction === 'DOWN' ? '64' : '90',
    'elk.spacing.edgeNode': '12',
    'elk.spacing.edgeEdge': '6',
    'elk.layered.spacing.edgeNodeBetweenLayers': '16',
    'elk.layered.spacing.edgeEdgeBetweenLayers': '6',
    'elk.edgeLabels.placement': 'CENTER',
    'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
    'elk.layered.considerModelOrder.strategy': g.keepOrder ? 'NODES_AND_EDGES' : 'NONE',
    'elk.randomSeed': '1',
  };
  if (g.groups.length) options['elk.hierarchyHandling'] = 'INCLUDE_CHILDREN';
  if (g.keepOrder) options['elk.layered.crossingMinimization.forceNodeModelOrder'] = 'true';

  const root: ElkNode = { id: 'root', layoutOptions: options, children, edges };
  const res = await new ELK().layout(root);

  const nodes: Placed[] = [];
  const groups: PlacedGroup[] = [];
  const visit = (k: ElkNode) => {
    const n = byId.get(k.id);
    if (n) nodes.push({ node: n, box: boxes.get(n.id) as Box, x: k.x ?? 0, y: k.y ?? 0 });
    const gr = g.groups.find((x) => x.id === k.id);
    if (gr) groups.push({ group: gr, x: k.x ?? 0, y: k.y ?? 0, w: k.width ?? 0, h: k.height ?? 0 });
    for (const c of k.children ?? []) visit(c);
  };
  for (const c of res.children ?? []) visit(c);
  const placedEdges: PlacedEdge[] = (res.edges ?? []).map((e, i) => {
    const pts = (e.sections ?? []).flatMap((s) => [
      s.startPoint,
      ...(s.bendPoints ?? []),
      s.endPoint,
    ]);
    const l = e.labels?.[0];
    const lines = labels.get(e.id);
    return {
      edge: g.edges[i] as GEdge,
      points: pts,
      label:
        l && lines
          ? { x: l.x ?? 0, y: l.y ?? 0, w: l.width ?? 0, h: l.height ?? 0, lines }
          : undefined,
    };
  });
  return { w: res.width ?? 0, h: res.height ?? 0, nodes, groups, edges: placedEdges };
}

const groupTitleWidth = (gr: GGroup) =>
  Math.max(gr.ar ? textWidth(gr.ar, 17) : 0, gr.en ? textWidth(gr.en, EN_PX) : 0);

/** Wraps a '، '-joined list of Arabic names to a pixel width, keeping names whole. */
function wrapArabicList(s: string, width: number): string[] {
  const items = s.split('، ');
  const lines: string[] = [];
  let cur = '';
  for (const it of items) {
    const next = cur ? `${cur}، ${it}` : it;
    if (cur && textWidth(next, LABEL_PX) > width) {
      lines.push(cur);
      cur = it;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------------------------------------
// SVG
// ---------------------------------------------------------------------------------------------

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f = (n: number) => Number(n.toFixed(1));

const DASH: Record<Line, string> = { solid: '', dashed: '6 4', dotted: '2 3' };

interface Style {
  fill: string;
  stroke: string;
  text: string;
  rx: number;
  width: number;
}

function nodeStyle(n: GNode): Style {
  switch (n.kind) {
    case 'cx':
      return { fill: gold[200], stroke: gold[800], text: ink, rx: 4, width: 2 };
    case 'role': {
      const c = caseColours[n.colour];
      return {
        fill: c.fill,
        stroke: c.edge,
        text: n.colour === 'none' ? ink : c.text,
        rx: 12,
        width: n.head ? 3 : 1.5,
      };
    }
    case 'cat':
      return { fill: '#FFFFFF', stroke: gold[700], text: ink, rx: 999, width: 1.5 };
    case 'class':
      return { fill: gold[50], stroke: gold[600], text: ink, rx: 4, width: 1 };
    case 'any':
      return { fill: gold[50], stroke: gold[800], text: ink, rx: 12, width: 1.5 };
    case 'ref':
      return { fill: gold[100], stroke: gold[800], text: ink, rx: 4, width: 1.5 };
  }
}

function nodeSvg(p: Placed): string {
  const { node: n, box: b } = p;
  const s = nodeStyle(n);
  const cx = p.x + b.w / 2;
  const arPx = AR_PX[n.kind];
  const out: string[] = [];
  out.push(`<title>${esc(n.title)}</title>`);
  out.push(
    `<rect x="${f(p.x)}" y="${f(p.y)}" width="${b.w}" height="${b.h}" rx="${Math.min(s.rx, b.h / 2)}" fill="${s.fill}" stroke="${s.stroke}" stroke-width="${s.width}"${n.dashed ? ' stroke-dasharray="5 4"' : ''}/>`,
  );
  let y = p.y + PAD_Y + arPx * 0.75;
  out.push(
    `<text x="${f(cx)}" y="${f(y)}" font-size="${arPx}"${n.kind === 'cx' ? ' font-weight="700"' : ''} fill="${s.text}" text-anchor="middle" dominant-baseline="central" direction="rtl">${esc(n.ar)}</text>`,
  );
  y += arPx * 0.75 + EN_PX * 0.2;
  for (const l of b.en) {
    y += EN_PX * 1.35;
    out.push(
      `<text x="${f(cx)}" y="${f(y - EN_PX * 0.3)}" font-family="${EN_FONT}" font-size="${EN_PX}" fill="${s.text}" fill-opacity="0.8" text-anchor="middle">${esc(l)}</text>`,
    );
  }
  if (n.sub) {
    y += SUB_PX * 1.6;
    out.push(
      `<text x="${f(cx)}" y="${f(y - SUB_PX * 0.35)}" font-family="${EN_FONT}" font-size="${SUB_PX}" font-weight="600" fill="${semantic.textMuted}" text-anchor="middle" letter-spacing="0.02em">${esc(n.sub)}</text>`,
    );
  }
  const body = out.join('');
  return n.href
    ? `<a href="${esc(n.href)}" xlink:href="${esc(n.href)}"><g class="node">${body}</g></a>`
    : `<g class="node">${body}</g>`;
}

/** Orthogonal polyline with rounded corners. */
function pathD(pts: { x: number; y: number }[], r = 6): string {
  if (pts.length < 2) return '';
  const [first, ...rest] = pts as [{ x: number; y: number }, ...{ x: number; y: number }[]];
  let d = `M${f(first.x)},${f(first.y)}`;
  for (let i = 0; i < rest.length; i++) {
    const p = rest[i] as { x: number; y: number };
    const prev = (i === 0 ? first : rest[i - 1]) as { x: number; y: number };
    const next = rest[i + 1];
    if (!next) {
      d += ` L${f(p.x)},${f(p.y)}`;
      break;
    }
    const d1 = Math.hypot(p.x - prev.x, p.y - prev.y);
    const d2 = Math.hypot(next.x - p.x, next.y - p.y);
    const k = Math.min(r, d1 / 2, d2 / 2);
    const a = {
      x: p.x - ((p.x - prev.x) / (d1 || 1)) * k,
      y: p.y - ((p.y - prev.y) / (d1 || 1)) * k,
    };
    const b = {
      x: p.x + ((next.x - p.x) / (d2 || 1)) * k,
      y: p.y + ((next.y - p.y) / (d2 || 1)) * k,
    };
    d += ` L${f(a.x)},${f(a.y)} Q${f(p.x)},${f(p.y)} ${f(b.x)},${f(b.y)}`;
  }
  return d;
}

const markerId = (colour: string) => `arr-${colour.replace('#', '')}`;

function edgeSvg(e: PlacedEdge): string {
  const { edge } = e;
  const dash = DASH[edge.line] ? ` stroke-dasharray="${DASH[edge.line]}"` : '';
  const title = edge.title ? `<title>${esc(edge.title)}</title>` : '';
  return `<path d="${pathD(e.points)}" fill="none" stroke="${edge.colour}" stroke-width="1.3"${dash} stroke-opacity="0.85" marker-end="url(#${markerId(edge.colour)})">${title}</path>`;
}

function edgeLabelSvg(e: PlacedEdge): string {
  const l = e.label;
  if (!l) return '';
  const cx = l.x + l.w / 2;
  const lines = l.lines
    .map(
      (t, i) =>
        `<text x="${f(cx)}" y="${f(l.y + 2 + LABEL_PX * 1.45 * (i + 0.5))}" font-size="${LABEL_PX}" fill="${e.edge.colour === NEUTRAL ? ink : e.edge.colour}" text-anchor="middle" dominant-baseline="central" direction="rtl">${esc(t)}</text>`,
    )
    .join('');
  return `<g><rect x="${f(l.x)}" y="${f(l.y)}" width="${f(l.w)}" height="${f(l.h)}" rx="3" fill="${semantic.surfacePaper}" fill-opacity="0.9"/>${lines}</g>`;
}

function groupSvg(g: PlacedGroup): string {
  const cx = g.x + g.w / 2;
  const fills = g.group.kind === 'fills';
  const ar = g.group.ar;
  return [
    `<rect x="${f(g.x)}" y="${f(g.y)}" width="${f(g.w)}" height="${f(g.h)}" rx="10" fill="${fills ? gold[300] : gold[100]}" fill-opacity="${fills ? 0.22 : 0.45}" stroke="${fills ? gold[500] : gold[300]}" stroke-width="1.5"${fills ? ' stroke-dasharray="8 4"' : ''}/>`,
    ar
      ? `<text x="${f(cx)}" y="${f(g.y + 16)}" font-size="17" font-weight="700" fill="${gold[900]}" text-anchor="middle" dominant-baseline="central" direction="rtl">${esc(ar)}</text>`
      : '',
    g.group.en
      ? `<text x="${f(cx)}" y="${f(g.y + (ar ? 34 : 24))}" font-family="${EN_FONT}" font-size="${EN_PX}" fill="${semantic.textMuted}" text-anchor="middle">${esc(g.group.en)}</text>`
      : '',
  ].join('');
}

/** A free-standing chip, for the legend and the per-construction footer. */
function chip(x: number, y: number, n: GNode): { svg: string; w: number; h: number } {
  const b = box({ ...n, en: undefined, sub: undefined });
  const s = nodeStyle(n);
  const svg = [
    `<g class="chip">${n.title ? `<title>${esc(n.title)}</title>` : ''}`,
    `<rect x="${f(x)}" y="${f(y)}" width="${b.w}" height="${b.h}" rx="${Math.min(s.rx, b.h / 2)}" fill="${s.fill}" stroke="${s.stroke}" stroke-width="${s.width}"${n.dashed ? ' stroke-dasharray="5 4"' : ''}/>`,
    `<text x="${f(x + b.w / 2)}" y="${f(y + b.h / 2)}" font-size="${AR_PX[n.kind]}" fill="${s.text}" text-anchor="middle" dominant-baseline="central" direction="rtl">${esc(n.ar)}</text></g>`,
  ].join('');
  return { svg, w: b.w, h: b.h };
}

// --- Header and legend -----------------------------------------------------------------------

interface Header {
  title: string;
  svg: string;
  h: number;
  w: number;
}

function enText(x: number, y: number, s: string, px: number, opts = ''): string {
  const fill = opts.includes('fill=') ? '' : ` fill="${ink}"`;
  return `<text x="${f(x)}" y="${f(y)}" font-family="${EN_FONT}" font-size="${px}"${fill} ${opts}>${esc(s)}</text>`;
}

/** Title lines, then optional legend rows, starting at the top left. */
function header(
  title: string,
  subtitle: string[],
  legend: 'grammar' | 'overview' | null,
  links: [string, string][],
): Header {
  const out: string[] = [];
  const x = 28;
  let y = 40;
  let w = 0;
  out.push(enText(x, y, title, 22, 'font-weight="700"'));
  w = Math.max(w, textWidth(title, 22));
  y += 10;
  for (const s of subtitle) {
    y += 20;
    out.push(enText(x, y, s, 13, `fill-opacity="0.8"`));
    w = Math.max(w, textWidth(s, 13));
  }
  if (links.length) {
    y += 22;
    let lx = x;
    for (const [label, href] of links) {
      out.push(
        `<a href="${esc(href)}" xlink:href="${esc(href)}">${enText(lx, y, label, 13, `fill="${caseColours.raf.text}" text-decoration="underline"`)}</a>`,
      );
      lx += textWidth(label, 13) + 24;
    }
  }
  if (legend) {
    y += 22;
    const l = legendSvg(x, y, legend);
    out.push(l.svg);
    y += l.h;
    w = Math.max(w, l.w);
  }
  return { title, svg: out.join('\n'), h: y + 16, w: w + x * 2 };
}

function legendSvg(
  x0: number,
  y0: number,
  variant: 'grammar' | 'overview',
): { svg: string; w: number; h: number } {
  const ROW = 50;
  const out: string[] = [];
  let x = x0;
  let y = y0;
  let w = 0;
  const mid = () => y + ROW / 2;
  const row = (caption: string) => {
    w = Math.max(w, x - x0);
    if (x !== x0) y += ROW;
    x = x0;
    out.push(enText(x, mid() + 4, caption, 12, `font-weight="600" fill="${semantic.textMuted}"`));
    x += 104;
  };
  const sample = (n: GNode, label: string) => {
    const b = box({ ...n, en: undefined, sub: undefined });
    out.push(chip(x, mid() - b.h / 2, n).svg);
    x += b.w + 8;
    out.push(enText(x, mid() + 4, label, 12));
    x += textWidth(label, 12) + 22;
  };
  const node = (kind: Kind, a: string, colour: Case = 'none', dashed = false): GNode => ({
    id: `legend-${kind}-${colour}`,
    kind,
    ar: a,
    colour,
    title: '',
    dashed,
  });
  const line = (l: Line, label: string) => {
    out.push(
      `<path d="M${f(x)},${f(mid())} h36" stroke="${ink}" stroke-width="1.5"${DASH[l] ? ` stroke-dasharray="${DASH[l]}"` : ''} marker-end="url(#${markerId(ink)})"/>`,
    );
    x += 46;
    out.push(enText(x, mid() + 4, label, 12));
    x += textWidth(label, 12) + 22;
  };
  row('Nodes');
  sample(node('cx', 'تركيب'), 'construction');
  sample(node('cat', 'فئة'), 'filler category');
  sample(node('class', 'قسم'), 'word class');
  sample(node('ref', 'تركيب', 'none', true), 'construction accepted by a role (links to it)');
  row('Roles by case');
  sample(node('role', 'رفع', 'raf'), 'rafʿ');
  sample(node('role', 'نصب', 'nasb'), 'naṣb');
  sample(node('role', 'جر', 'jarr'), 'jarr');
  sample(node('role', 'جزم', 'jazm'), 'jazm');
  sample(node('role', '—'), 'no case · follows its head · by construction');
  row('Edges');
  if (variant === 'grammar') {
    line('solid', 'has slot / accepts / subclass');
    line('dashed', 'only under a condition or in one school');
    line('dotted', 'category is filled by word class');
  } else {
    line('solid', 'its slots take this (labels: the roles)');
    line('dashed', 'only under a condition or in one school');
  }
  w = Math.max(w, x - x0);
  return { svg: out.join('\n'), w, h: y + ROW - y0 };
}

let fontCss = '';

function svgDoc(lay: Layout, head: Header, extra?: { svg: string; h: number; w: number }): string {
  const gy = head.h;
  const w = Math.ceil(Math.max(lay.w, head.w, extra?.w ?? 0));
  const h = Math.ceil(gy + lay.h + (extra ? extra.h : 0));
  const colours = new Set([ink, ...lay.edges.map((e) => e.edge.colour)]);
  const markers = [...colours]
    .map(
      (c) =>
        `<marker id="${markerId(c)}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" fill="${c}"/></marker>`,
    )
    .join('');
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="${esc(AR_FONT)}" lang="ar">`,
    `<title>${esc(head.title)}</title>`,
    `<style>${fontCss}a .node:hover rect{stroke-width:3}a{cursor:pointer}</style>`,
    `<defs>${markers}</defs>`,
    `<rect width="100%" height="100%" fill="${semantic.surfacePaper}"/>`,
    head.svg,
    `<g transform="translate(0 ${gy})">`,
    ...lay.groups.map(groupSvg),
    ...lay.edges.map(edgeSvg),
    ...lay.nodes.map(nodeSvg),
    ...lay.edges.map(edgeLabelSvg),
    '</g>',
    extra ? `<g transform="translate(0 ${gy + lay.h})">${extra.svg}</g>` : '',
    '</svg>',
    '',
  ].join('\n');
}

// ---------------------------------------------------------------------------------------------
// Outputs
// ---------------------------------------------------------------------------------------------

const version = `${registry.name ?? 'tarkib-registry'} v${registry.version}`;
const counts = `${registry.constructions.length} constructions · ${registry.roles.length} roles in ${registry.families.length} families · ${registry.categories.length} categories · ${registry.classes.length} word classes`;

async function writeGrammar(dir: string): Promise<string> {
  const g = grammarGraph();
  const lay = await layout(g);
  const head = header(
    `Grammar map — ${version}`,
    [
      counts,
      'Right to left: constructions, grouped by the slot category they fill → their role slots (content model), grouped by family →',
      'what each role accepts: a category, a construction or a word class → the word-class tree.',
      'Recursion: a role that accepts a category (e.g. جملة) takes any construction in the group of that name on the right.',
      'Hover a node for its ID and definition; click a construction to open its own diagram.',
    ],
    'grammar',
    [['Overview', 'overview.svg']],
  );
  const file = join(dir, 'grammar.svg');
  writeFileSync(file, svgDoc(lay, head));
  return `${file}: ${g.nodes.length} nodes, ${g.edges.length} edges, ${g.groups.length} groups`;
}

async function writeOverview(dir: string): Promise<string> {
  const g = overviewGraph();
  const lay = await layout(g);
  const head = header(
    `Constructions overview — ${version}`,
    [
      'Right to left: each construction → the categories its slots take; the label lists the roles that take it.',
      'Recursion: a category on the left is filled by the constructions in the group of the same name on the right.',
      'Word classes fold into their category (حرف, فعل…). Click a construction to open its own diagram.',
    ],
    'overview',
    [['Full grammar map', 'grammar.svg']],
  );
  const file = join(dir, 'overview.svg');
  writeFileSync(file, svgDoc(lay, head));
  return `${file}: ${g.nodes.length} nodes, ${g.edges.length} edges`;
}

function facetLine(cx: Construction): string | undefined {
  const parts = Object.entries(cx.facets ?? {}).map(([fid, v]) => {
    const facet = facetOf(fid);
    const val = findValue(facet?.values, v);
    return `${facet?.en ?? slugOf(fid)}: ${val ? `${val.ar} (${val.en ?? v})` : v}`;
  });
  return parts.length ? `Facets — ${parts.join(' · ')}` : undefined;
}

/** The roles any clause (or any construction) may take, as chips flowing right to left. */
function footer(
  cx: Construction,
  width: number,
): { svg: string; h: number; w: number } | undefined {
  const shown = new Set([...slotsOf(cx), ...extraParentsOf(cx).map((r) => r.id)]);
  const roles = anywhereRoles(cx).filter((r) => !shown.has(r.id));
  if (!roles.length) return undefined;
  const out: string[] = [];
  const x0 = 28;
  const w = Math.max(width, 680);
  const right = w - x0;
  let x = right;
  let y = 8;
  const where = cx.kind === 'clause' ? 'any clause or any construction' : 'any construction';
  out.push(
    enText(
      x0,
      y + 12,
      `Also allowed here (roles whose parents are ${where}):`,
      13,
      `font-weight="600" fill="${semantic.textMuted}"`,
    ),
  );
  y += 24;
  let rowH = 0;
  for (const r of roles) {
    const n = roleNode(r);
    const b = box({ ...n, en: undefined, sub: undefined });
    if (x - b.w < x0) {
      x = right;
      y += rowH + 8;
      rowH = 0;
    }
    out.push(chip(x - b.w, y, n).svg);
    x -= b.w + 8;
    rowH = Math.max(rowH, b.h);
  }
  return { svg: out.join(''), h: y + rowH + 24, w };
}

async function writeConstructions(dir: string): Promise<string> {
  const sub = join(dir, 'constructions');
  mkdirSync(sub, { recursive: true });
  let total = 0;
  for (const cx of registry.constructions) {
    const g = constructionGraph(cx);
    const lay = await layout(g);
    const lines = [
      `${ar(cx)} — ${cx.en ?? ''}`,
      `${cx.id} · ${KIND_EN[cx.kind]} · ${ORIGIN_EN[cx.origin]} · fills: ${cx.category?.startsWith('cat/') ? `${categoryOf(cx.category)?.ar} (${slugOf(cx.category)})` : (cx.category ?? 'none (root)')} · order: ${cx.order}`,
    ];
    const fl = facetLine(cx);
    if (fl) lines.push(fl);
    if (cx.derived_from) {
      const base = constructionOf(cx.derived_from.cx);
      const map = Object.entries(cx.derived_from.map)
        // Inside an Arabic run the list reads right to left, so the arrow points left.
        .map(([a, b]) => `${ar(roleOf(`role/${a}`))} ← ${ar(roleOf(`role/${b}`))}`)
        .join('، ');
      lines.push(`Derived from ${ar(base)} (${cx.derived_from.cx}): ${map}`);
    }
    lines.push(`Content model: ${cx.content}`);
    const head = header(lines[0] as string, lines.slice(1), null, [
      ['Overview', '../overview.svg'],
      ['Full grammar map', '../grammar.svg'],
      ...(cx.derived_from
        ? ([[`Base: ${slugOf(cx.derived_from.cx)}`, cxFile(cx.derived_from.cx)]] as [
            string,
            string,
          ][])
        : []),
    ]);
    writeFileSync(join(sub, cxFile(cx.id)), svgDoc(lay, head, footer(cx, lay.w)));
    total++;
  }
  return `${sub}/: ${total} constructions`;
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  // npm runs workspace scripts in the package folder; INIT_CWD is where the user typed the command.
  const cwd = process.env.INIT_CWD ?? process.cwd();
  const out = resolve(cwd, arg('--out') ?? join(repo, 'docs/grammar-graph'));
  const only = arg('--only');
  if (process.argv.includes('--embed-fonts')) {
    const files = join(repo, 'node_modules/@fontsource/amiri/files');
    fontCss = ([400, 700] as const)
      .map((wgt) => {
        const data = readFileSync(join(files, `amiri-arabic-${wgt}-normal.woff2`)).toString(
          'base64',
        );
        return `@font-face{font-family:Amiri;font-weight:${wgt};src:url(data:font/woff2;base64,${data}) format('woff2')}`;
      })
      .join('');
  }
  mkdirSync(out, { recursive: true });
  const jobs = {
    grammar: writeGrammar,
    overview: writeOverview,
    constructions: writeConstructions,
  };
  for (const [name, job] of Object.entries(jobs)) {
    if (only && only !== name) continue;
    console.log(await job(out));
  }
}

await main();
