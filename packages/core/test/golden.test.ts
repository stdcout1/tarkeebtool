import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  Analysis,
  analysisStatus,
  caseResolver,
  edgeCase,
  generateIrab,
  relationLabel,
  roots,
  validate,
} from '../src/index.ts';
import sample from './fixtures/sample-1.json';

const fixture = (name: string) => new URL(`./fixtures/${name}`, import.meta.url);

describe('golden fixture sample-1', () => {
  const a = Analysis.parse(sample);

  it('validates with no warnings', () => {
    expect(validate(a)).toEqual([]);
  });

  it('is complete with root s1', () => {
    expect(analysisStatus(a)).toBe('complete');
    expect(roots(a)).toEqual(['s1']);
  });

  it('resolves node cases', () => {
    const caseOf = caseResolver(a);
    expect(
      Object.fromEntries(
        ['s1', 's2', 's3', 's4', 's5', 's6', 'p1', 'p2'].map((id) => [id, caseOf(id)]),
      ),
    ).toEqual({
      s1: 'none',
      s2: 'raf',
      s3: 'none',
      s4: 'jarr',
      s5: 'none',
      s6: 'jarr',
      p1: 'none',
      p2: 'none',
    });
  });

  it('colours links by their dependent', () => {
    const ec = edgeCase(a);
    expect(a.edges.map((e) => ec(e.id))).toEqual(['raf', 'jarr', 'jarr', 'none', 'none']);
  });

  it('labels links in Arabic', () => {
    expect(a.edges.map((e) => relationLabel(e.relation))).toEqual([
      'فاعل',
      'مجرور',
      'مجرور',
      'متعلق',
      'متعلق',
    ]);
  });

  it("generates the expected i'rab lines exactly", () => {
    const expected = readFileSync(fixture('sample-1.irab.txt'), 'utf8').trimEnd().split('\n');
    expect(generateIrab(a).map((l) => l.text)).toEqual(expected);
  });

  it("tags i'rab lines with segment and case for the coloured dots", () => {
    expect(generateIrab(a).map((l) => [l.segmentId, l.case])).toEqual([
      ['s1', 'none'],
      ['s2', 'raf'],
      ['s3', 'none'],
      ['s4', 'jarr'],
      ['s5', 'none'],
      ['s6', 'jarr'],
      [null, 'none'],
    ]);
  });
});
