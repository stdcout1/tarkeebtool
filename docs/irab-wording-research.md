# Iʿrāb and tarkeeb wording: what the books write

Research behind the generated-text work (2026-11-27; decisions in `docs/decisions.md`,
"Generated text"). Three tracks: how the app wrote its text before the work began, how each
source in `research/` writes tarkeeb and iʿrāb, and the wider literature read online. Quotations
are short and cited; the books themselves are not in the repo. Section 1 describes the code as
it was at commit 4d27997, before any change. The last section records how fast the two projections ran at
each stage of the work.

Online texts were read at tafsir.app (al-Jadwal, Darwīsh, al-Daʿʿās, al-Mujtabā, al-Naḥḥās),
usul.ai (Bahjat Ṣāliḥ, Ibn Qāsim), OpenITI on GitHub (Mughnī, Muwaṣṣil, al-ʿUkbarī, Makkī, Ibn
Khālawayh, al-Naḥw al-Wāḍiḥ), Arabic Wikisource (Qawāʿid al-Iʿrāb, raw OCR) and
attahawi.com (Tasheel al-Nahw). Anything not verified on a page is marked as such.

## Findings

### 1. How the text is produced today

- **Runs in the browser, on every render.** `SentenceCard.tsx:66-67` calls `irab(doc, view)` and
  `narrative(doc, view)` from `packages/core`; nothing is stored or served by the API. Shown by
  `apps/web/src/editor/GeneratedText.tsx` (tabs I'rab / Tarkib) and exported by
  `apps/web/src/render/exportText.ts`. No style, language or detail setting exists.
  This settles the language question: the generator stays in TypeScript in `packages/core`.
- **I'rab** (`project/irab.ts`, 237 lines): all Arabic. Connecting words are one hard-coded
  table `W` (lines 23-40); terms come from the registry. Group roles percolate to the head word
  ("وهو مضاف"); headless groups get a group line ("والجملة «…» في محل رفع خبر").
- **Narrative** (`project/narrative.ts`, 138 lines): English frame with Arabic terms, a port of
  `docs/tarkib-spec/tools/narrate.py`, whose frozen output (15 fixtures in
  `packages/core/test/fixtures/narrative/`) is compared byte for byte.
- **Templates already declared but read by no code:** `docs/tarkib-spec/registry/projections.yaml`
  (leaf with English gloss, verb line with ṣīgha, "which in turn becomes", one paragraph per
  sentence). The spec says wording should live in the registry (G20); the code does not do it.
- **The spec already asks for this work:** G20 ("Arabic wording to follow Qabāwa"), §17.3
  ("collect 50 published iʿrāb strings to fix the projection templates", never done), §18
  (golden i'rab per example, cited to book and page; does not exist).

**Recorded but never said** (the cheap wins: no model change needed)

- Leaf attributes: `taqdir_reason`, `niyaba`, `sarf`, gender/number/person (so no ṣīgha line),
  tense, voice, definiteness; `inflection_kind = mahalli` has no wording.
- Derived facts: position for words with no `inflection_state`; clause function
  (`clauseFunctionOf`), kubrā/ṣughrā (`complexityOf`), structure and modality of embedded
  clauses; the root sentence's own role (ابتدائية / استئنافية) in the narrative.
- Tree facts: the preposition governing a مجرور, what a تابع follows, the owner of a حال, the
  verb of a فاعل, the head role on group lines.
- Relations: `rel/marji`, relation attributes, relations to context/abstract endpoints; only
  the first word of a relation label is printed ("وصاحب «…»").
- Implicit words' class; `attr/kawn`, `attr/taalluq_kind`; readings (no "ويجوز…" line, no
  mention of which reading is shown); registry `en` glosses, `role.governor`, `cx.derived_from`
  ("أصله مبتدأ"), `cx.label`.

**Bugs in today's output** (fix regardless of style)

- Group line takes the position from the head node but the role from the percolated edge
  (ex08: "مقولة، لا محل لها" where the position is nasb).
- Ordering: +0.25 rank per nesting level lets a group line land after the next clause's
  implicit words (ex08).
- Menu labels leak into prose: "فعل الشرط / جملة الشرط", "حرف توكيد (لام التوكيد، نون التوكيد)",
  "العامل (اسم مشتق أو مصدر)".
- Reversed phrasing for `raabit` and `dalil` ("والرابط «زيد»"); registry notes contradict each
  other on the direction of `rel/dalil`.
- Narrative: "pronoun inside the verb" under a participle; role dropped when the class name
  starts with it ("عَظِيمٌ = صفة مشبهة."); raw modality ("جملة فعلية أمر"); double parentheses;
  hard-coded "جملة " that can disagree with the diagram's label (ex03, ex08).
- Doubled "جملة" ("والجملة «…» جملة ابتدائية"); "متعلق" hard-coded without the registry's shadda.

**Not recorded at all** (needs a model or registry addition, or a derivation rule)

- Reasons for bināʾ and sign changes ("لاتصاله بتاء الفاعل", "لالتقاء الساكنين").
- Citation forms of particles for "مجرور بـ«مِن»".
- The governor as a stated fact ("مرفوع بالابتداء"): `rel/amil` is optional and rarely drawn;
  registry default governors are not evaluated (G5 deferred).
- A per-line override of the generated text (dropped with the pre-spec model).
- Arabic or Urdu narrative wording; a template for alternative readings.

**What a wording change touches**: the 15 narrative fixtures and `narrate.py` (or the rule that
it is the reference), `irab.test.ts`, `ops.test.ts`, `presets.test.ts`, `GeneratedText.test.tsx`,
five e2e specs, SPEC §10.5-10.6, and `npm run registry` if wording moves into YAML.

### 2. How each source in `research/` writes tarkeeb and i'rab

Only two of the seven files write analyses out. Page numbers are PDF pages unless noted.

**Solving Tarkeeb** (ST; English translation of Nānotwī's حلّ تركيب; 146 pp.). The app's
narrative is this book cut down. What the book writes and the app does not:

| Formula in the book | Example (page) | App today |
|---|---|---|
| English gloss after every term | `آفَةُ = مُضَافٌ (Possession).` (p17) | no gloss |
| Verb line: tense, voice, ṣīgha, then the pronoun | `= فِعْلُ الْمَاضِيْ الْمَجْهُوْلُ (Passive, past-tense verb) in the word form of اَلْوَاحِدُ الْمُذَكَّرُ الْغَائِبُ (…). The ضَمِيْرٌ (Pronoun) inside it, which is "هُوَ", is the نَائِبُ الْفَاعِلِ` (p24) | "فعل ماض." |
| Derived noun inside a group | `Word form of إِسْمُ الْمَفْعُوْلِ.` (p42) | role or class |
| Suffix with two labels | `كَ = ضَمِيْرُ الْخِطَابِ (Pronoun of Address) and the مَفْعُوْلٌ بِهِ (Object).` (p37) | one label |
| Two-step attachment | `…join up to become مُتَعَلِّقٌ (Connected) with "جُنَّةٌ". "جُنَّةٌ" along with its مُتَعَلِّقٌ becomes the خَبَرٌ` (p21) | "«…» = متعلِّق." with no target |
| Elided governor | `…with "ثَابِتٌ" or "كَائِنٌ", which is مَحْذُوْفٌ (Omitted)` (p16) | absent |
| Clause naming itself, then its role | `…join up to become a جُمْلَةٌ فِعْلِيَّةٌ (Verbal Clause), which in turn becomes the صِلَةٌ (Link).` (p25) | role only |
| Whose part it is | `the مَجْرُوْرٌ of the جَرٌّ (which is "بِ")`, `the خَبَرٌ of إِنَّ` | «surface» instead |
| Root sentence's full name | `جُمْلَةٌ فِعْلِيَّةٌ إِنْشَائِيَّةٌ إِبْتِدَائِيَّةٌ` (p7) | no ابتدائية |
| Alternatives | "There is another way to do Tarkeeb of this sentence…" (p100) | absent |

ST never states case, case sign, mabnī or "في محل". It has no diagrams. Its glosses are not
always consistent ("Condition" for both حال and شرط; "Connection" for both معطوف and متعلق) and
it has a few plain errors (present-tense verbs called past, pp. 27, 29, 129): follow its
formulas, not its slips.

**Qabāwa, إعراب الجمل وأشباه الجمل** (QB; Arabic; clause level only). The model for group lines
in the Arabic i'rab, and its stated order of what a clause's i'rab must say (printed p35):
extent, place and relations, type (اسمية / فعلية / شرطية), كبرى / صغرى, then position.

- `فجملة «يعود» … في محل رفع خبر «ليت»` (p34) · `… لا محل لها من الإعراب` (p46)
- `الجار والمجرور متعلقان بفعل مقدّر، هو «أبدأ»` (p25) · `متعلقان بالخبر المحذوف «كائن»` (p21)
- `والتقدير: …` for the restored form; rival analyses attributed («ولكنّ البصريين جعلوها اسمية»).
- The position of a شبه جملة belongs to its elided governor (pp. 275, 314); مستقرّ / لغو (p315).

**School reader ARAB1, Parts 1-4** (slides; English; beginners). No prose formula: arrows from
each word to an English label, sometimes with the Arabic term. Case is taught by rule ("the
doer will be in the state of raf' (reflected by the dhamma)"), as "3 states and 15 places".
Its terms: Subject / Predicate, Doer / Object, Possessed / Possessor, "muta'alliq
(connecting-phrase)". Pt.3 p65 carries a screenshot of a real Arabic i'rab of Q 20:55, the only
word-by-word Arabic i'rab in the whole collection. Its exercises live in an outside book,
"Das Sabaq / Ten Lessons", which is not in the folder.

**Qisas story 1**: plain reader text, no grammar. Useful as test sentences (31 constructions
listed by the research, e.g. «وكان آزر يبيع الأصنام», «يا أبتِ! اعبُدِ الرّحمن»).

**What the collection lacks**

- Any full Arab-style word-by-word i'rab («فاعل مرفوع وعلامة رفعه الضمة الظاهرة على آخره»,
  estimated signs and their reasons, verb mood, mabnī wording).
- The Urdu original of حلّ تركيب (the "مل کر" formulas).
- "Das Sabaq / Ten Lessons", the school's own practice text.
- Worked models for: قسم, بدل, توكيد, استثناء with a مستثنى, ظنّ and its sisters, كاد and its
  sisters, numbers with تمييز, diptotes, built nouns in a position.

### 3. The wider literature

**No existing generator can be reused.** Nothing found writes full i'rab or tarkeeb prose from a
syntax tree. The Quranic Arabic Corpus prints short generated labels (GPL: ideas only, rule 6);
MASAQ (CC BY 4.0) and the I3rab treebank are labelled data, not prose.

**The rules of the craft** (Ibn Hishām, قواعد الإعراب ch. 4 and مغني اللبيب ch. 5-7; al-Azharī,
موصل الطلاب). These become requirements on the generator:

- A bare «مضاف» is not an i'rab: «فالصواب أن يقال فاعل أو مفعول», then «وهو مضاف». Same for
  «موصول» and «اسم إشارة». (The i'rab tab already percolates; the rule confirms it.)
- Never leave a governor without its governed, or the reverse: a verb without its فاعل, a
  مبتدأ without its خبر, a ظرف or مجرور without its متعلَّق, a جملة without its محل, a موصول
  without its صلة and عائد.
- For beginners, name the verb's kind and its bināʾ or sign; say «ناقص» when it is; flag a
  displaced part («خبر مقدم»); for a particle give kind, meaning and effect («حرف نفي وجزم وقلب»).
- Words first, then sentences: «ثم بعد الكلام على المفردات يتكلم على الجمل ألها محل أم لا».
- Prefer the shortest exact wording («أوجزها وأجمعها للمعنى»); pairs may be named together
  («جار ومجرور», «عاطف ومعطوف»); «نائب عن الفاعل», not «مفعول ما لم يسم فاعله»; the فاء is
  «رابطة لجواب الشرط», not the answer itself.

**Formulas, with a published example of each** (verse = that work's page on tafsir.app)

| Situation | Published wording | Source |
|---|---|---|
| Visible sign | «(الله) لفظ الجلالة مضاف إليه مجرور وعلامة الجر الكسرة» | al-Jadwal 1:1 |
| Letter sign | «(ظالمون) خبر مرفوع وعلامة الرفع الواو» · «…الياء لأنه ملحق بجمع المذكر السالم» | al-Jadwal 2:51, 1:2 |
| Five verbs | «فعل مضارع مرفوع وعلامة رفعه ثبوت النون» · «مضارع منصوب وعلامة النصب حذف النون» | al-Jadwal 2:3, 2:24 |
| Estimated sign | «…الضمة المقدّرة على الألف منع من ظهورها التعذّر» · short: «بالضمة المقدرة على الياء للثقل» | al-Jadwal 2:2; al-Daʿʿās 2:26 |
| Before ياء المتكلم | «…الفتحة المقدّرة على آخره منع من ظهورها اشتغال المحلّ بالحركة المناسبة» | al-Jadwal 2:125 |
| Diptote | «مضاف إليه مجرور وعلامة الجرّ الفتحة» · «وامتنع من التنوين للعلميّة والعجمة» | al-Jadwal 2:125, 12:8 |
| Built word in a place | «ضمير بارز منفصل مبني على الفتح في محل نصب مفعول به مقدّم» | al-Jadwal 1:5 |
| Particle | «حرف خطاب لا محل له من الإعراب» · «حرف نفي وجزم مبني على السكون» | al-Mujtabā 1:5; النحو الواضح |
| Hidden pronoun | «فعل مضارع مرفوع، والفاعل ضمير مستتر وجوبا تقديره نحن» | al-Jadwal 1:5 |
| Past verb + suffix | «فعل ماض مبني على السكون لاتصاله بضمير الرفع (نا) وهو ضمير متصل في محل رفع فاعل» | al-Jadwal 2:3 |
| Attachment | «جار ومجرور متعلق ب (يؤمنون)» · «متعلق بمحذوف خبر المبتدأ تقديره ثابت» · «متعلّق بمحذوف حال من شهداء» | al-Jadwal 2:3, 1:2, 2:23 |
| Sentence, no place | «وجملة: «الحمد لله..» لا محل لها ابتدائية» · «…لا محل لها صلة الموصول» | al-Jadwal 1:2, 2:3 |
| Sentence, with place | «وجملة: «يوقنون» في محلّ رفع خبر المبتدأ (هم)» · «في محلّ جزم جواب الشرط مقترنة بالفاء» | al-Jadwal 2:4, 2:23 |
| Repeats | «تعرب كالسابق» · «مثل يؤمنون» · «مرّ إعرابه» | al-Jadwal |

**Styles differ by how much they say**, which gives the detail levels:
النحو الواضح primary («الغائب، فاعل مرفوع.») → adds bināʾ and sign → adds hidden pronoun and
sentence place. al-Jadwal: word by word, then a separate block of sentence places (the best
model for layout). Bahjat Ṣāliḥ: every word and letter, sign and governor always
(«اسم مجرور للتعظيم باللام وعلامة الجرّ: الكسرة الظاهرة»). al-Mujtabā, Makkī, al-ʿUkbarī: only
the hard points, and criticise parsing the obvious.

**Tarkeeb is its own genre** («زنجیری ترکیب», chain tarkeeb). Urdu formula, verified online:
«مبتدا اپنی خبر سے مل کر جملہ اسمیہ خبریہ ہوا»; «جار اپنے مجرور سے مل کر متعلق ہوا بلغوا فعل کے»;
«…جملہ فعلیہ خبریہ ہو کر الذین موصول کا صلہ»; «شرط اپنی جزاء سے مل کر جملہ شرطیہ جزائیہ ہوا».
Some teachers add the i'rab inside the chain («ھو ضمیر مرفوع محلا فاعل»). English: Tasheel
al-Nahw writes equations («مبتدأ + خبر = جملة اسمية خبرية») and may be freely redistributed.

**Readable online now** (no purchase): al-Jadwal, Darwīsh, al-Daʿʿās, al-Mujtabā, al-Naḥḥās
(tafsir.app); Bahjat Ṣāliḥ and Ibn Qāsim's Ḥāshiyat al-Ājurrūmiyya (usul.ai); Mughnī, Muwaṣṣil,
al-ʿUkbarī, Makkī, Ibn Khālawayh, النحو الواضح (OpenITI); قواعد الإعراب (Wikisource, raw OCR);
Tasheel al-Nahw (PDF). These are copyrighted modern books in several cases: quote short, cited
strings in tests; do not copy the texts into the repo.

**Not settled by research**: what al-Kafrāwī and تمرين الطلاب actually write (no text online);
Urdu wording for نداء and استثناء merges; whether an English tarkeeb of Qasas al-Nabiyyin
exists (none found).

## Books to ask for

Would change the result:

1. **Das Sabaq / "Ten Lessons"**: the school's own practice book (named in the ARAB1 slides as
   on Google Classroom). The sentences the course actually analyses.
2. **A commentary on Qasas al-Nabiyyin that does tarkeeb**, e.g. *Ashraf al-Nabiyyin* (Urdu,
   Maktaba Thanvi, 2009). Scans are on archive.org with an unusable text layer; try reading the
   page images first, ask for a clean copy only if that fails.

Helpful, not blocking (the Arabic formulas are covered online):

3. ʿAbduh al-Rājiḥī, *al-Taṭbīq al-Naḥwī*: graded model i'rabs.
4. *Sharḥ al-Kafrāwī* on the Ājurrūmiyya, or al-Azharī's *Tamrīn al-Ṭullāb*: a full i'rab of
   every example, the classic beginner's model.
5. Emil Yaʿqūb, *Muʿjam al-Iʿrāb wa-l-Imlāʾ*: ready formulas for particles.

Only if an Urdu narrative is wanted:

6. The Urdu original of *Solving Tarkeeb* (حلّ تركيب), and a *Sharḥ Miʾat ʿĀmil* with حل تراکیب.

## Books added later (2026-11-27, scans supplied by the user)

All three are image scans with no text layer; the pages named were read as images.

**Khālid al-Azharī, تمرين الطلاب في صناعة الإعراب (إعراب الألفية)** (al-Maktaba al-ʿAṣriyya,
2009; 192 pp.; `research/i3rab-alfiya.pdf`). A word-by-word iʿrāb of every line of the Alfiyya,
by the author of the rules of phrasing, with his *Muwaṣṣil al-Ṭullāb* in the margin. Read:
pp. 7-9 (his preface and the first lines). It is running prose, each word in brackets followed
by its iʿrāb, with morphology and disputes woven in. What it writes:

- A follower names what it follows: «و(الرحمن) نعت لله و(الرحيم) نعت بعد نعت», «و(آله) معطوف
  على الرسول», «و(المصطفى) نعت للرسول».
- A role names its partner: «(محمد) فاعل قال», «و(محويه) خبر المبتدأ», «و(هو) مبتدأ و(ابن)
  خبره».
- Hidden pronouns, briefly: «وفاعله مستتر فيه وجوباً», «ونائب الفاعل مستتر فيها يعود إلى
  مقاصد».
- Estimated signs with place and reason: «مجرور بكسرة مقدرة على الألف منع من ظهورها التعذر»,
  «منصوب على المفعولية وعلامة نصبه فتحة مقدرة على الباء الموحدة منع من ظهورها اشتغال آخر
  الكلمة بحركة المناسبة وياء المتكلم في موضع جر بإضافة رب إليها».
- Attachment in the singular: «(بسم) جار ومجرور متعلق بمحذوف اتفاقاً قدره البصريون ابتدائي
  والكوفيون أبتدئ», «و(على الرسول) متعلق بمصلياً».
- His preface repeats the rule of the craft the generator follows: «كقوله الفاء جواب الشرط
  وإنما هي لمجرد الربط».

**Khālid ʿAbd al-ʿAzīz, النحو التطبيقي** (Dār al-Luʾluʾa, al-Manṣūra; 600 pp.;
`research/4_5877275935526356182.pdf`). A teaching grammar with model iʿrābs after each rule and
exercises (page headers: «النحو التطبيقي»). It is not al-Rājiḥī's *al-Taṭbīq al-Naḥwī*, which
was the book asked for; it does the same job. Read: printed pp. 35-41 (الإعراب التقديري). One
line per word, the fullest school formula:

- «أَبِي: فاعل مرفوع، وعلامة رفعه الضمة المقدرة على ما قبل ياء المتكلم، منع من ظهورها اشتغال
  المحل بحركة المناسبة، وياء المتكلم مضاف إليه.»
- «أَبِي: اسم مجرور باللام، وعلامة جره الكسرة المقدرة…» (the governor of a مجرور, by the
  letter's name, exactly as the generator now writes it).
- «تَرْضَى: فعل مضارع منصوب بلَن، وعلامة نصبه الفتحة المقدرة على آخره منع من ظهورها التعذر.»
- «يَعْفُو: فعل مضارع مرفوع؛ لتجرده من الناصب والجازم، وعلامة رفعه الضمة المقدرة على آخره منع
  من ظهورها الثقل.»

**"Ten Lessons", lesson 1** (`research/Ten lesson lesson 1.pdf`, 3 pp.). One student's
handwritten exercise sheet for the ARAB1 course's practice book (Das Sabaq): 14 nominal
sentences of مبتدأ and خبر («الرجل قويّ», «المرأة قويّة»), gender agreement, and 20 English
sentences to translate. No analysis; it shows the level the course starts at.

**What the three change.** They confirm the formulas already chosen (followers, «خبر المبتدأ»,
«اسم مجرور باللام», «منصوب بلن», estimated signs with their reasons). They differ from the
generator in four ways, each logged as a gap in `packages/core/test/corpus/`:

1. Both teaching books write «وعلامة رفعه»; al-Jadwal writes «وعلامة الرفع», which the
   generator uses.
2. Both say where the sign is («على آخره», «على الألف», «على ما قبل ياء المتكلم»); that is not
   recorded.
3. al-Azharī and al-Jadwal write «جار ومجرور متعلق» (singular); the generator writes «متعلقان»
   (Qabāwa, al-Daʿʿās).
4. al-Azharī's «وفاعله مستتر فيه وجوباً» is shorter than al-Jadwal's «والفاعل ضمير مستتر وجوبا
   تقديره …», which the generator uses.

## Speed of the two projections

(Written on the `better-tarkib-irab` branch as `BENCHMARK.md`; it moved here so the merged
branch doesn't carry a per-branch file.) The "commit that adds this section" of each stage is
the stage's own commit: stage 2 `a337bb9`, stage 3 `7b5bc41`, stage 4 `1818199`, stage 5
`932f70c`. The two wording changes made after stage 5 («وعلامة رفعه», the short hidden-pronoun
form) only changed template text and were not measured again.

### Approach

The two projections (`packages/core/src/project/irab.ts`, `narrative.ts`) run in the browser
on every render, so their cost is watched while they grow. The work replaces them with a
style-independent facts layer plus renderers that fill templates held in the registry
(`docs/tarkib-spec/registry/projections.yaml`). Budget: each projection on ex08 stays under
0.5 ms and under three times the baseline below. No cache is added: the harness reuses one
view, so a cache would hide the cost.

### Command

```
npm run bench -- --reporter=json --outputFile=<scratch path>/bench.json
```

The shared harness (`packages/core/bench/core.bench.ts`) is unchanged. The table shows the
latency mean of the two projection tasks per example. The JSON is not committed.

### Results

#### Baseline: before any change to the projections

- Commit 4d27997 plus stage 0 (goldens pinned, `narrate.py` retired; no change to
  `irab.ts` or `narrative.ts` beyond comments)
- Node v24.22.2, Linux 6.18.35, 2026-11-27
- Load average at start 0.93 (one dev server running; no other benchmark running)

| Example | irab mean (µs) | narrative mean (µs) |
|---|---|---|
| ex01 | 8.8 | 6.1 |
| ex02 | 10.3 | 5.8 |
| ex03 | 72.3 | 47.6 |
| ex04 | 30.3 | 22.6 |
| ex05 | 11.3 | 7.2 |
| ex06 | 21.0 | 16.5 |
| ex07 | 20.6 | 17.4 |
| ex08 | 78.1 | 107.7 |

#### Stage 2: facts layer, wording as templates (text unchanged)

- Commit: the one that adds this section; goldens byte-identical to stage 1
- Node v24.22.2, Linux 6.18.35, 2026-11-27
- Load average at start 1.82 (dev server and a just-finished test run; higher than the baseline's
  0.93, so these numbers are pessimistic)

| Example | irab mean (µs) | narrative mean (µs) |
|---|---|---|
| ex01 | 15.3 | 11.8 |
| ex02 | 17.5 | 10.9 |
| ex03 | 89.7 | 79.2 |
| ex04 | 43.0 | 37.2 |
| ex05 | 14.3 | 9.8 |
| ex06 | 29.9 | 26.5 |
| ex07 | 34.0 | 32.6 |
| ex08 | 110.0 | 152.5 |

Against the budget: on ex08 the iʿrāb is 110 µs (1.4 times baseline) and the narrative 153 µs
(1.4 times), both under 0.5 ms and under three times baseline. The added cost is template
filling and, for the iʿrāb, building the facts.

#### Stage 3: the narrative at Solving Tarkeeb's formulas

- Commit: the one that adds this section
- Node v24.22.2, Linux 6.18.35, 2026-11-27
- Load average at start 1.35 (dev server running; no other benchmark)

| Example | irab mean (µs) | narrative mean (µs) |
|---|---|---|
| ex01 | 16.6 | 23.4 |
| ex02 | 17.9 | 24.1 |
| ex03 | 94.1 | 127.9 |
| ex04 | 45.9 | 63.0 |
| ex05 | 14.6 | 20.6 |
| ex06 | 31.3 | 51.0 |
| ex07 | 36.3 | 50.1 |
| ex08 | 118.8 | 203.8 |

Against the budget: on ex08 the narrative is 204 µs (1.9 times baseline), under 0.5 ms and under
three times baseline. It now builds the facts too and fills several templates per line (a term
with its gloss, the "of" phrase). The iʿrāb is unchanged from stage 2 (119 µs).

#### Stage 4: the i'rab at the i'rab books' formulas

- Commit: the one that adds this section
- Node v24.22.2, Linux 6.18.35, 2026-11-27
- Load average at start 1.61 (dev server running; no other benchmark)

| Example | irab mean (µs) | narrative mean (µs) |
|---|---|---|
| ex01 | 22.7 | 24.2 |
| ex02 | 23.0 | 24.5 |
| ex03 | 137.4 | 134.6 |
| ex04 | 56.5 | 64.0 |
| ex05 | 21.7 | 21.9 |
| ex06 | 40.3 | 51.2 |
| ex07 | 45.9 | 54.1 |
| ex08 | 153.7 | 201.9 |

Against the budget: on ex08 the iʿrāb is 154 µs (2.0 times baseline) and the narrative 202 µs
(1.9 times), both under 0.5 ms and under three times baseline. A first run measured the iʿrāb at
218 µs under a load of 2.5; computing each group's first word in the same pass as its last, and
a quieter machine, brought it to 154 µs.

#### Stage 5: bināʾ reasons, listed particles, governors

- Commit: the one that adds this section
- Node v24.22.2, Linux 6.18.35, 2026-11-27
- Load average at start 1.83 (dev server and a just-finished browser test run)

| Example | irab mean (µs) | narrative mean (µs) |
|---|---|---|
| ex01 | 23.9 | 25.7 |
| ex02 | 40.0 | 28.5 |
| ex03 | 148.1 | 135.3 |
| ex04 | 65.5 | 66.9 |
| ex05 | 23.9 | 22.8 |
| ex06 | 44.3 | 53.1 |
| ex07 | 48.9 | 54.1 |
| ex08 | 171.5 | 205.9 |

Against the budget: on ex08 the iʿrāb is 172 µs (2.2 times baseline) and the narrative 206 µs
(1.9 times), both under 0.5 ms and under three times baseline. The iʿrāb now looks each particle
up in the list and finds the governor of a مجرور. A run a few minutes earlier, straight after the
browser tests, measured the unchanged narrative at 292 µs: numbers on this machine move by a
third with load, so compare runs taken under the same conditions.
