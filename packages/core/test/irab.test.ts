import { describe, expect, it } from 'vitest';
import { readingOrder, terminals } from '../src/model/derive.ts';
import { makeView } from '../src/model/view.ts';
import { irab } from '../src/project/irab.ts';
import { exampleNames, loadExample } from './examples.ts';

const text = (name: string, readingId?: string) =>
  irab(loadExample(name), readingId ? { readingId } : {}).map((l) => l.text);

describe("word-by-word i'rab (spec §10.5)", () => {
  it('ex01: the idafa role percolates to its head word; «جملة» is said once', () => {
    expect(text('ex01')).toEqual([
      'قَرَأَ: فعل ماض، مبني على الفتح.',
      'الطَّالِبُ: اسم، فاعل مرفوع، وعلامة رفعه الضمة الظاهرة.',
      'كِتَابَ: اسم، مفعول به منصوب، وعلامة نصبه الفتحة الظاهرة، وهو مضاف.',
      'النَّحْوِ: اسم، مضاف إليه مجرور، وعلامة جره الكسرة الظاهرة.',
      'والجملة «قَرَأَ الطَّالِبُ كِتَابَ النَّحْوِ» ابتدائية، لا محل لها من الإعراب.',
    ]);
  });

  it('ex02: each reading projects its own tree; the pronoun is the رابط and refers back', () => {
    const doc = loadExample('ex02');
    const [basran, kufan] = Object.values(doc.readings ?? {});
    expect(text('ex02', basran?.id)).toContain(
      '(هو): ضمير مستتر جوازا تقديره هو، في محل رفع فاعل، وهو الرابط، يعود على «زَيْدٌ».',
    );
    expect(text('ex02', basran?.id)).toContain('والجملة «قَامَ (هو)» في محل رفع خبر.');
    expect(text('ex02', kufan?.id)).toContain('زَيْدٌ: علم، فاعل مقدم مرفوع، وعلامة رفعه الضمة.');
  });

  it('ex04: a drawn تعلق names the head of the شبه جملة, in the registry spelling', () => {
    expect(text('ex04')).toContain('وشبه الجملة «مِنَ الْبَيْتِ» متعلِّق بـ«يَرْفَعُ».');
  });

  it('ex08: a clause that heads its group has the position of the role it carries', () => {
    const line = text('ex08').find((l) => l.includes('«(أَدْعُو) (أَنَا) يَا بُنَيَّ»'));
    expect(line).toContain('في محل نصب');
    expect(line).not.toContain('لا محل لها');
  });

  it("a group's line follows its last word and comes before the next word", () => {
    const lines = text('ex08');
    const at = (part: string) => lines.findIndex((l) => l.includes(part));
    expect(at('وشبه الجملة «لِابْنِهِ»')).toBeLessThan(at('(أَدْعُو):'));
    expect(at('والجملة «قَالَ لُقْمَانُ لِابْنِهِ»')).toBeLessThan(at('(أَدْعُو):'));
    for (const name of exampleNames) {
      const doc = loadExample(name);
      const view = makeView(doc);
      const order = new Map(readingOrder(view).map((n, i) => [n.id, i]));
      let seen = -1;
      for (const l of irab(doc, view)) {
        if (l.kind === 'word') {
          seen = order.get(l.nodeId) as number;
          continue;
        }
        const last = Math.max(
          ...terminals(view, view.resolve(l.nodeId)).map((t) => order.get(t.id) as number),
        );
        expect(seen, `${name}: ${l.text}`).toBe(last);
      }
    }
  });

  it('never prints a menu label: no explanation in brackets, no second name', () => {
    for (const name of exampleNames) {
      const doc = loadExample(name);
      const all = [{}, ...Object.values(doc.readings ?? {}).map((r) => ({ readingId: r.id }))];
      for (const spec of all)
        for (const l of irab(doc, spec)) {
          expect(l.body, `${name}: ${l.text}`).not.toMatch(/ \/ /);
          expect(l.body.replace(/«[^»]*»/g, ''), `${name}: ${l.text}`).not.toContain('(');
        }
    }
    expect(text('ex03')).toContain('والجملة «تَعْلَمُونَ» جملة الشرط.');
    expect(text('ex03').some((l) => l.includes('جملة القسم، لا محل لها من الإعراب'))).toBe(true);
  });

  it('the evidence for an elided word is said on the elided word, whichever way it is drawn', () => {
    expect(text('ex03')).toContain('(∅): محذوف، جواب الشرط، دلّ عليه «عَظِيمٌ».');
    const ex07 = loadExample('ex07');
    const now = irab(ex07).map((l) => l.text);
    expect(now).toContain('(أَحْمَدُ): مقدر تقديره أَحْمَدُ، فعل، دلّ عليه «حَامِدًا».');
    expect(now).toContain('حَامِدًا: اسم فاعل، حال منصوب.');
    // Analyses saved before the direction was settled drew it from the evidence.
    const old = structuredClone(ex07);
    for (const r of Object.values(old.relations ?? {}))
      if (r.type === 'rel/dalil') [r.from, r.to] = [r.to, r.from];
    expect(irab(old).map((l) => l.text)).toEqual(now);
  });

  it('«الظاهرة» agrees with the sign: السكون is «الظاهر», a letter takes neither', () => {
    const sign = (id: string) => {
      const doc = loadExample('ex01');
      const leaf = Object.values(doc.nodes).find(
        (n) => n.kind === 'leaf' && n.attrs?.['attr/irab_sign'],
      );
      if (leaf?.kind !== 'leaf' || !leaf.attrs) throw new Error('no leaf with a sign');
      leaf.attrs['attr/irab_sign'] = id;
      leaf.attrs['attr/inflection_kind'] = 'zahir';
      return irab(doc).find((l) => l.nodeId === leaf.id)?.text ?? '';
    };
    expect(sign('damma')).toContain('الضمة الظاهرة');
    expect(sign('sukun')).toMatch(/السكون الظاهر[،.]/);
    expect(sign('waw')).toMatch(/الواو[،.]/);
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
