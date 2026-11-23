import { describe, expect, it } from 'vitest';
import {
  Analysis,
  addEdge,
  addPhrase,
  analysisStatus,
  blankEntry,
  clearPart,
  dismissSuggestion,
  findSegment,
  generateIrab,
  insertHidden,
  newAnalysis,
  nextUnlabelled,
  removeEdge,
  removePhrase,
  rolesFor,
  setRole,
  setType,
  splitWord,
  suggestions,
  validate,
} from '../src/index.ts';
import sample from './fixtures/sample-1.json';

let n = 0;
const ids = () => `x${n++}`;
const segId = (a: Analysis, text: string) =>
  a.words.flatMap((w) => w.segments).find((s) => s.text === text)?.id as string;

/** Build the golden fixture by hand, the way a learner would in the editor. */
function analyseByHand(): Analysis {
  let a = newAnalysis('ذَهَبْتُ مِنَ البَيْتِ إِلَى المَسْجِدِ', ids);
  a = splitWord(a, a.words[0]?.id as string, ['ذَهَبْ', 'تُ']);
  const [s1, s2, s3, s4, s5, s6] = ['ذَهَبْ', 'تُ', 'مِنَ', 'البَيْتِ', 'إِلَى', 'المَسْجِدِ'].map((t) =>
    segId(a, t),
  ) as string[];
  a = setRole(setType(a, s1 as string, 'fil'), s1 as string, 'fil_madi');
  a = setRole(setType(a, s2 as string, 'ism'), s2 as string, 'fail');
  a = addEdge(a, s2 as string, s1 as string);
  for (const [jarr, majrur] of [
    [s3, s4],
    [s5, s6],
  ] as [string, string][]) {
    a = setRole(setType(a, jarr, 'harf'), jarr, 'harf_jarr');
    a = setType(a, majrur, 'ism');
    const sug = suggestions(a).find((x) => x.edge.dep === majrur);
    expect(sug?.role).toBe('ism_majrur');
    a = addEdge(setRole(a, majrur, 'ism_majrur'), majrur, jarr, sug?.edge.relation);
    a = addPhrase(a, jarr, majrur);
  }
  for (const p of a.phrases) a = addEdge(a, p.id, s1 as string);
  return a;
}

describe('editing the sample sentence by hand', () => {
  const a = analyseByHand();

  it('ends complete and valid', () => {
    expect(validate(a)).toEqual([]);
    expect(analysisStatus(a)).toBe('complete');
  });

  it("infers the POS tags the i'rab needs", () => {
    expect(['ذَهَبْ', 'تُ', 'مِنَ', 'البَيْتِ'].map((t) => findSegment(a, segId(a, t))?.pos)).toEqual([
      'V',
      'PRON',
      'P',
      'N',
    ]);
  });

  it("generates the same i'rab as the golden fixture", () => {
    const golden = generateIrab(Analysis.parse(sample)).map((l) => l.text);
    expect(generateIrab(a).map((l) => l.text)).toEqual(golden);
  });

  it('labels phrases PP and links them with متعلق', () => {
    expect(a.phrases.map((p) => p.tag)).toEqual(['PP', 'PP']);
    expect(a.edges.filter((e) => e.relation === 'link')).toHaveLength(2);
  });
});

