import { describe, expect, it } from 'vitest';
import { GEOMETRY, type Measure, scene } from '../src/diagram/scene.ts';
import { makeView } from '../src/model/view.ts';
import { exampleNames, loadExample } from './examples.ts';

const m: Measure = {
  sentence: (t) => 12 * t.length,
  typeChip: (t) => 7 * t.length,
  roleChip: (t) => 8 * t.length,
  label: (t) => 7 * t.length,
};

describe('diagram scene (spec §15)', () => {
  it('ex01: words, then the iḍāfa, then the clause, bottom-up', () => {
    const s = scene(loadExample('ex01'), m);
    expect(s.tiles.map((t) => t.text)).toEqual(['قَرَأَ', 'الطَّالِبُ', 'كِتَابَ', 'النَّحْوِ']);
    // right to left: each word is left of the one before it
    for (let i = 1; i < s.tiles.length; i++)
      expect((s.tiles[i]?.x ?? 0) < (s.tiles[i - 1]?.x ?? 0)).toBe(true);
    expect(s.tiles.map((t) => t.roleLabel)).toEqual(['فعل', 'فاعل', 'مضاف', 'مضاف إليه']);
    expect(s.tiles.map((t) => t.classLabel)).toEqual(['فعل ماض', 'اسم', 'اسم', 'اسم']);
    const [idafa, clause] = s.brackets;
    expect(idafa?.label.text).toBe('مركب إضافي');
    expect(idafa?.role?.text).toBe('مفعول به');
    expect(idafa?.position).toBe('nasb');
    expect(clause?.label.text).toBe('جملة فعلية خبرية');
    expect((clause?.row ?? 0) > (idafa?.row ?? 0)).toBe(true);
    expect(clause?.drops.map((d) => d.nodeId).sort()).toEqual(['ex01:n1', 'ex01:n2', 'ex01:n5']);
    // the mudaf shows its group's position (it is the head word)
    expect(s.tiles[2]?.position).toBe('nasb');
  });

  it('draws a dashed piece over non-members of a discontinuous group (ex03, ex04)', () => {
    for (const [name, id] of [
      ['ex03', 'ex03:n40'],
      ['ex04', 'ex04:n10'],
    ] as const) {
      const b = scene(loadExample(name), m).brackets.find((x) => x.nodeId === id);
      expect(b?.discontinuous, name).toBe(true);
      expect(
        b?.pieces.some((p) => p.dashed),
        name,
      ).toBe(true);
    }
  });

  it('draws relations only when asked, as arcs above the words', () => {
    const doc = loadExample('ex02');
    expect(scene(doc, m).arcs).toEqual([]);
    const s = scene(doc, m, {}, { relations: 'all' });
    expect(s.arcs.map((a) => a.type).sort()).toEqual(['rel/marji', 'rel/raabit']);
    expect(s.top).toBeGreaterThan(0);
  });

  it('marks nodes reached through a choice', () => {
    const s = scene(loadExample('ex02'), m);
    expect(s.brackets.some((b) => b.choiceId === 'ex02:c13')).toBe(true);
  });

  for (const size of ['standard', 'compact'] as const)
    for (const name of exampleNames) {
      it(`${name} (${size}): every view lays out inside the host with parents below children`, () => {
        const doc = loadExample(name);
        const geo = GEOMETRY[size];
        for (const rd of [undefined, ...Object.values(doc.readings ?? {})]) {
          const v = makeView(doc, rd ? { readingId: rd.id } : {});
          const s = scene(doc, m, v, { relations: 'all', geometry: geo });
          expect(s.geo).toBe(geo);
          for (const t of s.tiles) {
            expect(t.x).toBeGreaterThanOrEqual(geo.sideMargin);
            expect(t.x + t.width).toBeLessThanOrEqual(s.width - geo.sideMargin);
          }
          // Words are wordGap apart, right to left; parts of a word partGap apart.
          for (let i = 1; i < s.tiles.length; i++) {
            const a = s.tiles[i - 1];
            const b = s.tiles[i];
            if (!a || !b) continue;
            const gap = a.x - (b.x + b.width);
            expect(gap).toBe(a.wordIndex === b.wordIndex ? geo.partGap : geo.wordGap);
          }
          // Labels and chips sit on the bracket rows of this geometry.
          for (const b of s.brackets) {
            expect(b.y).toBe(s.top + geo.bracketTop + b.row * geo.rowStep);
            expect(b.label.y).toBe(b.y + geo.labelGap);
          }
          const row = new Map(s.brackets.map((b) => [b.nodeId, b.row]));
          for (const b of s.brackets) {
            for (const d of b.drops) {
              const r = row.get(d.nodeId);
              if (r !== undefined)
                expect(r, `${name} ${d.nodeId} under ${b.nodeId}`).toBeLessThan(b.row);
            }
          }
          expect(s.height).toBeGreaterThan(s.contentBottom);
        }
      });
    }
});

