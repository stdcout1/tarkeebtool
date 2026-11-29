import {
  type ElkEngine,
  type ElkNodeJson,
  grammarGraph,
  layoutGraph,
  viewGraph,
} from '@tarkeeb/core';
import ELK, { type ElkNode } from 'elkjs/lib/elk.bundled.js';
import { describe, expect, it } from 'vitest';
import {
  type Change,
  edgesFrame,
  type Flow,
  holdPoint,
  MARKERS,
  moveFrame,
  neighbourhoods,
  resized,
  shifted,
  startFrame,
  toFlow,
} from './flow.ts';

const elk = new ELK();
const engine: ElkEngine = {
  layout: (g) => elk.layout(g as ElkNode) as unknown as Promise<ElkNodeJson>,
};
const none = { families: new Set<string>(), classes: new Set<string>() };
const umdaOpen = { families: new Set(['fam/umda']), classes: new Set<string>() };

const folded = toFlow(await layoutGraph(grammarGraph(none), engine));
const opened = toFlow(await layoutGraph(grammarGraph(umdaOpen), engine));
const ismiyya = toFlow(
  await layoutGraph(viewGraph({ kind: 'construction', id: 'cx/jumla_ismiyya' }), engine),
);

const byId = (f: Flow | { nodes: Flow['nodes'] }, id: string) => f.nodes.find((n) => n.id === id);