describe('edit rules', () => {
  const g = () => Analysis.parse(structuredClone(sample));

  it('a node keeps one head; relinking replaces the old head', () => {
    const a = addEdge(g(), 's2', 's3', 'subj');
    expect(a.edges.filter((e) => e.dep === 's2').map((e) => e.head)).toEqual(['s3']);
  });

  it('refuses self-links and loops', () => {
    const a = g();
    expect(addEdge(a, 's1', 's1')).toBe(a);
    expect(addEdge(a, 's1', 's2')).toBe(a);
  });

  it('a role change updates the outgoing relation', () => {
    const a = setRole(g(), 's2', 'naib_fail');
    expect(a.edges.find((e) => e.dep === 's2')?.relation).toBe('pass');
  });

  it('a type change clears a role that does not allow it', () => {
    expect(findSegment(setType(g(), 's2', 'harf'), 's2')?.role).toBeUndefined();
  });

  it('re-splitting keeps unchanged parts and drops links to removed ones', () => {
    const a = splitWord(g(), 'w1', ['ذَهَبْ', 'تُ']);
    expect(a.words[0]?.segments.map((s) => s.id)).toEqual(['s1', 's2']);
    const merged = splitWord(g(), 'w1', ['ذَهَبْتُ']);
    expect(merged.edges.some((e) => e.dep === 's2' || e.head === 's1')).toBe(false);
    expect(splitWord(g(), 'w1', ['ذَهَبْ', 'ت'])).toEqual(g());
  });

  it('erases links, phrases and parts', () => {
    expect(removeEdge(g(), 'e1').edges).toHaveLength(4);
    expect(removePhrase(g(), 'p1').edges.some((e) => e.dep === 'p1')).toBe(false);
    const c = clearPart(g(), 's4');
    expect(findSegment(c, 's4')).toEqual({ id: 's4', text: 'البَيْتِ' });
    expect(c.edges.some((e) => e.dep === 's4')).toBe(false);
  });

  it('inserts and erases hidden words', () => {
    const a = insertHidden(g(), 'w1', 'هُوَ');
    expect(a.words[1]?.kind).toBe('hidden');
    const id = a.words[1]?.segments[0]?.id as string;
    expect(clearPart(a, id).words).toHaveLength(5);
  });

  it('refuses partly overlapping phrases', () => {
    const a = g();
    expect(addPhrase(a, 's4', 's5')).toBe(a);
  });

  it("writes the i'rab of an unlinked مجرور without naming a head", () => {
    const a = removeEdge(g(), 'e3');
    const line = generateIrab(a).find((l) => l.segmentId === 's6');
    expect(line?.body).toBe('اسم مجرور وعلامة جره الكسرة الظاهرة على آخره.');
  });

  it('only suggests while the preposition has no dependent', () => {
    expect(suggestions(g())).toEqual([]);
    const a = removeEdge(g(), 'e3');
    expect(suggestions(a).map((s) => s.edge.dep)).toEqual(['s6']);
    const key = suggestions(a)[0]?.key as string;
    const dismissed = dismissSuggestion(a, key);
    expect(suggestions(dismissed)).toEqual([]);
    expect(dismissed.dismissed).toEqual([key]);
    expect(dismissSuggestion(dismissed, key)).toBe(dismissed);
  });
});

describe('vocab helpers', () => {
  it('starts an entry with only the word, as written', () => {
    expect(blankEntry('fil', 'ذَهَبْ')).toMatchObject({ past: 'ذَهَبْ', present: '', root: [] });
    expect(blankEntry('ism', 'البَيْتِ').singular).toBe('البَيْتِ');
    expect(blankEntry('harf', 'مِنَ')).toEqual({ particle: 'مِنَ', meaning: '' });
  });
});

describe('labelling flow helpers', () => {
  const blank = () => {
    const a = newAnalysis('ذَهَبْتُ مِنَ البَيْتِ', () => Math.random().toString(36).slice(2));
    const w = a.words[0]?.id as string;
    return splitWord(a, w, ['ذَهَبْ', 'تُ']);
  };
  const ids = (a: Analysis) => a.words.flatMap((w) => w.segments.map((s) => s.id));

  it('nextUnlabelled goes in reading order, skips labelled parts and wraps', () => {
    let a = blank();
    const [p0, p1, p2, p3] = ids(a) as [string, string, string, string];
    expect(nextUnlabelled(a, p0)).toBe(p1);
    a = setRole(a, p1, 'fail');
    expect(nextUnlabelled(a, p0)).toBe(p2);
    expect(nextUnlabelled(a, p3)).toBe(p0);
  });

  it('nextUnlabelled includes hidden words and returns null when all are labelled', () => {
    let a = blank();
    a = insertHidden(a, a.words[0]?.id as string, 'هُوَ');
    const all = ids(a);
    expect(nextUnlabelled(a, all[1] as string)).toBe(all[2]);
    for (const id of all) a = setRole(a, id, 'harf_jarr');
    expect(nextUnlabelled(a, all[0] as string)).toBeNull();
  });

  it('rolesFor gives the verb roles in order, four ism groups, and searches the rest', () => {
    expect(rolesFor('fil').map((g) => g.roles.map((r) => [r.id, r.case]))).toEqual([
      [
        ['fil_madi', 'none'],
        ['fil_mudari_marfu', 'raf'],
        ['fil_mudari_mansub', 'nasb'],
        ['fil_mudari_majzum', 'jazm'],
        ['fil_amr', 'none'],
      ],
    ]);
    expect(rolesFor('ism').map((g) => g.id)).toEqual(['raf', 'nasb', 'jarr', 'follow']);
    expect(rolesFor('harf')[0]?.roles).toHaveLength(5);
    const found = rolesFor('ism', 'كان');
    expect(found.flatMap((g) => g.roles.map((r) => r.id)).sort()).toEqual([
      'ism_kana',
      'khabar_kana',
    ]);
    expect(found.find((g) => g.id === 'nasb')?.roles.map((r) => r.id)).toEqual(['khabar_kana']);
  });

  it('setType clears the role when the type changes and keeps it otherwise', () => {
    const start = blank();
    const id = ids(start)[0] as string;
    const a = setRole(start, id, 'fil_madi');
    expect(findSegment(setType(a, id, 'fil'), id)?.role).toBe('fil_madi');
    expect(findSegment(setType(a, id, 'ism'), id)?.role).toBeUndefined();
  });
});
