import { describe, expect, it } from 'vitest';
import { Analysis, layout, letterCount, type Measure, newAnalysis } from '../src/index.ts';
import sample from './fixtures/sample-1.json';

const a = Analysis.parse(sample);

/** Widths measured in Chromium with the self-hosted Amiri (see the Phase 5 report). */
const measured = {
  sentence: { ذَهَبْ: 71.4, تُ: 37, مِنَ: 40.2, البَيْتِ: 70.5, إِلَى: 37.4, المَسْجِدِ: 85.8 },
  roleChip: { 'فعل ماضٍ': 67.7, فاعل: 31.2, 'حرف جر': 59.8, 'اسم مجرور': 62.5 },
  typeChip: { فعل: 20.9, ضمير: 22, حرف: 29.8, اسم: 18 },
  label: { فاعل: 24.9, مجرور: 28, متعلق: 30.1, 'شبه جملة': 44.2 },
} as Record<Exclude<keyof Measure, 'caption'>, Record<string, number>>;
const look = (k: Exclude<keyof Measure, 'caption'>) => (t: string) => measured[k][t] ?? 40;
const frameMeasure: Measure = {
  sentence: look('sentence'),
  typeChip: look('typeChip'),
  roleChip: look('roleChip'),
  label: look('label'),
};

describe('layout of the golden fixture (real measurements)', () => {
  const L = layout(a, frameMeasure);
  const part = (id: string) => L.parts.find((p) => p.id === id);
  const link = (id: string) => L.links.find((l) => l.edgeId === id);

  it('sizes tiles like the frame, with extra room for long words', () => {
    expect(['s1', 's2', 's3', 's4', 's5', 's6'].map((id) => part(id)?.width)).toEqual([
      96, 56, 80, 128, 80, 160,
    ]);
  });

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
      ['p1', 416, 256, 'جار ومجرور', 312, 540, 344],
      ['p2', 80, 288, 'جار ومجرور', 312, 220, 344],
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
    expect(L.height).toBe(112); // the Start frame's host height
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

describe('labelling states (Labelling frame)', () => {
  it('shows a dashed الدور؟ chip and a bar for a typed part without a role', () => {
    const b = structuredClone(a);
    const seg = b.words[4]?.segments[0] as { role?: string };
    delete seg.role;
    b.edges = b.edges.filter((e) => e.dep !== 's6');
    const L = layout(b, frameMeasure);
    const s6 = L.parts.find((p) => p.id === 's6');
    expect([s6?.roleLabel, s6?.rolePlaceholder, s6?.x, s6?.width]).toEqual(['', true, 80, 160]);
  });

  it('draws suggested links with the wide dashed label', () => {
    const b = structuredClone(a);
    const e3 = b.edges.find((e) => e.id === 'e3');
    if (e3) e3.status = 'suggested';
    const L = layout(b, { ...frameMeasure, caption: () => 112 });
    const l = L.links.find((x) => x.edgeId === 'e3');
    expect([l?.suggested, l?.label.suggested, l?.label.x, l?.label.width]).toEqual([
      true,
      true,
      148,
      192,
    ]);
  });
});

describe('letterCount', () => {
  it('counts a base letter with its harakat as one letter', () => {
    expect(['ذَهَبْ', 'تُ', 'البَيْتِ', 'المَسْجِدِ'].map(letterCount)).toEqual([3, 1, 5, 6]);
  });
});