describe('compact geometry (phones, docs/HANDOFF-mobile.md §3c)', () => {
  const doc = loadExample('ex01');
  const std = scene(doc, m);
  const cmp = scene(doc, m, {}, { geometry: GEOMETRY.compact });

  it('has the compact numbers: tile y12 h64, chips at 88 and 120, bar at 158, rows from 184', () => {
    const c = GEOMETRY.compact;
    expect([c.sideMargin, c.wordGap, c.partGap]).toEqual([16, 32, 8]);
    expect([c.tileY, c.tileHeight, c.typeY, c.roleY, c.roleHeight]).toEqual([12, 64, 88, 120, 28]);
    expect([c.barY, c.barHeight, c.bracketTop, c.rowStep]).toEqual([158, 6, 184, 88]);
    expect(c.rowLabels).toBeNull();
  });

  it('is narrower and shorter than the standard drawing, with the same tiles and groups', () => {
    expect(cmp.width).toBeLessThan(std.width);
    expect(cmp.height).toBeLessThan(std.height);
    expect(cmp.tiles.map((t) => t.nodeId)).toEqual(std.tiles.map((t) => t.nodeId));
    expect(cmp.brackets.map((b) => [b.nodeId, b.row])).toEqual(
      std.brackets.map((b) => [b.nodeId, b.row]),
    );
    // As wide as the words (no minimum given): 16 px either side.
    expect(cmp.tiles.at(-1)?.x).toBe(16);
    const first = cmp.tiles[0];
    expect((first?.x ?? 0) + (first?.width ?? 0)).toBe(cmp.width - 16);
  });

  it('still lists the layers (rows) though it draws no captions', () => {
    expect(cmp.rows.map((r) => r.id)).toEqual(std.rows.map((r) => r.id));
  });
});

describe('minimum width (phase 3a: the scroller is the minimum, not 960)', () => {
  const doc = loadExample('ex01');

  it('is as wide as the words without one', () => {
    const s = scene(doc, m);
    const left = Math.min(...s.tiles.map((t) => t.x));
    expect(left).toBe(s.geo.sideMargin);
    expect(s.width).toBeLessThan(960);
  });

  it('centres a short sentence in a wider scroller, on whole pixels', () => {
    for (const size of ['standard', 'compact'] as const) {
      const bare = scene(doc, m, {}, { geometry: GEOMETRY[size] });
      const s = scene(doc, m, {}, { geometry: GEOMETRY[size], minWidth: bare.width + 101 });
      expect(s.width).toBe(bare.width + 101);
      const left = Math.min(...s.tiles.map((t) => t.x));
      const right = Math.max(...s.tiles.map((t) => t.x + t.width));
      expect(Math.abs(left - (s.width - right))).toBeLessThanOrEqual(1);
      for (const t of s.tiles) expect(Number.isInteger(t.x)).toBe(true);
    }
  });

  it('a sentence wider than the scroller keeps its own width (it scrolls)', () => {
    const bare = scene(doc, m, {}, { geometry: GEOMETRY.compact });
    const s = scene(doc, m, {}, { geometry: GEOMETRY.compact, minWidth: bare.width - 50 });
    expect(s.width).toBe(bare.width);
  });
});

describe('holes (top-down slots)', () => {
  it('draws an empty slot as a dashed role chip beside its group label', async () => {
    const { applyOp } = await import('../src/ops/ops.ts');
    const doc = loadExample('ex01');
    const withHole = applyOp(doc, {
      op: 'slot.add',
      parentId: 'ex01:n5',
      edgeId: 'hole',
      role: 'role/mudaf_ilayh',
    }).doc;
    const b = scene(withHole, m).brackets.find((x) => x.nodeId === 'ex01:n5');
    expect(b?.holes.map((h) => [h.edgeId, h.text])).toEqual([['hole', 'مضاف إليه']]);
    expect((b?.holes[0]?.x ?? 0) + (b?.holes[0]?.width ?? 0)).toBeLessThanOrEqual(b?.label.x ?? 0);
  });
});

describe('collapsed groups (gap G8)', () => {
  const doc = loadExample('ex01');
  const open = scene(doc, m);
  const idafa = open.brackets[0]?.nodeId as string;
  const s = scene(doc, m, makeView(doc), { collapsed: new Set([idafa]) });

  it('draws the group as one tile with its words, construction and role', () => {
    expect(s.tiles.map((t) => t.kind)).toEqual(['leaf', 'leaf', 'group']);
    const g = s.tiles[2];
    expect(g?.nodeId).toBe(idafa);
    expect(g?.text).toBe('كِتَابَ النَّحْوِ');
    expect(g?.classLabel).toBe('مركب إضافي');
    expect(g?.roleLabel).toBe('مفعول به');
    expect(g?.position).toBe('nasb');
  });

  it('drops the brackets inside it and keeps its parent attached to the tile', () => {
    expect(s.brackets.map((b) => b.label.text)).toEqual(['جملة فعلية خبرية']);
    expect(s.brackets[0]?.drops.map((d) => d.nodeId).sort()).toEqual(
      ['ex01:n1', 'ex01:n2', idafa].sort(),
    );
    expect(s.height).toBeLessThan(open.height);
  });

  it('an inner collapsed group under a collapsed one is covered by the outer', () => {
    const clause = open.brackets[1]?.nodeId as string;
    const both = scene(doc, m, makeView(doc), { collapsed: new Set([idafa, clause]) });
    expect(both.tiles).toHaveLength(1);
    expect(both.tiles[0]?.nodeId).toBe(clause);
    expect(both.brackets).toHaveLength(0);
  });
});
