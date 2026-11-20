import { describe, expect, it } from 'vitest';
import { Analysis, G, layout, type Measure, newAnalysis } from '../src/index.ts';
import sample from './fixtures/sample-1.json';

const a = Analysis.parse(sample);

/** Tile widths from the design frame "3 · Complete"; chips and labels kept small. */
const frameWidths: Record<string, number> = {
  ذَهَبْ: 96,
  تُ: 56,
  مِنَ: 80,
  البَيْتِ: 128,
  إِلَى: 80,
  المَسْجِدِ: 160,
};
const frameMeasure: Measure = {
  sentence: (t) => (frameWidths[t] ?? 56) - 2 * G.tilePadX,
  typeChip: () => 10,
  roleChip: () => 10,
  label: (t) => t.length * 6,
};

describe('layout of the golden fixture', () => {
  const L = layout(a, frameMeasure);
  const part = (id: string) => L.parts.find((p) => p.id === id);
  const link = (id: string) => L.links.find((l) => l.edgeId === id);

  it('places parts right-to-left at the frame positions', () => {
    expect(L.width).toBe(960);
    expect(['s6', 's5', 's4', 's3', 's2', 's1'].map((id) => part(id)?.x)).toEqual([
      80, 288, 416, 592, 720, 784,
    ]);
  });

  it('draws a shared tint behind parts of one word', () => {
    expect(L.groups).toEqual([{ wordId: 'w1', x: 712, y: 8, width: 176, height: 96 }]);
  });

  it('gives links into one head separate ports', () => {
    expect(['e1', 'e4', 'e5'].map((id) => link(id)?.port.x)).toEqual([804, 832, 860]);
    expect(link('e2')?.port.x).toBe(632);
  });

  it('puts link bottoms and labels on the frame levels', () => {
    expect(L.links.map((l) => [l.edgeId, l.bottom, l.label.y])).toEqual([
      ['e1', 248, 256],
      ['e2', 248, 256],
      ['e3', 248, 256],
      ['e4', 400, 408],
      ['e5', 456, 464],
    ]);
  });

  it('draws the frame link paths', () => {
    expect(link('e1')?.d).toBe(
      'M 748 200 L 748 236 Q 748 248 760 248 L 792 248 Q 804 248 804 236 L 804 207',
    );
    expect(link('e5')?.d).toBe(
      'M 224 352 L 224 444 Q 224 456 236 456 L 848 456 Q 860 456 860 444 L 860 207',
    );
  });

  it('centres labels under the lowest segment', () => {
    const l = link('e4')?.label;
    expect(l && l.x + l.width / 2).toBe(688);
  });

  it('colours links by dependent, phrase links neutral', () => {
    expect(L.links.map((l) => l.case)).toEqual(['raf', 'jarr', 'jarr', 'none', 'none']);
  });

  it('draws phrase brackets, labels and dots', () => {
    expect(
      L.phrases.map((p) => [p.id, p.x, p.width, p.label.text, p.label.y, p.dot.x, p.dot.y]),
    ).toEqual([
      ['p1', 416, 256, 'شبه جملة', 312, 540, 344],
      ['p2', 80, 288, 'شبه جملة', 312, 220, 344],
    ]);
    expect(L.phrases[0]?.d).toBe('M 417 296 L 417 304 L 671 304 L 671 296');
  });

  it('sizes the host to the frame', () => {
    expect(L.height).toBe(512);
    expect(L.rows.map((r) => [r.id, r.y])).toEqual([
      ['words', 48],
      ['type', 116],
      ['role', 152],
      ['links', 232],
      ['phrases', 316],
    ]);
  });

  it('labels type and role chips', () => {
    expect(L.parts.map((p) => [p.typeLabel, p.roleLabel])).toEqual([
      ['فعل', 'فعل ماضٍ'],
      ['ضمير', 'فاعل'],
      ['حرف', 'حرف جر'],
      ['اسم', 'اسم مجرور'],
      ['حرف', 'حرف جر'],
      ['اسم', 'اسم مجرور'],
    ]);
  });
});

describe('layout rules', () => {
  it('grows the host for long sentences', () => {
    const wide: Measure = { ...frameMeasure, sentence: () => 400 };
    expect(layout(a, wide).width).toBeGreaterThan(960);
  });

  it('only takes the height of layers that have content', () => {
    const bare = newAnalysis('ذَهَبْتُ مِنَ البَيْتِ');
    const L = layout(bare, frameMeasure);
    expect(L.height).toBe(G.groupY + G.groupHeight + G.bottomPadding);
    expect(L.rows.map((r) => r.id)).toEqual(['words']);
  });

  it('never makes a part narrower than 56', () => {
    const tiny: Measure = {
      sentence: () => 1,
      typeChip: () => 1,
      roleChip: () => 1,
      label: () => 1,
    };
    expect(Math.min(...layout(a, tiny).parts.map((p) => p.width))).toBe(56);
  });
});
