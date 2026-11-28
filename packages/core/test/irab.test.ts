import { describe, expect, it } from 'vitest';
import { makeView } from '../src/model/view.ts';
import { analysisFacts } from '../src/project/facts.ts';
import { irab } from '../src/project/irab.ts';
import { exampleNames, loadExample } from './examples.ts';

const text = (name: string, readingId?: string) =>
  irab(loadExample(name), readingId ? { readingId } : {}).map((l) => l.text);

const withAlternative = (name: string, label: string) => {
  const doc = loadExample(name);
  const choice = Object.values(doc.nodes).find((n) => n.kind === 'choice');
  if (choice?.kind !== 'choice') throw new Error(`${name} has no choice`);
  const alt = choice.alternatives.find((a) => a.label?.includes(label));
  return irab(doc, { select: { [choice.id]: alt?.id as string } }).map((l) => l.text);
};

/** ex01 with one leaf's attributes changed. */
const ex01With = (word: number, attrs: Record<string, string | undefined>) => {
  const doc = loadExample('ex01');
  const leaves = Object.values(doc.nodes).filter((n) => n.kind === 'leaf');
  const leaf = leaves[word];
  if (leaf?.kind !== 'leaf') throw new Error('no leaf');
  const next: Record<string, string | string[]> = { ...leaf.attrs };
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined) delete next[k];
    else next[k] = v;
  }
  leaf.attrs = next;
  return irab(doc).find((l) => l.nodeId === leaf.id)?.text ?? '';
};

