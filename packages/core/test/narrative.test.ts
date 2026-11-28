import { describe, expect, it } from 'vitest';
import { narrative, narrativeText } from '../src/project/narrative.ts';
import { exampleNames, loadExample } from './examples.ts';

/**
 * Golden narratives for every example, in the default view and under each named reading
 * (fixtures/narrative/*.txt). The projection is the reference (docs/decisions.md); after an
 * intended wording change, regenerate with `npm run test -w @tarkeeb/core -- -u` and review the
 * diff line by line. Wording is checked against the books in corpus.test.ts, not here.
 */
describe('tarkīb narrative, golden text', () => {
  for (const name of exampleNames) {
    const doc = loadExample(name);
    it(`${name}, default view`, async () => {
      await expect(`${narrativeText(doc)}\n`).toMatchFileSnapshot(
        `./fixtures/narrative/${name}.txt`,
      );
    });
    Object.values(doc.readings ?? {}).forEach((rd, i) => {
      it(`${name}, reading “${rd.label}”`, async () => {
        await expect(`${narrativeText(doc, { readingId: rd.id })}\n`).toMatchFileSnapshot(
          `./fixtures/narrative/${name}.r${i}.txt`,
        );
      });
    });
  }
});

describe('tarkīb narrative, rules', () => {
  const lines = (name: string, spec = {}) => narrative(loadExample(name), spec).map((l) => l.text);

  it('a hidden pronoun is inside the verb only where there is a verb', () => {
    // ex07: the pronoun heads ذو الحال + حال; its verb is one group out.
    expect(lines('ex07')).toContain(
      'The pronoun inside the verb, which is “أَنَا”, is the ذو الحال.',
    );
    // ex05, «متعلق بمحذوف تقديره كائن»: the pronoun is inside a participle.
    const doc = loadExample('ex05');
    const choice = Object.values(doc.nodes).find((n) => n.kind === 'choice');
    if (choice?.kind !== 'choice') throw new Error('ex05 has no choice');
    const kain = choice.alternatives.find((a) => a.label?.includes('كائن'));
    const text = narrative(doc, { select: { [choice.id]: kain?.id as string } }).map((l) => l.text);
    expect(text.some((l) => l.startsWith('The pronoun inside “كائن”'))).toBe(true);
    expect(text.join('\n')).not.toContain('inside the verb');
  });

  it('the role is said even when the class name begins with it; a verb is named by its class', () => {
    expect(lines('ex03')).toContain('عَظِيمٌ = صفة (صفة مشبهة).');
    expect(lines('ex01')).toContain('قَرَأَ = فعل ماض.');
  });

  it('qualifiers follow the role without brackets of their own', () => {
    const doc = loadExample('ex02');
    const kufan = Object.values(doc.readings ?? {})[1];
    expect(lines('ex02', { readingId: kufan?.id })).toContain('زَيْدٌ = فاعل مقدم (علم).');
  });

  it('a sentence is خبرية or إنشائية, or has its own name', () => {
    expect(lines('ex04').at(-1)).toMatch(/become a جملة فعلية إنشائية\.$/);
    expect(lines('ex03').at(-1)).toMatch(/become a جملة القسم\.$/);
  });

  it('never prints a menu label', () => {
    for (const name of exampleNames) {
      const doc = loadExample(name);
      const all = [{}, ...Object.values(doc.readings ?? {}).map((r) => ({ readingId: r.id }))];
      for (const spec of all)
        for (const l of narrative(doc, spec)) {
          const own = l.text.replace(/«[^»]*»/g, '').replace(/ \(implied\)/, '');
          expect(own, `${name}: ${l.text}`).not.toMatch(/ \/ /);
          expect(own.match(/\(/g)?.length ?? 0, `${name}: ${l.text}`).toBeLessThanOrEqual(1);
        }
    }
    expect(lines('ex03')).toContain('لَ = حرف توكيد.');
  });

  it('prints no blank while the analysis is half made', () => {
    const blank = /= \.| {2}| \.$|its and|the \(|a \.$/;
    const doc = loadExample('ex01');
    for (const n of Object.values(doc.nodes)) {
      if (n.kind !== 'composition') continue;
      for (const edge of n.children) {
        const d = structuredClone(doc);
        const twin = d.nodes[n.id];
        if (twin?.kind !== 'composition') continue;
        for (const e of twin.children) if (e.id === edge.id) e.role = null;
        for (const l of narrative(d)) expect(l.text, l.text).not.toMatch(blank);
        const noClass = structuredClone(d);
        for (const m of Object.values(noClass.nodes)) if (m.kind === 'leaf') delete m.wordClass;
        for (const l of narrative(noClass)) expect(l.text, l.text).not.toMatch(blank);
      }
    }
  });
});
