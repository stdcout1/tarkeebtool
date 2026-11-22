import { describe, expect, it } from 'vitest';
import {
  Analysis,
  analysisStatus,
  caseResolver,
  completeness,
  generateIrab,
  progress,
  validate,
} from '../src/index.ts';
import sample from './fixtures/sample-1.json';

const base = (): Analysis => Analysis.parse(structuredClone(sample));
const codes = (a: Analysis) => validate(a).map((w) => w.code);

describe('validate', () => {
  it('flags parts that do not spell the word', () => {
    const a = base();
    (a.words[0]?.segments[1] as { text: string }).text = 'تَ';
    expect(codes(a)).toContain('segments-mismatch');
  });

  it('flags a node with two heads', () => {
    const a = base();
    a.edges.push({ id: 'e9', dep: 's2', head: 's3', relation: 'subj', status: 'confirmed' });
    expect(codes(a)).toContain('multiple-heads');
  });

  it('flags cycles', () => {
    const a = base();
    a.edges.push({ id: 'e9', dep: 's1', head: 's2', relation: 'obj', status: 'confirmed' });
    expect(codes(a)).toContain('cycle');
  });

  it('flags dangling edges and duplicate ids', () => {
    const a = base();
    a.edges.push({ id: 'e1', dep: 'nope', head: 's1', relation: 'obj', status: 'confirmed' });
    expect(codes(a)).toEqual(expect.arrayContaining(['dangling-edge', 'duplicate-id']));
  });

  it('flags partially overlapping phrases but allows nesting', () => {
    const a = base();
    a.phrases.push({ id: 'p3', tag: 'S', from: 's1', to: 's6' });
    expect(codes(a)).toEqual([]);
    a.phrases.push({ id: 'p4', tag: 'S', from: 's4', to: 's5' });
    expect(codes(a)).toContain('phrase-overlap');
  });

  it('flags reversed phrase spans', () => {
    const a = base();
    a.phrases.push({ id: 'p3', tag: 'PP', from: 's4', to: 's3' });
    expect(codes(a)).toContain('phrase-span');
  });
});

describe('completeness and status', () => {
  it('is in progress when a part is unlabelled or unattached', () => {
    const a = base();
    const seg = a.words[1]?.segments[0] as { role?: string };
    delete seg.role;
    expect(completeness(a).map((w) => w.code)).toContain('unlabelled');
    expect(analysisStatus(a)).toBe('in_progress');
    expect(progress(a)).toEqual({ labelled: 5, total: 6 });

    const b = base();
    b.edges = b.edges.filter((e) => e.id !== 'e4');
    expect(completeness(b).map((w) => w.code)).toContain('unattached');
  });

  it('ignores suggested edges for completeness', () => {
    const a = base();
    const e = a.edges.find((x) => x.id === 'e1');
    if (e) e.status = 'suggested';
    expect(analysisStatus(a)).toBe('in_progress');
  });

  it('is not started for a bare sentence', () => {
    const a: Analysis = {
      schemaVersion: 1,
      sentence: 'x y',
      words: ['x', 'y'].map((t, i) => ({
        id: `w${i}`,
        kind: 'token' as const,
        text: t,
        segments: [{ id: `s${i}`, text: t }],
      })),
      phrases: [],
      edges: [],
      notes: {},
      dismissed: [],
    };
    expect(analysisStatus(a)).toBe('not_started');
  });
});

describe('colour followers', () => {
  it('a follower takes its head case, through chains', () => {
    const a = base();
    const w = {
      id: 'w6',
      kind: 'token' as const,
      text: 'الكَبِيرِ',
      segments: [{ id: 's7', text: 'الكَبِيرِ', type: 'ism' as const, role: 'naat' }],
    };
    const w2 = {
      id: 'w7',
      kind: 'token' as const,
      text: 'نَفْسِهِ',
      segments: [{ id: 's8', text: 'نَفْسِهِ', type: 'ism' as const, role: 'tawkid' }],
    };
    a.words.push(w, w2);
    a.edges.push(
      { id: 'e6', dep: 's7', head: 's6', relation: 'adj', status: 'confirmed' },
      { id: 'e7', dep: 's8', head: 's7', relation: 'emph', status: 'confirmed' },
    );
    const caseOf = caseResolver(a);
    expect([caseOf('s7'), caseOf('s8')]).toEqual(['jarr', 'jarr']);
  });

  it('an unattached follower is none', () => {
    const a = base();
    (a.words[2]?.segments[0] as { role?: string }).role = 'badal';
    a.edges = a.edges.filter((e) => e.dep !== 's4');
    expect(caseResolver(a)('s4')).toBe('none');
  });
});

describe('irab override', () => {
  it('uses a per-part override verbatim', () => {
    const a = base();
    (a.words[2]?.segments[0] as { irab?: string }).irab = 'اسم مجرور وعلامة جره الكسرة المقدرة.';
    expect(generateIrab(a)[3]?.text).toBe('البَيْتِ: اسم مجرور وعلامة جره الكسرة المقدرة.');
  });
});
