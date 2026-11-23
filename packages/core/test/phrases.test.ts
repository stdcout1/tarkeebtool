import { describe, expect, it } from 'vitest';
import {
  type Analysis,
  addEdge,
  addPhrase,
  caseResolver,
  generateIrab,
  guessPhraseTag,
  layout,
  type Measure,
  newAnalysis,
  phraseBetween,
  setPhraseRole,
  setPhraseTag,
  setRole,
  setType,
  validate,
} from '../src/index.ts';

let n = 0;
const ids = () => `y${n++}`;
const measure: Measure = {
  sentence: () => 60,
  typeChip: () => 20,
  roleChip: () => 40,
  label: () => 40,
};

/** كِتَابُ الطَّالِبِ جَدِيدٌ: an مركب إضافي as the مبتدأ, with the خبر linking to the phrase. */
function possessive(): { a: Analysis; k: string; t: string; j: string } {
  let a = newAnalysis('كِتَابُ الطَّالِبِ جَدِيدٌ', ids);
  const [k, t, j] = a.words.map((w) => w.segments[0]?.id as string) as [string, string, string];
  for (const [id, role] of [
    [k, 'mubtada'],
    [t, 'mudaf_ilayh'],
    [j, 'khabar'],
  ] as const) {
    a = setRole(setType(a, id, 'ism'), id, role);
  }
  a = addEdge(a, t, k);
  return { a, k, t, j };
}

describe('phrase kinds', () => {
  it('guesses the kind from the roles already given', () => {
    const { a, k, t, j } = possessive();
    expect(guessPhraseTag(a, k, t)).toBe('POSS');
    expect(guessPhraseTag(a, t, k)).toBe('POSS');
    expect(guessPhraseTag(a, t, j)).toBeUndefined();
    const desc = setRole(a, j, 'naat');
    expect(guessPhraseTag(desc, t, j)).toBe('DESC');
    const adv = setRole(a, k, 'zarf');
    expect(guessPhraseTag(adv, k, t)).toBe('ADV');
  });

  it('leaves an unguessable phrase unclassified, then classifies it', () => {
    const { a, t, j } = possessive();
    const b = addPhrase(a, t, j);
    const p = phraseBetween(b, j, t);
    expect(p?.tag).toBeUndefined();
    expect(validate(b)).toEqual([]);
    const c = setPhraseTag(b, p?.id as string, 'DESC');
    expect(c.phrases[0]?.tag).toBe('DESC');
    expect(layout(c, measure).phrases[0]?.label.text).toBe('مركب وصفي');
    expect(layout(b, measure).phrases[0]?.label.text).toBe('مركب؟');
  });
});

describe('a phrase with a role, linked both ways', () => {
  const build = (linkKhabar = true) => {
    const { a, k, t, j } = possessive();
    let b = addPhrase(a, k, t);
    const p = b.phrases[0]?.id as string;
    b = setPhraseRole(b, p, 'mubtada');
    if (linkKhabar) b = addEdge(b, j, p); // خبر → the phrase
    return { b, p, k, t, j };
  };

  it("takes its role's case and shows the role on its bracket", () => {
    const { b, p } = build();
    expect(caseResolver(b)(p)).toBe('raf');
    const ph = layout(b, measure).phrases[0];
    expect(ph?.label.text).toBe('مركب إضافي · مبتدأ');
    expect(ph?.case).toBe('raf');
  });

  it('draws a word → phrase link into the phrase dot, under the bracket', () => {
    const { b, p, j } = build();
    const L = layout(b, measure);
    const link = L.links.find((l) => l.dep === j && l.head === p);
    const ph = L.phrases[0];
    expect(link).toBeDefined();
    expect(link?.port.x).toBe(ph?.centre);
    expect(link?.port.y).toBe((ph?.dot.y ?? 0) + (ph?.dot.size ?? 0));
    expect(link?.bottom).toBeGreaterThan(link?.port.y ?? 0);
    expect(link?.label.text).toBe('خبر');
  });

  it("a phrase → word link takes the phrase role's relation", () => {
    const { b, p, j } = build(false);
    const c = addEdge(setPhraseRole(b, p, 'fail'), p, j);
    expect(c.edges.find((e) => e.dep === p)?.relation).toBe('subj');
  });

  it('a شبه جملة kind drops the role and links as متعلق', () => {
    const { b, p, j } = build(false);
    const c = setPhraseTag(addEdge(b, p, j), p, 'PP');
    expect(c.phrases[0]?.role).toBeUndefined();
    expect(c.edges.find((e) => e.dep === p)?.relation).toBe('link');
    expect(setPhraseRole(c, p, 'mubtada')).toBe(c);
  });

  it('counts the linked phrase as attached, so the sentence has one root', () => {
    const { b } = build();
    expect(validate(b)).toEqual([]);
  });
});

describe("adverbial phrases in the i'rab", () => {
  it('writes a متعلق line for a شبه جملة ظرفية', () => {
    let a = newAnalysis('جَلَسَ فَوْقَ الشَّجَرَةِ', ids);
    const [v, f, s] = a.words.map((w) => w.segments[0]?.id as string) as [string, string, string];
    a = setRole(setType(a, v, 'fil'), v, 'fil_madi');
    a = setRole(setType(a, f, 'ism'), f, 'zarf');
    a = setRole(setType(a, s, 'ism'), s, 'mudaf_ilayh');
    a = addEdge(a, s, f);
    a = addPhrase(a, f, s);
    expect(a.phrases[0]?.tag).toBe('ADV');
    a = addEdge(a, a.phrases[0]?.id as string, v);
    expect(generateIrab(a).at(-1)?.text).toBe('وشبه الجملة الظرفية متعلقة بالفعل «جَلَسَ».');
  });
});