describe("word-by-word i'rab (spec §10.5)", () => {
  it('ex01: role, state and sign as the books write them; the head word carries its group’s role', () => {
    expect(text('ex01')).toEqual([
      'قَرَأَ: فعل ماض مبني على الفتح.',
      'الطَّالِبُ: فاعل مرفوع وعلامة الرفع الضمة الظاهرة.',
      'كِتَابَ: مفعول به منصوب وعلامة النصب الفتحة الظاهرة، وهو مضاف.',
      'النَّحْوِ: مضاف إليه مجرور وعلامة الجر الكسرة الظاهرة.',
      'وجملة «قَرَأَ الطَّالِبُ كِتَابَ النَّحْوِ» لا محل لها ابتدائية، وهي فعلية.',
    ]);
  });

  it('ex02: a hidden pronoun is said on its verb; sentences come after the words, outer first', () => {
    const doc = loadExample('ex02');
    const [basran, kufan] = Object.values(doc.readings ?? {});
    expect(text('ex02', basran?.id)).toEqual([
      'زَيْدٌ: مبتدأ مرفوع وعلامة الرفع الضمة.',
      'قَامَ: فعل ماض مبني على الفتح، والفاعل ضمير مستتر جوازا تقديره «هو»، وهو الرابط، يعود على «زَيْدٌ».',
      'وجملة «زَيْدٌ قَامَ (هو)» لا محل لها ابتدائية، وهي اسمية كبرى.',
      'وجملة «قَامَ (هو)» في محل رفع خبر المبتدأ «زَيْدٌ»، وهي فعلية صغرى.',
      'وهذا الإعراب على «مبتدأ وخبره جملة فعلية»، ويجوز: «فاعل مقدم».',
    ]);
    expect(text('ex02', kufan?.id)[0]).toBe('زَيْدٌ: فاعل مقدم مرفوع وعلامة الرفع الضمة.');
  });

  it('says a state and a sign only when they are recorded', () => {
    // ex04's words have roles but no recorded state.
    expect(text('ex04')).toContain('إِبْرَاهِيمُ: فاعل.');
    expect(text('ex04')).toContain('الْقَوَاعِدَ: مفعول به.');
    expect(ex01With(1, { 'attr/irab_sign': undefined })).toBe('الطَّالِبُ: فاعل مرفوع.');
  });

  it('a word of an always-built class is «في محل …» without being marked', () => {
    expect(text('ex08')).toContain('هِ: ضمير متصل، في محل جر مضاف إليه.');
    expect(text('ex08')).toContain('هَا: ضمير متصل، في محل جر بحرف الجر.');
    expect(text('ex03')).toContain('ونَ: ضمير متصل، في محل رفع فاعل.');
    // A recorded bināʾ leads: al-Jadwal 1:5 «مبني على الفتح في محل نصب مفعول به».
    expect(text('ex04')).toContain('إِذْ: ظرف زمان، مبني على السكون في محل نصب مفعول به، وهو مضاف.');
  });

  it('an estimated sign gives its reason; a substitute sign gives its cause', () => {
    expect(
      ex01With(1, { 'attr/inflection_kind': 'muqaddar', 'attr/taqdir_reason': 'taadhdhur' }),
    ).toBe('الطَّالِبُ: فاعل مرفوع وعلامة الرفع الضمة المقدرة منع من ظهورها التعذر.');
    expect(ex01With(1, { 'attr/irab_sign': 'waw', 'attr/niyaba': 'jam_mudhakkar_salim' })).toBe(
      'الطَّالِبُ: فاعل مرفوع وعلامة الرفع الواو لأنه جمع مذكر سالم.',
    );
    expect(ex01With(3, { 'attr/irab_sign': 'fatha', 'attr/niyaba': 'mamnu_min_sarf' })).toBe(
      'النَّحْوِ: مضاف إليه مجرور وعلامة الجر الفتحة الظاهرة لأنه ممنوع من الصرف.',
    );
  });

  it('«الظاهرة» agrees with the sign: السكون is «الظاهر», a letter takes neither', () => {
    expect(ex01With(1, { 'attr/irab_sign': 'damma' })).toContain('الضمة الظاهرة.');
    expect(ex01With(1, { 'attr/irab_sign': 'sukun' })).toContain('السكون الظاهر.');
    expect(ex01With(1, { 'attr/irab_sign': 'waw' })).toContain('الواو.');
  });

  it('a verb says its bināʾ or state; a passive says so; a particle says its bināʾ and that it has no place', () => {
    expect(ex01With(0, { 'attr/voice': 'majhul' })).toBe(
      'قَرَأَ: فعل ماض مبني للمجهول مبني على الفتح.',
    );
    expect(text('ex04')).toContain('يَرْفَعُ: فعل مضارع.');
    const doc = loadExample('ex04');
    const min = Object.values(doc.nodes).find(
      (n) => n.kind === 'leaf' && n.wordClass === 'class/harf_jarr',
    );
    if (min?.kind !== 'leaf') throw new Error('no preposition');
    expect(irab(doc).find((l) => l.nodeId === min.id)?.text).toBe('مِنَ: حرف جر.');
    min.attrs = { ...min.attrs, 'attr/bina_marker': 'sukun' };
    expect(irab(doc).find((l) => l.nodeId === min.id)?.text).toBe(
      'مِنَ: حرف جر مبني على السكون لا محل له من الإعراب.',
    );
  });

  it('a recorded reason follows the bināʾ', () => {
    expect(
      ex01With(0, { 'attr/bina_marker': 'sukun', 'attr/bina_reason': 'damir_raf_mutaharrik' }),
    ).toBe('قَرَأَ: فعل ماض مبني على السكون لاتصاله بضمير رفع متحرك.');
    // Open list: the learner's own reason is said as written; without a bināʾ it is not said.
    expect(ex01With(0, { 'attr/bina_reason': 'لسبب آخر' })).toBe(
      'قَرَأَ: فعل ماض مبني على الفتح لسبب آخر.',
    );
    expect(
      ex01With(0, { 'attr/bina_marker': undefined, 'attr/bina_reason': 'damir_raf_mutaharrik' }),
    ).toBe('قَرَأَ: فعل ماض.');
  });

  it('a listed particle has the books’ formula, only under the class or role the learner gave', () => {
    const ex08 = text('ex08');
    expect(ex08).toContain('لَمْ: حرف نفي وقلب وجزم.');
    expect(ex08).toContain('إِنْ: حرف شرط جازم.');
    // إنّ has the same letters as إنْ but is a حرف ناسخ here: it keeps its role's label.
    expect(ex08).toContain('إِنَّ: حرف ناسخ.');
    // An unlisted particle is named by its role.
    expect(text('ex03')).toContain('لَوْ: أداة شرط.');
  });

  it('a مجرور names its حرف جر: in citation form, or by the letter’s name', () => {
    expect(text('ex04')).toContain('الْبَيْتِ: اسم مجرور بـ«مِنْ».');
    expect(text('ex06')).toContain('اسْمِ: اسم مجرور بالباء، وهو مضاف.');
    // A built word after a preposition keeps «في محل جر بحرف الجر».
    expect(text('ex08')).toContain('هَا: ضمير متصل، في محل جر بحرف الجر.');
  });

  it('a مضارع’s recorded jazm names the جازم beside it; a drawn governor is said with the state', () => {
    const doc = loadExample('ex08');
    const view = makeView(doc);
    const lam = Object.values(doc.nodes).find(
      (n) => n.kind === 'leaf' && n.wordClass === 'class/harf_jazim',
    );
    const group = lam ? view.parentOf.get(lam.id)?.parent : undefined;
    const verb = group ? view.children(group).find((k) => k.role === 'role/fiil')?.node : undefined;
    if (verb?.kind !== 'leaf') throw new Error('no verb beside لم');
    expect(irab(doc).find((l) => l.nodeId === verb.id)?.text).toBe('يَنْبُتْ: فعل مضارع.');
    verb.attrs = {
      ...verb.attrs,
      'attr/inflection_state': 'jazm',
      'attr/irab_sign': 'sukun',
      'attr/inflection_kind': 'zahir',
    };
    expect(irab(doc).find((l) => l.nodeId === verb.id)?.text).toBe(
      'يَنْبُتْ: فعل مضارع مجزوم بـ«لَمْ» وعلامة الجزم السكون الظاهر.',
    );

    // rel/amil from the abstract governor الابتداء to ex02's مبتدأ.
    const ex02 = loadExample('ex02');
    const zayd = analysisFacts(makeView(ex02)).words[0];
    if (!zayd) throw new Error('no word');
    ex02.relations = {
      ...ex02.relations,
      amil1: {
        id: 'amil1',
        type: 'rel/amil',
        from: { abstract: 'abstract/ibtida' },
        to: { node: zayd.id },
      },
    };
    expect(irab(ex02)[0]?.text).toBe('زَيْدٌ: مبتدأ مرفوع بالابتداء وعلامة الرفع الضمة.');
    // A cancelled governor (إلغاء) is not said.
    (ex02.relations.amil1 as { attrs?: Record<string, string> }).attrs = { status: 'ilgha' };
    expect(irab(ex02)[0]?.text).toBe('زَيْدٌ: مبتدأ مرفوع وعلامة الرفع الضمة.');
  });

  it('a follower names what it follows; what is followed is not said of the word', () => {
    expect(text('ex06')).toContain('الرَّحْمَنِ: نعت أول لـ«اللَّهِ».');
    expect(text('ex04')).toContain('إِسْمَاعِيلُ: معطوف على «إِبْرَاهِيمُ».');
    expect(text('ex06').join('\n')).not.toContain('منعوت');
    expect(text('ex07').at(-1)).toBe(
      'وجملة «(أُصَلِّي) (أَنَا) مُصَلِّيًا» لا محل لها معطوفة على جملة «(أَحْمَدُ) (أَنَا) حَامِدًا (هُ)»، وهي فعلية.',
    );
  });

  it('a جار ومجرور is «متعلقان»: with its drawn target, or an omitted one and what that is', () => {
    expect(text('ex04')).toContain('والجار والمجرور «مِنَ الْبَيْتِ» متعلقان بـ«يَرْفَعُ».');
    // ex08 draws no تعلق: the متعلِّق belongs to the verb of its clause.
    expect(text('ex08')).toContain('والجار والمجرور «لِابْنِهِ» متعلقان بـ«قَالَ».');
    expect(text('ex06')).toContain(
      'والجار والمجرور «بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ» متعلقان بفعل محذوف تقديره «أَشْرَعُ».',
    );
    const basran = Object.values(loadExample('ex06').readings ?? {})[2];
    expect(text('ex06', basran?.id)).toContain(
      'والجار والمجرور «بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ» متعلقان بمحذوف خبر تقديره «كَائِنٌ».',
    );
    // As the خبر itself it has the خبر's place.
    expect(text('ex05')).toContain('والجار والمجرور «فِي الدَّارِ» في محل رفع خبر المبتدأ «زَيْدٌ».');
  });

  it('a sentence’s line: extent (cut when long), place and role, type, كبرى or صغرى', () => {
    const ex08 = text('ex08');
    // The call clause heads «نداء + منادى», the مقولة of قال: it has that role's place.
    expect(ex08).toContain('وجملة «(أَدْعُو) (أَنَا) يَا بُنَيَّ» في محل نصب مقول القول.');
    expect(ex08).toContain('وجملة «ازْرَعْ (أَنْتَ) طِيبَ …» لا محل لها تفسيرية.');
    expect(text('ex03')).toContain('وجملة «تَعْلَمُونَ» جملة الشرط.');
    expect(text('ex03')).toContain(
      'وجملة «أُقْسِمُ (أنا) بِمَوَاقِعِ النُّجُومِ» لا محل لها جملة القسم، وهي فعلية.',
    );
    expect(text('ex04').slice(-2)).toEqual([
      'وجملة «وَ (اذكر) (أنت) …» لا محل لها ابتدائية، وهي فعلية.',
      'وجملة «يَرْفَعُ إِبْرَاهِيمُ وَإِسْمَاعِيلُ …» في محل جر مضاف إليه، وهي فعلية.',
    ]);
  });

  it('lays out words, then sentences, then notes; a phrase’s line follows its last word', () => {
    for (const name of exampleNames) {
      const doc = loadExample(name);
      const view = makeView(doc);
      const facts = analysisFacts(view);
      const lines = irab(doc, view);
      const rank = (l: (typeof lines)[number]) => {
        if (l.kind === 'note') return 2;
        const f = facts.get(l.nodeId);
        return f?.kind === 'group' && f.category === 'cat/jumla' ? 1 : 0;
      };
      const ranks = lines.map(rank);
      expect(ranks, name).toEqual([...ranks].sort((a, b) => a - b));
      // Among the words: reading order, a phrase straight after its last word.
      let seen = -1;
      for (const l of lines.filter((x) => rank(x) === 0)) {
        const f = facts.get(l.nodeId);
        if (f?.kind === 'word') {
          expect(f.index, `${name}: ${l.text}`).toBeGreaterThan(seen);
          seen = f.index;
        } else if (f?.kind === 'group') {
          // Nothing but the pronouns hidden in its last word may lie between.
          const between = facts.words.filter((w) => w.index > seen && w.index <= f.last);
          expect(
            between.every((w) => w.inside),
            `${name}: ${l.text}`,
          ).toBe(true);
        }
      }
      // Sentences: by their first word, a sentence before the sentences inside it.
      const firsts = lines
        .filter((x) => rank(x) === 1)
        .map((l) => (facts.get(l.nodeId) as { first: number }).first);
      expect(firsts, name).toEqual([...firsts].sort((a, b) => a - b));
    }
    expect(text('ex08').findIndex((l) => l.includes('«لِابْنِهِ»'))).toBeLessThan(
      text('ex08').findIndex((l) => l.startsWith('(أَدْعُو):')),
    );
  });

  it('every word has a line, or is a hidden pronoun said on its word', () => {
    for (const name of exampleNames) {
      const doc = loadExample(name);
      const view = makeView(doc);
      const facts = analysisFacts(view);
      const lines = irab(doc, view);
      const said = new Set(lines.filter((l) => l.kind === 'word').map((l) => l.nodeId));
      for (const w of facts.words) {
        expect(said.has(w.id), `${name} ${w.id}`).toBe(!w.inside);
        if (w.inside) {
          const host = lines.find((l) => l.nodeId === w.inside);
          expect(host?.text, `${name} ${w.id}`).toContain('ضمير مستتر');
        }
      }
      for (const l of lines) expect(l.text.endsWith('.'), `${name}: ${l.text}`).toBe(true);
    }
    // A hidden pronoun with no role of its own form still says its place.
    const kain = withAlternative('ex05', 'كائن');
    expect(kain.some((l) => l.startsWith('(كائن):') && l.includes('والفاعل ضمير مستتر'))).toBe(
      true,
    );
  });

  it('never prints a menu label, and leaves the tarkīb-only groupings unsaid', () => {
    for (const name of exampleNames) {
      const doc = loadExample(name);
      const all = [{}, ...Object.values(doc.readings ?? {}).map((r) => ({ readingId: r.id }))];
      for (const spec of all)
        for (const l of irab(doc, spec)) {
          if (l.kind === 'note') continue; // a note quotes the alternatives' own labels
          expect(l.body, `${name}: ${l.text}`).not.toMatch(/ \/ /);
          expect(l.body.replace(/«[^»]*»/g, ''), `${name}: ${l.text}`).not.toContain('(');
          expect(l.body, `${name}: ${l.text}`).not.toMatch(/وهو (قول|نداء|مفسَّر|ذو الحال)/);
        }
    }
  });

  it('the evidence for an elided word is said on the elided word, whichever way it is drawn', () => {
    expect(text('ex03')).toContain('(∅): محذوف، جواب الشرط، دلّ عليه «عَظِيمٌ».');
    const ex07 = loadExample('ex07');
    const now = irab(ex07).map((l) => l.text);
    expect(now[0]).toBe(
      '(أَحْمَدُ): فعل مضارع مقدر، دلّ عليه «حَامِدًا»، والفاعل ضمير مستتر وجوبا تقديره «أَنَا».',
    );
    expect(now).toContain('حَامِدًا: حال منصوب.');
    // Analyses saved before the direction was settled drew it from the evidence.
    const old = structuredClone(ex07);
    for (const r of Object.values(old.relations ?? {}))
      if (r.type === 'rel/dalil') [r.from, r.to] = [r.to, r.from];
    expect(irab(old).map((l) => l.text)).toEqual(now);
  });

  it('ends with the other ways of analysing a part', () => {
    expect(text('ex05').at(-1)).toBe(
      'وهذا الإعراب على «شبه الجملة هي الخبر»، ويجوز: «متعلق بمحذوف تقديره كائن (الخبر مفرد)»، أو «متعلق بمحذوف تقديره استقرّ (الخبر جملة)».',
    );
    expect(irab(loadExample('ex01')).some((l) => l.kind === 'note')).toBe(false);
  });

  it('says nothing empty while the analysis is half made', () => {
    const blank = /: \.$|^[^:]*: ،|،،| {2}|«»|\(\)| \.$|، \./;
    for (const name of ['ex01', 'ex04', 'ex06']) {
      const doc = loadExample(name);
      for (const n of Object.values(doc.nodes)) {
        if (n.kind !== 'composition') continue;
        for (const edge of n.children) {
          const d = structuredClone(doc);
          const twin = d.nodes[n.id];
          if (twin?.kind !== 'composition') continue;
          for (const e of twin.children) if (e.id === edge.id) e.role = null;
          const variants = [d, structuredClone(d), structuredClone(d)];
          for (const m of Object.values(variants[1]?.nodes ?? {}))
            if (m.kind === 'leaf') delete m.wordClass;
          for (const m of Object.values(variants[2]?.nodes ?? {}))
            if (m.kind === 'leaf' || m.kind === 'implicit') delete m.attrs;
          for (const v of variants)
            for (const l of irab(v)) {
              if (l.body === '.') continue; // the card leaves these out
              expect(l.text, l.text).not.toMatch(blank);
            }
        }
      }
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
