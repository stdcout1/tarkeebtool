import { describe, expect, it } from 'vitest';
import { narrativeText } from '../src/project/narrative.ts';
import { exampleNames, fixture, loadExample } from './examples.ts';

/**
 * The narrative must match docs/tarkib-spec/tools/narrate.py (fixtures/narrative/*.txt were
 * produced by it) for every example, in the default view and under each named reading.
 */
describe('tarkīb narrative matches tools/narrate.py', () => {
  for (const name of exampleNames) {
    const doc = loadExample(name);
    it(`${name}, default view`, () => {
      expect(`${narrativeText(doc)}\n`).toBe(fixture(`narrative/${name}.txt`));
    });
    Object.values(doc.readings ?? {}).forEach((rd, i) => {
      it(`${name}, reading “${rd.label}”`, () => {
        let golden = fixture(`narrative/${name}.r${i}.txt`);
        // Departure (docs/decisions.md): narrate.py ignores a role-only alternative's role;
        // the spec (§9, §10.1) says the selected alternative overrides the incoming edge's role.
        if (name === 'ex03' && i === 1) {
          golden = golden
            .replace(
              'and جملة اعتراضية join up to become the جملة اعتراضية',
              'and جملة اعتراضية join up to become the جملة استئنافية',
            )
            .replace(
              'The جملة القسم along with its جملة اعتراضية and',
              'The جملة القسم along with its جملة استئنافية and',
            );
        }
        expect(`${narrativeText(doc, { readingId: rd.id })}\n`).toBe(golden);
      });
    });
  }
});
