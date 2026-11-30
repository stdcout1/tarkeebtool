/**
 * The grammar graph on a React Flow canvas: a laid-out view (core `layoutGraph`) as flow nodes
 * and edges, and the frames of a change from one layout to the next (§5e F). Pure.
 */
import {
  caseColours,
  type GGroup,
  type GNode,
  type GraphBox,
  type GraphLayout,
  type GraphLine,
  gold,
  graphLabelColour,
  ink,
  semantic,
} from '@tarkeeb/core';
import type { Edge, Node, Viewport, XYPosition } from '@xyflow/react';
import type { CSSProperties } from 'react';

export type GNodeData = { g: GNode; box: GraphBox };
export type GGroupData = { group: GGroup };
export type GraphFlowNode = Node<GNodeData, 'gnode'> | Node<GGroupData, 'ggroup'>;

export type GEdgeData = {
  /** ELK's route, in flow coordinates (start, bends, end). */
  points: XYPosition[];
  line: GraphLine;
  /** Stroke as a CSS colour (a token where there is one). */
  colour: string;
  marker: string;
  label?: { x: number; y: number; w: number; h: number; lines: string[] };
  /** The label's text colour (ink on neutral edges, else the edge's). */
  labelColour: string;
  title?: string;
};
export type GraphFlowEdge = Edge<GEdgeData, 'elk'>;

