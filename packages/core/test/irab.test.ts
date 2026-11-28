import { describe, expect, it } from 'vitest';
import { irab } from '../src/project/irab.ts';
import { exampleNames, loadExample } from './examples.ts';

const text = (name: string, readingId?: string) =>
  irab(loadExample(name), readingId ? { readingId } : {}).map((l) => l.text);

describe("word-by-word i'rab (spec §10.5)", () => {
  it('ex01: the idafa role percolates to its head word', () => {
    expect(text('ex01')).toEqual([
      'قَرَأَ: فعل ماض، مبني على الفتح.',
      'الطَّالِبُ: اسم، فاعل مرفوع، وعلامة رفعه الضمة الظاهرة.',
      'كِتَابَ: اسم، مفعول به منصوب، وعلامة نصبه الفتحة الظاهرة، وهو مضاف.',
      'النَّحْوِ: اسم، مضاف إليه مجرور، وعلامة جره الكسرة الظاهرة.',
      'والجملة «قَرَأَ الطَّالِبُ كِتَابَ النَّحْوِ» جملة ابتدائية، لا محل لها من الإعراب.',
    ]);
  });

  it('ex02: each reading projects its own tree; the رابط is said on the pronoun', () => {
    const doc = loadExample('ex02');
    const [basran, kufan] = Object.values(doc.readings ?? {});
    expect(text('ex02', basran?.id)).toContain(
      '(هو): ضمير مستتر جوازا تقديره هو، في محل رفع فاعل، والرابط «زَيْدٌ».',
    );
    expect(text('ex02', basran?.id)).toContain('والجملة «قَامَ (هو)» في محل رفع خبر.');
    expect(text('ex02', kufan?.id)).toContain('زَيْدٌ: علم، فاعل مقدم مرفوع، وعلامة رفعه الضمة.');
  });

  it('ex04: a drawn تعلق names the head of the شبه جملة', () => {
    expect(text('ex04')).toContain('وشبه الجملة «مِنَ الْبَيْتِ» متعلق بـ«يَرْفَعُ».');
  });

  it('gives every leaf and implicit node one line, in every example', () => {
    for (const name of exampleNames) {
      const doc = loadExample(name);
      const lines = irab(doc);
      const words = lines.filter((l) => l.kind === 'word').map((l) => l.nodeId);
      expect(new Set(words).size, name).toBe(words.length);
      for (const l of lines) expect(l.text.endsWith('.'), `${name}: ${l.text}`).toBe(true);
    }
  });
});

/**
 * Golden iʿrāb for every example, in the default view and under each named reading
 * (fixtures/irab/*.txt). Regenerate after an intended wording change with
 * `npm run test -w @tarkeeb/core -- -u` and review the diff line by line.
 */
describe("word-by-word i'rab, golden text", () => {
  for (const name of exampleNames) {
    const doc = loadExample(name);
    it(`${name}, default view`, async () => {
      await expect(`${text(name).join('\n')}\n`).toMatchFileSnapshot(`./fixtures/irab/${name}.txt`);
    });
    Object.values(doc.readings ?? {}).forEach((rd, i) => {
      it(`${name}, reading “${rd.label}”`, async () => {
        await expect(`${text(name, rd.id).join('\n')}\n`).toMatchFileSnapshot(
          `./fixtures/irab/${name}.r${i}.txt`,
        );
      });
    });
  }
});
