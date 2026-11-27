import { describe, expect, it } from 'vitest';
import { rankTerms, registry, searchKey, searchTerms } from '../src/registry/index.ts';

// The shared search algorithm (labelling flow v2 contract): §12.4 folding plus transliteration
// folding and ranked tiers.
const roles = (q: string) => searchTerms(registry.roles, q).map((r) => r.id);
const cxs = (q: string) => searchTerms(registry.constructions, q).map((c) => c.id);

describe('registry search', () => {
  it.each(["fa'il", "faa'il", 'fail', 'فاعل', 'فَاعِل', 'subject', 'faʿil', 'FAIL'])(
    '%s puts فاعل first',
    (q) => {
      expect(roles(q)[0]).toBe('role/fail');
    },
  );

  it.each(['mafool', "maf'ul", 'maful', 'مفعول'])('%s finds مفعول به in the first results', (q) => {
    expect(roles(q).slice(0, 5)).toContain('role/maful_bih');
  });

  it.each(['jarr', 'jar'])('%s finds حرف جر and جار ومجرور', (q) => {
    expect(roles(q)).toContain('role/harf_jarr');
    expect(cxs(q)).toContain('cx/jar_majrur');
  });

  it('mudaf ilayh finds مضاف إليه first', () => {
    expect(roles('mudaf ilayh')[0]).toBe('role/mudaf_ilayh');
    expect(roles('mudaf_ilayh')[0]).toBe('role/mudaf_ilayh');
    expect(roles('مضاف اليه')[0]).toBe('role/mudaf_ilayh');
  });

  it('ranks exact > prefix > word-prefix > substring', () => {
    const tiers = (q: string) =>
      Object.fromEntries(rankTerms(registry.roles, q).map((h) => [h.term.id, h.tier]));
    const fail = tiers('fail');
    expect(fail['role/fail']).toBe('exact');
    expect(fail['role/naib_fail']).toBe('word');
    expect(tiers('maf')['role/maful_bih']).toBe('prefix');
    expect(tiers('ilayh')['role/mudaf_ilayh']).toBe('word');
    expect(tiers('ayh')['role/mudaf_ilayh']).toBe('substring');
  });

  it('keeps the caller order within a tier, and returns everything for an empty query', () => {
    const reversed = [...registry.roles].reverse();
    expect(searchTerms(reversed, '')).toEqual(reversed);
    expect(searchTerms(reversed, '   ')).toEqual(reversed);
    // Two exact matches of the same length keep the order they were given in.
    const a = { id: 'x/a', ar: 'سين', en: 'same' };
    const b = { id: 'x/b', ar: 'شين', en: 'same' };
    expect(searchTerms([b, a], 'same')).toEqual([b, a]);
    expect(searchTerms([a, b], 'same')).toEqual([a, b]);
  });

  it('English glosses match within words, never across a space', () => {
    // "subject of a verb" must not match "fa" (o-f a).
    const fa = rankTerms(registry.roles, 'fa').map((h) => h.term.id);
    expect(fa[0]).toBe('role/fail');
    expect(fa).not.toContain('role/mubtada');
    expect(roles('preposition')).toContain('role/harf_jarr');
    expect(roles('reposit')).toContain('role/harf_jarr');
  });

  it('finds nothing for nonsense, and keeps the §12.4 Arabic folding', () => {
    expect(roles('zzqx')).toEqual([]);
    expect(searchKey('إِلَى')).toBe('الي');
    expect(searchKey('جملة')).toBe('جمله');
  });
});