export interface Flow {
  nodes: GraphFlowNode[];
  edges: GraphFlowEdge[];
  /** Bounds in flow coordinates (a flow shifted to hold a node still no longer starts at 0). */
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Core's literal colours → the tokens they mirror (tokens.css), so the canvas draws with tokens. */
const TOKEN = new Map<string, string>([
  ...Object.entries(gold).map(([k, v]) => [v, `var(--gold-${k})`] as const),
  ...Object.entries(caseColours).flatMap(([c, v]) =>
    (['text', 'fill', 'edge'] as const).map((p) => [v[p], `var(--case-${c}-${p})`] as const),
  ),
  [semantic.linkNeutral, 'var(--link-neutral)'],
  [ink, 'var(--ink)'],
]);
export const colourVar = (hex: string) => TOKEN.get(hex) ?? hex;
export const markerId = (hex: string) => `g-arrow-${hex.replace(/[^\w]/g, '')}`;

export function toFlow(lay: GraphLayout): Flow {
  const keyOf = new Map(lay.nodes.map((p) => [p.node.id, p.node.key]));
  const fixed = { selectable: false, draggable: false, connectable: false, focusable: false };
  const nodes: GraphFlowNode[] = [
    ...lay.groups.map(
      (p): GraphFlowNode => ({
        id: p.group.id,
        type: 'ggroup',
        position: { x: p.x, y: p.y },
        width: p.w,
        height: p.h,
        data: { group: p.group },
        zIndex: -1,
        ...fixed,
      }),
    ),
    ...lay.nodes.map(
      (p): GraphFlowNode => ({
        id: p.node.key,
        type: 'gnode',
        position: { x: p.x, y: p.y },
        width: p.box.w,
        height: p.box.h,
        data: { g: p.node, box: p.box },
        ...fixed,
      }),
    ),
  ];
  const seen = new Map<string, number>();
  // A hidden edge only placed a focus view's placeholder in its column: never drawn.
  const edges = lay.edges
    .filter((e) => !e.edge.hidden)
    .map((e): GraphFlowEdge => {
      const source = keyOf.get(e.edge.source) ?? e.edge.source;
      const target = keyOf.get(e.edge.target) ?? e.edge.target;
      let id = `${source}>${target}`;
      const n = seen.get(id) ?? 0;
      seen.set(id, n + 1);
      if (n) id = `${id}#${n}`;
      return {
        id,
        type: 'elk',
        source,
        target,
        selectable: false,
        focusable: false,
        data: {
          points: e.points,
          line: e.edge.line,
          colour: colourVar(e.edge.colour),
          marker: markerId(e.edge.colour),
          label: e.label,
          labelColour: colourVar(graphLabelColour(e.edge.colour)),
          title: e.edge.title,
        },
      };
    });
  return { nodes, edges, x: 0, y: 0, w: lay.w, h: lay.h };
}

/**
 * The same flow moved by (dx, dy): opening a family in place shifts the new layout so the family
 * stays exactly where it was, and nothing else (the camera) has to move in step with it.
 */
export function shifted(f: Flow, dx: number, dy: number): Flow {
  if (!dx && !dy) return f;
  const move = (p: XYPosition) => ({ x: p.x + dx, y: p.y + dy });
  return {
    nodes: f.nodes.map((n) => ({ ...n, position: move(n.position) }) as GraphFlowNode),
    edges: f.edges.map((e) =>
      e.data
        ? {
            ...e,
            data: {
              ...e.data,
              points: e.data.points.map(move),
              label: e.data.label && { ...e.data.label, ...move(e.data.label) },
            },
          }
        : e,
    ),
    x: f.x + dx,
    y: f.y + dy,
    w: f.w,
    h: f.h,
  };
}

/**
 * Every colour a grammar-graph edge can have (core: case edges, neutral, the word-class tree), each
 * with its arrowhead marker, as [marker id, CSS colour]: defined once, so the old links fading out
 * keep their arrowheads too.
 */
export const MARKERS: [string, string][] = [
  ...Object.values(caseColours).map((c) => c.edge),
  semantic.linkNeutral,
  gold[600],
].map((hex) => [markerId(hex), colourVar(hex)]);

/** For each node: its neighbours and the edges between them (what stays lit on hover). */
export function neighbourhoods(edges: readonly GraphFlowEdge[]) {
  const out = new Map<string, { nodes: Set<string>; edges: Set<string> }>();
  const at = (id: string) => {
    let n = out.get(id);
    if (!n) {
      n = { nodes: new Set([id]), edges: new Set() };
      out.set(id, n);
    }
    return n;
  };
  for (const e of edges) {
    for (const [a, b] of [
      [e.source, e.target],
      [e.target, e.source],
    ] as const) {
      const n = at(a);
      n.nodes.add(b);
      n.edges.add(e.id);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Going from one layout to the next
// ---------------------------------------------------------------------------------------------

/**
 * `leaving`: old links fade out. `moving`: nodes glide to their new places, new ones fade in.
 * `fading`: a crossfade's second half, the new layout fading in where it is (nothing glides).
 * `edges`: the new links fade in. `idle`: at rest (matches `data-graph-phase` in motion.css).
 */
export type Phase = 'idle' | 'leaving' | 'moving' | 'fading' | 'edges';

export interface Frame {
  nodes: GraphFlowNode[];
  edges: GraphFlowEdge[];
  phase: Phase;
  /**
   * The old links, drawn apart from React Flow while they fade out: its own links would drop out
   * for a frame whenever a node is re-measured.
   */
  ghost?: GraphFlowEdge[];
}

export interface Change {
  prev: Flow;
  next: Flow;
  /**
   * The node the change is about (the construction clicked, the family opened). New nodes grow
   * out of it when `grow`; leaving ones go back into it when `shrink`.
   */
  anchor?: string;
  /** The anchor's node in the new layout, when its key changes (a focus view's duplicate). */
  anchorTo?: string;
  grow?: boolean;
  shrink?: boolean;
}

const size = (n: GraphFlowNode) => ({ w: n.width ?? 0, h: n.height ?? 0 });

/** `n` centred on `on`. */
function centred(n: GraphFlowNode, on: GraphFlowNode): XYPosition {
  const a = size(on);
  const b = size(n);
  return { x: on.position.x + (a.w - b.w) / 2, y: on.position.y + (a.h - b.h) / 2 };
}

const withClass = (n: GraphFlowNode, cls: string, style?: CSSProperties): GraphFlowNode =>
  ({
    ...n,
    className: [n.className, cls].filter(Boolean).join(' '),
    style: style ? { ...n.style, ...style } : n.style,
  }) as GraphFlowNode;

const at = (n: GraphFlowNode, position: XYPosition, from?: GraphFlowNode): GraphFlowNode =>
  ({
    ...n,
    position,
    ...(from ? { width: from.width, height: from.height } : {}),
  }) as GraphFlowNode;

function split(c: Change) {
  const prevById = new Map(c.prev.nodes.map((n) => [n.id, n]));
  const nextIds = new Set(c.next.nodes.map((n) => n.id));
  const leaving = c.prev.nodes.filter((n) => !nextIds.has(n.id));
  const anchorBefore = c.anchor ? prevById.get(c.anchor) : undefined;
  const after = c.anchorTo ?? c.anchor;
  const anchorAfter = after ? c.next.nodes.find((n) => n.id === after) : undefined;
  return { prevById, leaving, anchorBefore, anchorAfter };
}

/**
 * First frame: what stays is still where it was (and its old size), what comes waits unseen (at
 * the anchor when it grows out of it), what goes starts to fade; the old links start to fade out.
 */
export function startFrame(c: Change): Frame {
  const { prevById, leaving, anchorBefore } = split(c);
  const nodes = c.next.nodes.map((n) => {
    const was = prevById.get(n.id);
    if (was) return at(n, was.position, was);
    const from = c.grow && anchorBefore ? centred(n, anchorBefore) : n.position;
    return withClass(at(n, from), 'm-graph-hidden');
  });
  return {
    nodes: [...leaving.map((n) => withClass(n, 'm-graph-exit')), ...nodes],
    edges: [],
    ghost: c.prev.edges,
    phase: 'leaving',
  };
}

/** Second frame: everything goes to its new place; new nodes fade in, a few at a time. */
export function moveFrame(c: Change): Frame {
  const { prevById, leaving, anchorAfter } = split(c);
  let i = 0;
  const nodes = c.next.nodes.map((n) =>
    prevById.has(n.id)
      ? n
      : withClass(n, 'm-graph-enter', { '--i': Math.min(i++, 4) } as CSSProperties),
  );
  const gone = leaving.map((n) =>
    withClass(c.shrink && anchorAfter ? at(n, centred(n, anchorAfter)) : n, 'm-graph-exit'),
  );
  return { nodes: [...gone, ...nodes], edges: [], ghost: c.prev.edges, phase: 'moving' };
}

/** After the move: the new links fade in; what left is gone. */
export function edgesFrame(next: Flow): Frame {
  return { nodes: next.nodes, edges: next.edges, phase: 'edges' };
}

export const restFrame = (f: Flow): Frame => ({ nodes: f.nodes, edges: f.edges, phase: 'idle' });

/**
 * A crossfade (the focus view entered from a node that isn't on screen, timeline K): first the old
 * layout fades out where it is, links and all…
 */
export function fadeOutFrame(prev: Flow): Frame {
  return {
    nodes: prev.nodes.map((n) => withClass(n, 'm-graph-exit')),
    edges: [],
    ghost: prev.edges,
    phase: 'leaving',
  };
}

/** …then the new one fades in at its own place (a node in both just reappears there). */
export function fadeInFrame(next: Flow): Frame {
  return {
    nodes: next.nodes.map((n) => withClass(n, 'm-graph-enter')),
    edges: [],
    phase: 'fading',
  };
}

/**
 * Reduced motion: the new layout at once, nothing moving; what is new (nodes, links) still fades
 * in briefly (motion.css keeps a 100 ms fade for it), so the change can be seen.
 */
export function appearFrame(prev: Flow, next: Flow): Frame {
  const was = new Set(prev.nodes.map((n) => n.id));
  return {
    nodes: next.nodes.map((n) => (was.has(n.id) ? n : withClass(n, 'm-graph-enter'))),
    edges: next.edges,
    phase: 'edges',
  };
}

/**
 * The point of a node that stays still on screen while it opens or closes in place: the middle of
 * its top edge, where its title is (a family's chip grows downward into its box).
 */
export function holdPoint(f: Flow, id: string): XYPosition | undefined {
  const n = f.nodes.find((x) => x.id === id);
  if (!n) return undefined;
  return { x: n.position.x + size(n).w / 2, y: n.position.y };
}

/** Is a node of this flow on screen (its middle inside the canvas) at this viewport? */
export function onScreen(f: Flow, id: string, vp: Viewport, screen: Size): boolean {
  const n = f.nodes.find((x) => x.id === id);
  if (!n) return false;
  const { w, h } = size(n);
  const x = (n.position.x + w / 2) * vp.zoom + vp.x;
  const y = (n.position.y + h / 2) * vp.zoom + vp.y;
  return x >= 0 && y >= 0 && x <= screen.w && y <= screen.h;
}

/** Does all of a flow show at this viewport, right of `inset` (the search card)? */
export function fitsOn(f: Flow, vp: Viewport, screen: Size, inset = 0): boolean {
  const x0 = f.x * vp.zoom + vp.x;
  const y0 = f.y * vp.zoom + vp.y;
  return x0 >= inset && y0 >= 0 && x0 + f.w * vp.zoom <= screen.w && y0 + f.h * vp.zoom <= screen.h;
}

/** A focus view's column caption ("USED IN", "FILLED BY"): centred over its column, in flow space. */
export interface ColumnCaption {
  side: 'used' | 'fills';
  text: string;
  x: number;
  y: number;
}

const CAPTION: Record<ColumnCaption['side'], string> = { used: 'Used in', fills: 'Filled by' };

/** The column captions of a focus view, from the extent of each side's nodes (and their boxes). */
export function columnCaptions(f: Flow): ColumnCaption[] {
  const out: ColumnCaption[] = [];
  for (const side of ['used', 'fills'] as const) {
    const ids = new Set(
      f.nodes.filter((n) => n.type === 'gnode' && n.data.g.side === side).map((n) => n.id),
    );
    if (!ids.size) continue;
    const boxes = f.nodes.filter(
      (n) => ids.has(n.id) || (n.type === 'ggroup' && n.data.group.members.some((m) => ids.has(m))),
    );
    const x0 = Math.min(...boxes.map((n) => n.position.x));
    const x1 = Math.max(...boxes.map((n) => n.position.x + size(n).w));
    const y0 = Math.min(...boxes.map((n) => n.position.y));
    out.push({ side, text: CAPTION[side], x: (x0 + x1) / 2, y: y0 });
  }
  return out;
}

/** A size in screen pixels. */
export interface Size {
  w: number;
  h: number;
}

/**
 * The camera after the canvas changes size (full screen on or off, the window resized), at the same
 * zoom. A graph edge that sat at the canvas's margin stays at the margin: the map opens from its
 * top and, when wide, from its right edge, where reading starts, and comes back there. Otherwise
 * the middle stays in the middle, a graph that fits is moved fully into view, and a bigger canvas
 * leaves no blank paper beside a graph that ran past the old one. `pad` is the margin, as a share
 * of the canvas.
 */
export function resized(
  vp: Viewport,
  from: Size,
  to: Size,
  f: Pick<Flow, 'x' | 'y' | 'w' | 'h'>,
  pad: number,
): Viewport {
  const axis = (v: number, start: number, length: number, was: number, now: number) => {
    const size = length * vp.zoom;
    const lo0 = start * vp.zoom + v;
    const hi0 = lo0 + size;
    const m0 = was * pad;
    const m = now * pad;
    const atLo = Math.abs(lo0 - m0) <= 1;
    const atHi = Math.abs(hi0 - (was - m0)) <= 1;
    let lo = lo0 + (now - was) / 2;
    if (atLo && atHi) {
      // It filled the canvas exactly: it stays centred.
    } else if (atHi) lo = now - m - size;
    else if (atLo) lo = m;
    else if (size <= now - 2 * m) lo = Math.min(Math.max(lo, m), now - m - size);
    else if (lo > m && lo0 < m0) lo = m;
    else if (lo + size < now - m && hi0 > was - m0) lo = now - m - size;
    return v + lo - lo0;
  };
  return {
    x: axis(vp.x, f.x, f.w, from.w, to.w),
    y: axis(vp.y, f.y, f.h, from.h, to.h),
    zoom: vp.zoom,
  };
}