describe('toFlow', () => {
  it('names nodes by key, so a slot is its role and matches the map', () => {
    expect(byId(ismiyya, 'role/mubtada')?.type).toBe('gnode');
    expect(ismiyya.nodes.some((n) => n.id.startsWith('slot:'))).toBe(false);
    for (const e of ismiyya.edges) {
      expect(byId(ismiyya, e.source)).toBeDefined();
      expect(byId(ismiyya, e.target)).toBeDefined();
    }
  });

  it('draws groups underneath, and every node at the size core laid out', () => {
    const groups = folded.nodes.filter((n) => n.type === 'ggroup');
    expect(groups.length).toBeGreaterThan(0);
    for (const g of groups) expect(g.zIndex).toBe(-1);
    for (const n of folded.nodes) expect(n.width && n.height).toBeTruthy();
  });

  it('gives each edge a unique id and a token colour with a defined arrowhead', () => {
    const ids = opened.edges.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    const defined = new Set(MARKERS.map(([id]) => id));
    for (const e of opened.edges) {
      expect(e.data?.colour).toMatch(/^var\(--/);
      expect(defined).toContain(e.data?.marker);
    }
  });

  it('a folded family and its open box are one node (it grows from the chip)', () => {
    expect(byId(folded, 'fam/umda')?.type).toBe('gnode');
    expect(byId(opened, 'fam/umda')?.type).toBe('ggroup');
  });
});

describe('frames of a change', () => {
  const open: Change = { prev: folded, next: opened, anchor: 'fam/umda', grow: true };

  it('first frame: what stays is where it was, what comes waits unseen at the anchor', () => {
    const f = startFrame(open);
    const kept = byId(f, 'cx/jumla_ismiyya');
    expect(kept?.position).toEqual(byId(folded, 'cx/jumla_ismiyya')?.position);
    const role = byId(f, 'role/mubtada');
    expect(role?.className).toContain('m-graph-hidden');
    const chip = byId(folded, 'fam/umda');
    const at = {
      x: (chip?.position.x ?? 0) + (chip?.width ?? 0) / 2,
      y: (chip?.position.y ?? 0) + (chip?.height ?? 0) / 2,
    };
    expect((role?.position.x ?? 0) + (role?.width ?? 0) / 2).toBeCloseTo(at.x);
    expect((role?.position.y ?? 0) + (role?.height ?? 0) / 2).toBeCloseTo(at.y);
    // The box starts at the chip's size.
    expect(byId(f, 'fam/umda')?.width).toBe(chip?.width);
    // Old links leave as a ghost; React Flow draws none until the new ones.
    expect(f.edges).toEqual([]);
    expect(f.ghost).toBe(folded.edges);
    expect(f.phase).toBe('leaving');
  });

  it('second frame: everything at its new place; new nodes fade in, at most 4 stagger steps', () => {
    const f = moveFrame(open);
    expect(byId(f, 'role/mubtada')?.position).toEqual(byId(opened, 'role/mubtada')?.position);
    const entering = f.nodes.filter((n) => n.className?.includes('m-graph-enter'));
    expect(entering.length).toBeGreaterThan(0);
    for (const n of entering)
      expect((n.style as Record<string, number>)['--i']).toBeLessThanOrEqual(4);
    expect(f.phase).toBe('moving');
  });

  it('closing: leaving nodes go back into the anchor as they fade', () => {
    const close: Change = { prev: opened, next: folded, anchor: 'fam/umda', shrink: true };
    const f = moveFrame(close);
    const role = byId(f, 'role/mubtada');
    expect(role?.className).toContain('m-graph-exit');
    const chip = byId(folded, 'fam/umda');
    expect((role?.position.x ?? 0) + (role?.width ?? 0) / 2).toBeCloseTo(
      (chip?.position.x ?? 0) + (chip?.width ?? 0) / 2,
    );
  });

  it('then the new links fade in, and nothing that left remains', () => {
    const f = edgesFrame(opened);
    expect(f.edges).toBe(opened.edges);
    expect(f.nodes).toBe(opened.nodes);
    expect(f.ghost).toBeUndefined();
  });

  it('holds a node by the middle of its top edge', () => {
    const n = byId(folded, 'fam/umda');
    expect(holdPoint(folded, 'fam/umda')).toEqual({
      x: (n?.position.x ?? 0) + (n?.width ?? 0) / 2,
      y: n?.position.y,
    });
  });
});

it('a node lights up with its neighbours and the links between them', () => {
  const near = neighbourhoods(ismiyya.edges).get('role/mubtada');
  expect(near?.nodes).toContain('role/mubtada');
  expect(near?.nodes).toContain('cx/jumla_ismiyya');
  for (const id of near?.edges ?? []) {
    const e = ismiyya.edges.find((x) => x.id === id);
    expect([e?.source, e?.target]).toContain('role/mubtada');
  }
});

it('a shifted flow moves everything by the same amount, its bounds too', () => {
  const s = shifted(folded, 10, -20);
  const before = byId(folded, 'fam/umda');
  expect(byId(s, 'fam/umda')?.position).toEqual({
    x: (before?.position.x ?? 0) + 10,
    y: (before?.position.y ?? 0) - 20,
  });
  expect(s.edges[0]?.data?.points[0]).toEqual({
    x: (folded.edges[0]?.data?.points[0]?.x ?? 0) + 10,
    y: (folded.edges[0]?.data?.points[0]?.y ?? 0) - 20,
  });
  expect([s.x, s.y, s.w]).toEqual([10, -20, folded.w]);
});

describe('resized: the camera when the canvas changes size (full screen)', () => {
  const small = { w: 800, h: 600 };
  const big = { w: 1600, h: 1000 };
  const pad = 0.05;
  const graph = (w: number, h: number) => ({ x: 0, y: 0, w, h });

  it('keeps a wide graph at its right edge and its top, and comes back to the same place', () => {
    const g = graph(2000, 3000);
    const vp = { x: 760 - 2000, y: 30, zoom: 1 };
    const full = resized(vp, small, big, g, pad);
    expect(full).toEqual({ x: 1520 - 2000, y: 50, zoom: 1 });
    expect(resized(full, big, small, g, pad)).toEqual(vp);
  });

  it('keeps a graph that filled the width centred', () => {
    const g = graph(720, 3000);
    const vp = { x: 40, y: 30, zoom: 1 };
    const full = resized(vp, small, big, g, pad);
    expect(full.x).toBe(440);
    expect(resized(full, big, small, g, pad).x).toBe(40);
  });

  it('otherwise keeps the middle in the middle', () => {
    const g = graph(4000, 4000);
    const vp = { x: -1500, y: -1500, zoom: 1 };
    const full = resized(vp, small, big, g, pad);
    expect([full.x, full.y]).toEqual([-1100, -1300]);
  });

  it('leaves no blank paper past an edge that ran off the old canvas', () => {
    expect(resized({ x: -100, y: -2000, zoom: 1 }, small, big, graph(2000, 4000), pad).x).toBe(80);
  });

  it('shows a graph whole once it fits', () => {
    const g = graph(1000, 500);
    const full = resized({ x: -600, y: 0, zoom: 1 }, small, big, g, pad);
    expect(full.x).toBe(80);
    expect(full.y).toBeGreaterThanOrEqual(50);
    expect(full.y + 500).toBeLessThanOrEqual(950);
  });
});
