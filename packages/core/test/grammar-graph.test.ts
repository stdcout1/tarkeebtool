import ELK, { type ElkNode } from 'elkjs/lib/elk.bundled.js';
import { describe, expect, it } from 'vitest';
import {
  type ElkEngine,
  type ElkNodeJson,
  fileLink,
  type Graph,
  type GraphView,
  grammarGraph,
  graphSvg,
  layoutGraph,
  overviewGraph,
  viewGraph,
} from '../src/index.ts';
import { classAncestry, registry } from '../src/registry/index.ts';

const elk = new ELK();
const engine: ElkEngine = {
  layout: (g) => elk.layout(g as ElkNode) as unknown as Promise<ElkNodeJson>,
};

const views: GraphView[] = [
  { kind: 'map' },
  { kind: 'overview' },
  ...registry.constructions.map((cx) => ({ kind: 'construction' as const, id: cx.id })),
];

const closed = { families: new Set<string>(), classes: new Set<string>() };

/** Every edge joins drawn nodes, and every group member is a drawn node. */
function consistent(g: Graph) {
  const ids = new Set(g.nodes.map((n) => n.id));
  for (const e of g.edges) {
    expect(ids, `${e.source} → ${e.target}`).toContain(e.source);
    expect(ids, `${e.source} → ${e.target}`).toContain(e.target);
  }
  for (const gr of g.groups) for (const m of gr.members) expect(ids).toContain(m);
}

describe('grammar graph model', () => {
  it.each(views.map((v) => [v.kind === 'construction' ? v.id : v.kind, v] as const))(
    '%s: ids are unique and edges join drawn nodes',
    (_, v) => {
      const g = viewGraph(v);
      const ids = g.nodes.map((n) => n.id);
      expect(new Set(ids).size).toBe(ids.length);
      consistent(g);
    },
  );

  it('the full map draws every construction, role, category and word class', () => {
    const ids = new Set(grammarGraph().nodes.map((n) => n.id));
    for (const t of [
      ...registry.constructions,
      ...registry.roles,
      ...registry.categories,
      ...registry.classes,
    ])
      expect(ids).toContain(t.id);
  });

  it('the overview draws constructions and categories, and labels every edge', () => {
    const g = overviewGraph();
    const ids = new Set(g.nodes.map((n) => n.id));
    for (const t of [...registry.constructions, ...registry.categories])
      expect(ids).toContain(t.id);
    expect(g.edges.every((e) => e.label)).toBe(true);
  });

  it('a slot keeps its role as key, so it can be matched with the map', () => {
    const map = new Set(grammarGraph().nodes.map((n) => n.key));
    for (const cx of registry.constructions) {
      const g = viewGraph({ kind: 'construction', id: cx.id });
      for (const n of g.nodes.filter((x) => x.id.startsWith('slot:'))) {
        expect(n.key).toBe(n.id.slice('slot:'.length));
        expect(map).toContain(n.key);
      }
    }
  });

  it('a construction that takes itself draws a stand-in, not itself twice', () => {
    const g = viewGraph({ kind: 'construction', id: 'cx/fiil_murakkab' });
    expect(g.nodes.filter((n) => n.id === 'cx/fiil_murakkab')).toHaveLength(1);
    expect(g.nodes.some((n) => n.id === 'ref:cx/fiil_murakkab')).toBe(true);
  });
});

describe('the folded map (the app)', () => {
  const g = grammarGraph(closed);

  it('folds each family into one node, with its role count', () => {
    consistent(g);
    expect(g.nodes.some((n) => n.kind === 'role')).toBe(false);
    for (const f of registry.families) {
      const n = g.nodes.find((x) => x.id === f.id);
      const roles = registry.roles.filter((r) => r.family === f.id).length;
      expect(n?.kind).toBe('family');
      expect(n?.sub).toBe(`${roles} ${roles === 1 ? 'role' : 'roles'}`);
      expect(n?.toggle).toEqual({ kind: 'family', id: f.id, open: false });
    }
    expect(g.groups.every((gr) => gr.kind === 'fills')).toBe(true);
  });

  it('draws each pair of nodes once', () => {
    const pairs = g.edges.map((e) => `${e.source} ${e.target}`);
    expect(new Set(pairs).size).toBe(pairs.length);
  });

  it('shows only the root word classes, each counting what it hides', () => {
    const classes = g.nodes.filter((n) => n.kind === 'class');
    const roots = registry.classes.filter((c) => !c.parent);
    expect(classes.map((n) => n.id).sort()).toEqual(roots.map((c) => c.id).sort());
    for (const r of roots) {
      const hidden = registry.classes.filter(
        (c) => c.id !== r.id && classAncestry(c.id).includes(r.id),
      );
      const n = classes.find((x) => x.id === r.id);
      if (hidden.length) expect(n?.sub).toBe(`+${hidden.length} subclasses`);
    }
  });

  it('opening one family shows its roles in their group and leaves the rest folded', () => {
    const fam = registry.families[0]?.id as string;
    const open = grammarGraph({ families: new Set([fam]), classes: new Set() });
    consistent(open);
    const members = registry.roles.filter((r) => r.family === fam).map((r) => r.id);
    const ids = new Set(open.nodes.map((n) => n.id));
    for (const m of members) expect(ids).toContain(m);
    expect(ids).not.toContain(fam);
    expect(open.groups.find((gr) => gr.id === fam)?.members.sort()).toEqual(members.sort());
    expect(open.nodes.filter((n) => n.kind === 'family')).toHaveLength(
      registry.families.length - 1,
    );
  });

  it('opening a root class shows its children, folding theirs', () => {
    const open = grammarGraph({ families: new Set(), classes: new Set(['class/ism']) });
    consistent(open);
    const ids = new Set(open.nodes.map((n) => n.id));
    for (const c of registry.classes.filter((x) => x.parent === 'class/ism'))
      expect(ids).toContain(c.id);
    expect(open.nodes.find((n) => n.id === 'class/ism')?.toggle?.open).toBe(true);
  });
});

describe('layout and SVG', () => {
  it.each([
    ['folded map', grammarGraph(closed)],
    ['a construction', viewGraph({ kind: 'construction', id: 'cx/jumla_ismiyya' })],
  ] as const)('%s: ELK places every node and routes every edge', async (_, g) => {
    const lay = await layoutGraph(g, engine);
    expect(lay.nodes).toHaveLength(g.nodes.length);
    expect(lay.edges).toHaveLength(g.edges.length);
    for (const p of lay.nodes) expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
    for (const e of lay.edges) expect(e.points.length).toBeGreaterThanOrEqual(2);
    expect(lay.w).toBeGreaterThan(0);
  });

  it('links between files are relative to where each file sits', () => {
    const cx: GraphView = { kind: 'construction', id: 'cx/idafa' };
    expect(fileLink(cx, { kind: 'map' })).toBe('constructions/idafa.svg');
    expect(fileLink({ kind: 'map' }, cx)).toBe('../grammar.svg');
    expect(fileLink({ kind: 'construction', id: 'cx/naat' }, cx)).toBe('naat.svg');
  });

  it('writes a standalone document with the given links and fonts', async () => {
    const view: GraphView = { kind: 'construction', id: 'cx/jumla_ismiyya' };
    const lay = await layoutGraph(viewGraph(view), engine);
    const svg = graphSvg(view, lay, {
      link: (to) => `https://example.test/${to.kind}`,
      fontCss: '@font-face{font-family:Amiri}',
    });
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    expect(svg).toContain('@font-face{font-family:Amiri}');
    expect(svg).toContain('href="https://example.test/overview"');
    expect(svg).toContain('Also allowed here');
  });
});
