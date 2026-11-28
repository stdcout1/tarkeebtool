import { describe, expect, it } from 'vitest';
import { narrativeText } from '../src/project/narrative.ts';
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
