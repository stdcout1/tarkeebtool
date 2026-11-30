# Record the word's class once; derive its signs

Bring ṣarf into the registry by recording the *class of the word* once and letting the registry word and check everything that follows from it. The iʿrāb books reason from a word's class to its sign («لأنه مثنى», «لأنه ممنوع من الصرف للعلمية والعجمة», «فهو اسم منقوص»), while the registry today records the result several times over: `attr/niyaba` repeats `attr/number` and `attr/sarf`, and `attr/taqdir_reason` stands in for an ending class that has no id. The recommended shape is a thin morphology layer with three parts: leaf attributes for the facts that decide iʿrāb (number class with its ملحق values, ṣarf class and its cause, ending class, the place of the sign); two new registry kinds that work as `particles.yaml` does and never classify (a declension table, `decl/` (new), and a pattern table, `bab/` and `wazn/` (new)); and a link from the leaf to a lexicon entry, which is the learner's own vocab bank first. None of it needs a change to the document schema, because `attrs` is an open map, and root and pattern stay features of the leaf, never a tree inside the word (I3, I4). For each use in the app the recommendation is the option that keeps the learner as the only analyst: registry-driven Inspector fields before a step in the flow, a check after the fact before a suggestion, al-Jadwal's split between the iʿrāb line and a separate «الصرف» block, the learner's bank before a shared lexicon, tables on ف ع ل before tables on a real root. Three things need a ruling from you before they are built, and section 4 says which standing rule each touches: drafting a bank entry from attributes already recorded on the word, a lookup in a shared lexicon, and tables generated on a real root. Section 6 is your action item: the books to scan, led by *Ten Lessons*, the grammar pasted into the course slides, al-Rājiḥī's *al-Taṭbīq al-Ṣarfī*, the Dars-e-Niẓāmī primers and ʿUḍayma's *al-Mughnī*.

## How to read this report

Research of 2026-11-29 in five tracks (the ṣarf of the verb, the ṣarf of the noun, the places where ṣarf decides iʿrāb, how ṣarf is taught and how tools show it, computational models and open data), with two audits of this worktree at commit 078affe. Quotations are short, in «», with a book and page; the books are not in the repo. Counts given for al-Jadwal, Darwīsh and Ibn Qāsim are counts in a sample (486, 99 and 29 pages), not in the whole book. Anything not verified on a page is marked **unverified**.

Every registry id named below without a mark was checked with grep in `docs/tarkib-spec/registry/`. Every proposed id carries **(new)** and does not exist yet. The check corrected one finding of the research: the false iḍāfa, which one track listed as missing, already has an id, `qual/idafa_lafziyya`, beside `qual/idafa_mahda`.

| Key | Source | Read at |
|---|---|---|
| P1–P4 | The ARAB1 course slides, Parts 1–4, by PDF page | `research/school/` |
| ST, TL | *Solving Tarkeeb* (printed page); the handwritten Lesson 1 sheet | `research/` |
| NT, Tamrīn | *al-Naḥw al-Taṭbīqī* (printed page); *Tamrīn al-Ṭullāb* | `research/` (image scans) |
| Shadhā | al-Ḥamalāwī, *Shadhā al-ʿArf fī Fann al-Ṣarf* | [Shamela 11243](https://shamela.ws/book/11243) |
| Jāmiʿ | al-Ghalāyīnī, *Jāmiʿ al-Durūs al-ʿArabiyya* (part/page) | [Shamela 3284](https://shamela.ws/book/3284) |
| Shāfiya, Kāfiya | Ibn al-Ḥājib's two matns | [Shamela 22391](https://shamela.ws/book/22391), [122234](https://shamela.ws/book/122234) |
| Qaṭr, IA | Ibn Hishām, *Sharḥ Qaṭr al-Nadā*; *Sharḥ Ibn ʿAqīl* | OpenITI texts of Shamela 6970 and 9904 ([QN], [IA]) |
| Āj., IQ | *al-Ājurrūmiyya*; Ibn Qāsim's *Ḥāshiya* on it | [Shamela 11371](https://shamela.ws/book/11371), [7368](https://shamela.ws/book/7368) |
| Rāj. | al-Rājiḥī, *al-Taṭbīq al-Naḥwī* | [Shamela 9976](https://shamela.ws/book/9976) |
| Wāḍiḥ, Wāfī | *al-Naḥw al-Wāḍiḥ*; ʿAbbās Ḥasan, *al-Naḥw al-Wāfī* | OpenITI text of Shamela 10018 ([WD]); [Shamela 10641](https://shamela.ws/book/10641) |
| Jadwal, Darwīsh | *al-Jadwal fī Iʿrāb al-Qurʾān* (volume:page); *Iʿrāb al-Qurʾān wa-Bayānuh* | [Shamela 22916](https://shamela.ws/book/22916), [2163](https://shamela.ws/book/2163); some al-Jadwal lines by verse at tafsir.app, without pages |
| Treasures | Ebrahim Muhammad, *From the Treasures of Arabic Morphology* | [archive.org](https://archive.org/details/TreasureOfArabicMorphology) |
| Marāḥ, Miftāḥ, Mumtiʿ | *Marāḥ al-Arwāḥ*; al-Jurjānī, *al-Miftāḥ*; Ibn ʿUṣfūr, *al-Mumtiʿ* | Shamela [23140](https://shamela.ws/book/23140), [11562](https://shamela.ws/book/11562), [8667](https://shamela.ws/book/8667) |
| Wright | W. Wright, *A Grammar of the Arabic Language*, vol. 1, by § | [archive.org](https://archive.org/details/grammarofarabicl01caspuoft) |

## 1. The science in brief: one word at a time, in two halves

Ṣarf studies the form of the single word apart from its case ending. Ibn al-Ḥājib's line is the one later books repeat: «التصريف علم بأصول يعرف بها أحوال أبنية الكلم التي ليست بإعراب» ([Shāfiya p. 6](https://shamela.ws/book/22391/2)). Its subject is narrower than "all words": «وموضوعه الاسم المتمكن (أي المعرب) والفعل المتصرف. فلا يبحث عن الأسماء المبنية، ولا عن الأفعال الجامدة، ولا عن الحروف» ([Jāmiʿ 1/8](https://shamela.ws/book/3284/2)). **That scope rule is already in the registry**: classes marked `mabni: true` and verbs with `attr/conjugability: jamid` are exactly what ṣarf leaves out, so morphology fields should not be offered for them. The science has two halves, in Ibn ʿUṣfūr's words: making one root into many forms for meaning (ضرَب، ضرَّب، تضارب، اضطرب), and changes that carry no meaning (قَوَل to قال) ([Mumtiʿ pp. 33–34](https://shamela.ws/book/8667/26)). The first half gives categories a registry can hold; the second explains why a surface form differs from its pattern, and in a data model it is a note on a word, not a class of words. Al-Ḥamalāwī's textbook, written for Dār al-ʿUlūm, arranges all of it as an introduction and three chapters, the verb, the noun, and rules shared by both ([Shadhā p. 10](https://shamela.ws/book/11243/7)); the table follows his plan.

| Chapter | Division (the books' name) | Closed values | Source |
|---|---|---|---|
| Shared | الميزان الصرفي (the scale) | Root letters map to ف ع ل; a fourth or fifth root letter adds a lām; a repeated root letter is repeated; any other added letter is written as itself; deletion and transposition show in the scale (قُلْ = فُلْ) | [Shadhā pp. 14–15](https://shamela.ws/book/11243/11) |
| Shared | حروف الزيادة | Ten: سألتمونيها | [Shadhā p. 115](https://shamela.ws/book/11243/122) |
| Shared | الأصلي والزائد (root) | Verb roots have 3 or 4 letters; noun roots 3, 4 or 5 | [Shāfiya p. 6](https://shamela.ws/book/22391/2) |
| Shared | الإعلال والإبدال والإدغام | Iʿlāl by القلب، النقل (التسكين)، الحذف; then التقاء الساكنين، همزة الوصل والقطع، الوقف | [Shadhā pp. 121–122](https://shamela.ws/book/11243/129) |
| Verb | الزمن | ماض، مضارع، أمر | [Shadhā p. 17](https://shamela.ws/book/11243/14) |
| Verb | الصحة والاعتلال | صحيح: سالم، مهموز، مضعّف. معتل: مثال، أجوف، ناقص، لفيف مفروق، لفيف مقرون. The madrasa line flattens these to seven, where صحيح means سالم | [Shadhā pp. 19–20](https://shamela.ws/book/11243/16); Treasures p. 143 |
| Verb | التجرد والزيادة | Six abwāb of the bare three-letter verb; one bare four-letter pattern فَعْلَلَ; twelve augmented three-letter patterns (Western II–XIII); three augmented four-letter patterns; then ملحق patterns whose lists differ by book. Totals: 35 (Marāḥ, Jāmiʿ) or 37 (Shadhā) | [Shadhā pp. 21–29](https://shamela.ws/book/11243/18); [Jāmiʿ 1/214](https://shamela.ws/book/3284/207); [Marāḥ p. 17](https://shamela.ws/book/23140/16) |
| Verb | الجمود والتصرف | جامد; متصرف, which is تام التصرف or ناقص التصرف | [Shadhā p. 36](https://shamela.ws/book/11243/34) |
| Verb | التعدي واللزوم | لازم; متعد لواحد، لاثنين، لثلاثة | [Shadhā p. 38](https://shamela.ws/book/11243/37) |
| Verb | البناء للفاعل أو المفعول | معلوم، مجهول | [Shadhā p. 41](https://shamela.ws/book/11243/40) |
| Verb | التوكيد | مؤكد (نون ثقيلة أو خفيفة)، غير مؤكد | [Shadhā p. 44](https://shamela.ws/book/11243/43) |
| Verb | الإسناد إلى الضمائر | Fourteen cells in the past and the present, six in the imperative | [Jāmiʿ 1/226](https://shamela.ws/book/3284/219) |
| Noun | التجرد والزيادة | ثلاثي، رباعي، خماسي; 10 + 5 (or 6) + 4 bare patterns | [Shadhā pp. 53–54](https://shamela.ws/book/11243/53) |
| Noun | الجمود والاشتقاق | جامد (اسم ذات، اسم معنى); مشتق: اسم الفاعل، اسم المفعول، الصفة المشبهة، اسم التفضيل، اسما الزمان والمكان، اسم الآلة. Seven derived nouns in Shadhā and al-Wāfī, ten in Jāmiʿ, six in Treasures. The maṣdar is أصلي، ميمي or صناعي, beside اسم المصدر، المرة، الهيئة | [Shadhā p. 56](https://shamela.ws/book/11243/56); [Wāfī 3/182](https://shamela.ws/book/10641/1408); [Jāmiʿ 2/5–6](https://shamela.ws/book/3284/224) |
| Noun | التذكير والتأنيث | مذكر، مؤنث; crossed by حقيقي / مجازي and by لفظي / معنوي; three signs: التاء، الألف المقصورة، الألف الممدودة | [Shadhā p. 73](https://shamela.ws/book/11243/76); [Jāmiʿ 1/99](https://shamela.ws/book/3284/92) |
| Noun | نوع الآخر | صحيح، منقوص، مقصور، ممدود; Jāmiʿ adds شبه الصحيح | [Shadhā p. 77](https://shamela.ws/book/11243/80); [Jāmiʿ 1/101–102](https://shamela.ws/book/3284/94) |
| Noun | العدد | مفرد، مثنى، جمع مذكر سالم، جمع مؤنث سالم، جمع تكسير (27 patterns in Shadhā, four of them for قلة); the ملحق of each sound form; اسم الجمع; اسم الجنس الجمعي والإفرادي; جمع الجمع | [Shadhā pp. 80–98](https://shamela.ws/book/11243/83) |
| Noun | التصغير، النسب | Three diminutive shapes فُعَيل، فُعَيعِل، فُعَيعيل; the nisba adds a doubled yāʾ with a fixed list of deletions | [Shadhā pp. 99–106](https://shamela.ws/book/11243/105) |
| Border with naḥw | الممنوع من الصرف | Nine ʿilal; a word needs two, or one that stands for two | [Kāfiya p. 12](https://shamela.ws/book/122234/10) |
| Border with naḥw | الأسماء الخمسة (الستة) | أب، أخ، حم، فو، ذو, and هن for those who count six | [Qaṭr p. 46](https://shamela.ws/book/6970/32) |

What can be worked out by rule and what must be heard is the line that matters for an app that never analyses. The class of a bare three-letter verb is heard, not derived: «كون الثلاثى على وزن معين من الأوزان الستة المتقدمة سماعىّ» ([Shadhā p. 26](https://shamela.ws/book/11243/23)); so is transitivity, «والحق أن تعدية الفعل سماعية» ([Shadhā p. 39](https://shamela.ws/book/11243/38)), and so is the maṣdar of a three-letter verb, «وهو من الثلاثي سماع، ومن غيره قياس» ([Kāfiya p. 40](https://shamela.ws/book/122234/38)). Augmented patterns are regular ([Jāmiʿ 1/218](https://shamela.ws/book/3284/211)). Outside the three-letter verb the passive participle, the nouns of time and place and the mīmī maṣdar share one form and are told apart by context ([Shadhā p. 71](https://shamela.ws/book/11243/74)). **So the facts a learner must be asked for are few and known in advance; the rest can be said from them.**

### Four traditions name the same facts differently, and your course mixes two of them

The course stands in the English branch of the Dars-e-Niẓāmī line and lays the Hans Wehr conventions on top of it, so its learner knows a simple verb by a letter and a vowel symbol and an enhanced verb by a Roman numeral, never by «باب الإفعال». *Solving Tarkeeb*, which the narrative copies, uses the madrasa names; al-Jadwal, which the iʿrāb copies, uses the Arab-world names. The registry needs one neutral value per concept that can print any of these labels.

| Concept | Your course | Madrasa line | Arab-world books | Dictionaries and Western grammars |
|---|---|---|---|---|
| Root letters | "base letters", "non-base letters" (P1 p. 24) | فاء، عين، لام الكلمة (Treasures p. 13) | الميزان الصرفي (Shadhā p. 14) | "radical" |
| A cell of the paradigm | "conjugation #1 … #14" (P2 p. 33) | صيغة: واحد مذكر غائب … جمع متكلم (Treasures p. 27) | by the pronoun: للغائب، للمخاطب، للمتكلم ([Jāmiʿ 1/226](https://shamela.ws/book/3284/219)) | 3MS, 2D |
| Voice | "active / passive"; «المعروف / المجهول» in a pasted table (P3 p. 30) | معروف / مجهول (ST p. 35) | المبني للمعلوم / للمجهول | ACT / PASS |
| The six simple classes | "simple verb forms": نصر (ن)، ضرب (ض)، سمع (س)، فتح (ف)، كرم (ك)، حسب (ح), and the symbols (a), (u), (i) (P4 pp. 36–37) | أبواب by exemplar, in the order نصر، ضرب، فتح، سمع، كرم، حسب (Treasures pp. 85–89) | أبواب by pattern, with فرح and شرف as the fourth and fifth exemplars ([Shadhā pp. 21–24](https://shamela.ws/book/11243/18)) | the vowel after the verb, "fataḥa a" (P4 p. 39) |
| An augmented class | "enhanced verb form (IV)" with past, present and source-noun (P4 p. 38) | by maṣdar: باب الإفعال (ST p. 35) | by past pattern أَفْعَلَ, or by letter count, «الخماسي» (al-Jadwal on Q 2:2) | Form IV; fifteen forms in Wright §35 |
| Root classes | not taught yet; one remark, "weak middle radical" (P3 p. 48) | seven classes (Treasures p. 143) | two levels, صحيح and معتل ([Shadhā p. 19](https://shamela.ws/book/11243/16)) | strong and weak, with the hamzated among the weak (Wright §§82–83) |
| The noun by derivation | جامد / مصدر / مشتق (P1 p. 35) | the same three (Treasures p. 18) | جامد / مشتق, with the maṣdar inside جامد ([Shadhā p. 56](https://shamela.ws/book/11243/56)) | primitive / derivative (Wright §191) |

Several terms mean different things in the two sciences, and a registry whose ids are "stable forever" has to keep them apart from the first day. **ناقص** is a verb with a weak last root letter in ṣarf, a كان-type verb in naḥw, and in «ناقص التصرف» a verb lacking some tenses; the registry already uses `naqis` for the second sense in `attr/completeness`. **صحيح** includes the hamzated and doubled verb in the Arab tree and excludes them in the madrasa's seven. **جامد** is a frozen verb or an underived noun, and both senses already exist as value ids in `attr/conjugability` and `attr/derivation`. **مبني / بناء** is a pattern in ṣarf, a fixed ending in naḥw, and the voice in «المبني للمجهول». **ثلاثي / رباعي** counts root letters in one usage and all the letters of the past in another, and the rule «مضمومًا فى الرباعي» for the present prefix uses the second ([Shadhā p. 36](https://shamela.ws/book/11243/35)). **صيغة** is a pattern for al-Raḍī and one person-number-gender cell in the madrasa line. **لفظي**, of the feminine, means "not a real female" for Ibn al-Ḥājib and "carries a sign" for al-Ḥamalāwī ([Kāfiya p. 39](https://shamela.ws/book/122234/37); [Shadhā p. 73](https://shamela.ws/book/11243/76)). In English, the course's "imperfect verb" means الفعل الناقص (P3 p. 163) while Western books use the word for المضارع, so the app should not use it as a label at all.

The course has so far taught ṣarf as "the science of verb conjugation": fourteen numbered conjugations on فَعَلَ, past active, past passive, then present and future, and a dictionary tutorial with six simple and nine enhanced forms (P2 p. 2; P3 p. 14; P4 p. 2). It has not yet taught the imperative paradigm, the naṣb and jazm forms, weak verbs or the patterns of the derived nouns, and its own parsing exercises ask for sentence type, roles and translation only (P3 p. 156). The form of the word enters the parse one stage later, in ST, which says of itself that it is for a student "who has already studied both Nahw and Sarf at least to an intermediate level" (ST p. 4).

## 2. Where ṣarf touches tarkīb: seven small tables decide the sign

The muʿribūn agree on the sign and differ only in how much they say after it. Everything they say comes from a handful of closed tables, each keyed to a morphological fact about the word.

### Substitute signs belong to seven classes, and the class is what the books name

Ibn Hishām states the scheme: «علامات أصول وعلامات فروع … والعلامات الفروع منحصرة في سبعة أبواب خمسة في الأسماء واثنتان في الأفعال» ([Qaṭr p. 45][QN]).

| Class | رفع | نصب | جر | جزم | Said after the sign | Registry today |
|---|---|---|---|---|---|---|
| الاسم المفرد، جمع التكسير (منصرف) | الضمة | الفتحة | الكسرة | — | nothing | `attr/number`: `mufrad`, `jam_taksir` |
| ما لا ينصرف | الضمة | الفتحة | **الفتحة**; the kasra again with أل or as مضاف | — | «لأنه ممنوع من الصرف», sometimes with the cause | held twice: `attr/sarf`, `attr/niyaba` |
| جمع المؤنث السالم | الضمة | **الكسرة** | الكسرة | — | «لأنه جمع مؤنث سالم» | held twice: `attr/number`, `attr/niyaba` |
| المثنى | **الألف** | **الياء** | **الياء** | — | «لأنه مثنى» | held twice |
| جمع المذكر السالم | **الواو** | **الياء** | **الياء** | — | «لأنه جمع مذكر سالم» | held twice |
| الأسماء الخمسة | **الواو** | **الألف** | **الياء** | — | «لأنه من الأسماء الخمسة» | only in `attr/niyaba` |
| المضارع الصحيح الآخر | الضمة | الفتحة | — | السكون | nothing | no value |
| المضارع المعتل الآخر | ضمة مقدرة | فتحة: مقدرة على الألف، ظاهرة على الواو والياء | — | **حذف حرف العلة** | sometimes «لأنه فعل مضارع معتل الآخر» | only the sign, `attr/irab_sign:hadhf_harf_illa` |
| الأفعال الخمسة | **ثبوت النون** | **حذف النون** | — | **حذف النون** | «لأنه من الأفعال الخمسة» | value exists; the `verb` template has no slot for it |

Sources: [Qaṭr pp. 46–55][QN]; [Āj. pp. 6–9](https://shamela.ws/book/11371/3); the chart at NT p. 43; [Wāḍiḥ 1:125][WD] for the weak-ending present.

Beside each sound form stands a closed list of attached words, which take its signs without meeting its conditions, and the books name the attachment whole: «(العالمين) مضاف إليه مجرور وعلامة الجر الياء لأنه ملحق بجمع المذكر السالم» ([Jadwal 1:29](https://shamela.ws/book/22916/14), Q 1:2). To the dual belong كلا and كلتا when they are مضاف to a pronoun, and اثنان and اثنتان always ([Qaṭr p. 48][QN]). To the sound masculine plural belong أولو، عشرون to تسعون، أهلون، أرضون، سنون and its like، بنون، عالمون، عليون ([Qaṭr pp. 48–50][QN]; NT pp. 57–62). To the sound feminine plural belong أولات and names taken from such a plural, عرفات and أذرعات ([Jāmiʿ 2:24–25](https://shamela.ws/book/3284/243)). Membership can depend on the sentence: كلا before a visible noun is parsed as a maqṣūr with estimated vowels. The five nouns take their letters only when they are singular, not diminutive, and مضاف to something other than ياء المتكلم ([Qaṭr pp. 46–47][QN]).

**How much is said after the sign is a style, not a fact.** Ibn Qāsim writes the whole chain, «وعلامة رفعه الواو نيابة عن الضمة، لأنه جمع مذكر سالم» ([IQ p. 28](https://shamela.ws/book/7368/24)), and says «نيابة عن» 45 times in the 29 pages sampled. Darwīsh says it four times in 99 pages, each time where one vowel stands for another, as in «وعلامة نصبه الكسرة نيابة عن الفتحة لأنه جمع مؤنث سالم» ([Darwīsh 1:64](https://shamela.ws/book/2163/61)); al-Rājiḥī and *al-Naḥw al-Wāḍiḥ* have the same habit ([Rāj. pp. 22–23](https://shamela.ws/book/9976/15)). Al-Jadwal, the iʿrāb's main model, never says it in 486 sampled pages, and often gives the sign alone. The original sign follows from the state, so «نيابة عن X» never needs recording.

### Estimated signs follow the ending class, and the place is worded three ways

| Word | Estimated in | Visible in | Reason | Place, as worded |
|---|---|---|---|---|
| الاسم المقصور | رفع، نصب، جر | — | التعذر | «على الألف» (al-Jadwal, Ibn Qāsim); «على آخره» (NT p. 32) |
| الاسم المنقوص | رفع، جر | نصب | الثقل | «على الياء»; with tanwīn «على الياء المحذوفة» ([Rāj. p. 29](https://shamela.ws/book/9976/22)) |
| المضاف إلى ياء المتكلم | رفع، نصب، and جر for the majority | — | اشتغال المحل بحركة المناسبة | «على ما قبل ياء المتكلم» (NT p. 35) |
| المضارع المعتل بالألف | رفع، نصب | جزم, by deleting the letter | التعذر | «على الألف» ([Wāḍiḥ 1:172][WD]) |
| المضارع المعتل بالواو أو الياء | رفع | نصب | الثقل | «على الواو», «على الياء» ([IQ p. 24](https://shamela.ws/book/7368/20)) |

Sources: [Qaṭr p. 56][QN]; NT pp. 31–38; [Jāmiʿ 1:23–26](https://shamela.ws/book/3284/17). A deleted letter is named as deleted, with its cause: «(قاض) خبر أنت مرفوع، وعلامة الرفع الضمة المقدرة على الياء المحذوفة فهو اسم منقوص» ([Jadwal 8:394](https://shamela.ws/book/22916/3545)), and «على الألف المحذوفة لالتقاء الساكنين» for هدًى ([Darwīsh 1:88](https://shamela.ws/book/2163/85)). In al-Jadwal's sample «المقدرة على الألف» occurs 51 times, «على الياء» 39, «على ما قبل» 31 and «على آخره» never; *al-Naḥw al-Taṭbīqī* says «على آخره» throughout. Bināʾ is estimated with the same words: «(استوى) فعل ماض مبني على الفتح المقدر على الألف» ([Jadwal 1:97](https://shamela.ws/book/22916/82)). No book read gives the places as a list; the list in section 3 is collected from model iʿrābs.

### The diptote has twelve named cases, and only some books say which

| Group | Second cause | Examples | A muʿrib's wording |
|---|---|---|---|
| One cause stands for two | ألف التأنيث الممدودة | صحراء، علماء | |
| | ألف التأنيث المقصورة | سلمى، تقوى | |
| | صيغة منتهى الجموع | مساجد، مصابيح | «لامتناعه من الصرف فهو على صيغة منتهى الجموع» ([Jadwal 5:311](https://shamela.ws/book/22916/2196)) |
| العلمية with | التأنيث | فاطمة، مكة، حمزة | «وامتنع من التنوين للعلمية والتأنيث» ([Jadwal 7:67](https://shamela.ws/book/22916/2807)) |
| | العجمة | إبراهيم، يوسف | «ممنوع من الصرف للعلمية والعجمة» ([Jadwal 1:118](https://shamela.ws/book/22916/103)) |
| | وزن الفعل | أحمد، يزيد | «وهما: العلمية، ووزن الفعل» ([IQ p. 37](https://shamela.ws/book/7368/33)) |
| | التركيب المزجي | حضرموت، بعلبك | «العلمية والتركيب المزجي» ([IQ p. 37](https://shamela.ws/book/7368/33)) |
| | زيادة الألف والنون | عثمان، سليمان | |
| | العدل | عمر، مضر | |
| الوصفية with | وزن أفعل | أحمر، أفضل | «للوصفية ووزن أفعل» ([Jadwal 3:118](https://shamela.ws/book/22916/1106)) |
| | زيادة الألف والنون | غضبان، سكران | «والمانع الوصف، وزيادة الألف والنون» ([IQ p. 38](https://shamela.ws/book/7368/34)) |
| | العدل | مثنى، ثلاث، أُخَر | «ممنوع من الصرف، صفة معدولة» ([Jadwal 11:247](https://shamela.ws/book/22916/4500)) |

Sources: the chart of all twelve at NT p. 115; [Jāmiʿ 2:211–222](https://shamela.ws/book/3284/429), which adds a thirteenth for names, ألف الإلحاق, not seen in any iʿrāb; the nine ʿilal in [Qaṭr p. 312][QN]. The fatḥa is a result of word plus context: with أل or as مضاف the kasra returns ([Qaṭr p. 52][QN]) and the school book then says nothing about ṣarf (NT p. 113). A name made indefinite declines fully ([Kāfiya p. 13](https://shamela.ws/book/122234/11)). Most books stop at «لأنه ممنوع من الصرف»; Darwīsh gives the full chain, «وعلامة جره الفتحة نيابة عن الكسرة لأنه ممنوع من الصرف للعلمية والعجمة» ([Darwīsh 1:99](https://shamela.ws/book/2163/96)); and al-Jadwal alone flags a diptote where no sign is substituted: «(يوسف) فاعل مرفوع، وامتنع من التنوين للعلمية والعجمة» ([Jadwal 6:379](https://shamela.ws/book/22916/2675)).

### What a built word is built on is decided by its form

| Word | Form | Built on | Source |
|---|---|---|---|
| الماضي | nothing attached; or تاء التأنيث; or ألف الاثنين | الفتح, estimated on a final alif | [Qaṭr p. 26][QN]; [Jāmiʿ 2:162](https://shamela.ws/book/3284/380) |
| الماضي | ضمير رفع متحرك (تُ، نا، نَ) | السكون | [Rāj. p. 37](https://shamela.ws/book/9976/30) |
| الماضي | واو الجماعة | الضم; in خلَوا «الضم المقدر على الألف المحذوفة لالتقاء الساكنين» | [Jadwal 1:61](https://shamela.ws/book/22916/46) |
| الأمر | sound ending; or with نون النسوة | السكون | [Jāmiʿ 2:164](https://shamela.ws/book/3284/382) |
| الأمر | weak ending | حذف حرف العلة | [Jadwal 1:33](https://shamela.ws/book/22916/18) |
| الأمر | with ألف الاثنين، واو الجماعة or ياء المخاطبة | حذف النون | [Jadwal 1:59](https://shamela.ws/book/22916/44) |
| المضارع | with نون النسوة | السكون, and it keeps a محل | [Jāmiʿ 2:165](https://shamela.ws/book/3284/383) |
| المضارع | with a نون التوكيد that touches it | الفتح, and it keeps a محل | [Qaṭr p. 35][QN] |
| المنادى: مفرد علم، نكرة مقصودة | مفرد، جمع تكسير، جمع مؤنث سالم / مثنى / جمع مذكر سالم | الضم / الألف / الواو, في محل نصب | [Qaṭr p. 204][QN]; NT p. 442 |
| اسم لا النافية للجنس, not مضاف | مفرد، جمع تكسير / مثنى، جمع مذكر سالم / جمع مؤنث سالم | الفتح / الياء / الكسر | [Qaṭr p. 167][QN] |

The last two rows are rules named «يبنى على ما يرفع به» and «على ما ينصب به», and the registry stores those rule-names as values (`attr/bina_marker:ma_yurfa_bih`, `ma_yunsab_bih`). No model iʿrāb read uses them: each names the actual marker, «يا رجلان: منادى مبني على الألف في محل نصب» (NT p. 442). A model iʿrāb of a noun of لا in the dual was not found, so that row is the rule's wording, not a muʿrib's.

### Seven kinds of noun govern like a verb, on conditions that are morphological

Ibn Hishām's list is closed: «باب يعمل عمل فعله سبعة» ([Qaṭr pp. 255–256](https://shamela.ws/book/6970/231)).

| Governor | Governs | Condition | Source |
|---|---|---|---|
| اسم الفاعل with أل | a فاعل and a مفعول به | none | [Qaṭr pp. 269–270][QN] |
| اسم الفاعل without أل; صيغ المبالغة | the same | a present or future sense, and a support: نفي، استفهام، مخبر عنه or موصوف | [Qaṭr pp. 269–271][QN] |
| اسم المفعول | a نائب فاعل | as اسم الفاعل | [Jāmiʿ 3:282](https://shamela.ws/book/3284/832) |
| الصفة المشبهة | a فاعل; or a تمييز or شبيه بالمفعول به; or a مضاف إليه | its governed word never precedes it | [Qaṭr p. 277][QN] |
| اسم التفضيل | a hidden pronoun; never a مفعول به | a visible subject only in مسألة الكحل | [Qaṭr p. 282][QN] |
| المصدر, also الميمي; اسم المصدر rarely | a فاعل, often as its مضاف إليه, and a مفعول به | a verb with أن or ما can replace it; not مصغر, not described before it governs | [Qaṭr p. 260][QN]; [Jāmiʿ 3:279](https://shamela.ws/book/3284/829) |
| اسم الفعل | what its verb governs | it never follows its governed word | [Qaṭr pp. 255–257][QN] |

The nouns of time, place and instrument are derived but do not act. The muʿribūn mark the result on the *governed* word by naming its governor's class: «(خليفة) مفعول به لاسم الفاعل جاعل، منصوب» ([Jadwal 1:99](https://shamela.ws/book/22916/84)) and «(العجل) مفعول به للمصدر اتخاذ» ([Jadwal 1:135](https://shamela.ws/book/22916/120)). The registry hides that class on the governor's own line, rightly, but has no way to say it on the governed word's line. A participle joined to its object makes a false iḍāfa, which leaves the مضاف indefinite ([Jāmiʿ 3:208](https://shamela.ws/book/3284/759)); the registry's note that iḍāfa "inherits from the mudaf ilayh" is wrong for that case unless `qual/idafa_lafziyya` is read.

### Agreement is graded واجب, جائز or ممتنع, and reads four facts

| Pair | Rule | Grade | Fact it reads | Source |
|---|---|---|---|---|
| Verb before a dual or plural subject | the verb stays singular | واجب | number | [Jāmiʿ 2:239](https://shamela.ws/book/3284/456) |
| Verb next to a visible, truly feminine subject | feminine verb | واجب | gender, حقيقي | [Jāmiʿ 2:241](https://shamela.ws/book/3284/458) |
| Verb with a figuratively feminine subject, a broken plural or an اسم جمع | either | جائز | مجازي; number class | [Jāmiʿ 2:241–243](https://shamela.ws/book/3284/458) |
| Feminine verb with a sound masculine plural | not allowed; the Kufans allow it | ممتنع | number class | [IA 2:94][IA] |
| نعت حقيقي | case, definiteness, gender, number | واجب | all four | [IA 3:192–194][IA] |
| نعت سببي | case and definiteness only | واجب | — | [Jāmiʿ 3:224](https://shamela.ws/book/3284/775) |
| نعت of a plural of non-rational things | plural, or feminine singular | جائز | عاقل / غير عاقل | [Jāmiʿ 3:225–226](https://shamela.ws/book/3284/776) |
| خبر مفرد with its مبتدأ | number and gender | واجب | number, gender | [Jāmiʿ 2:259](https://shamela.ws/book/3284/476) |
| Numbers 3–9 with the counted noun | gender reversed against the *singular* of the counted noun, which is plural and مجرور | واجب | gender of the singular | [Qaṭr p. 310][QN]; NT p. 496 |
| اسم التفضيل | bare, or مضاف to a نكرة: no agreement; with أل: full; مضاف to a معرفة: either | — | definiteness | [Jāmiʿ 1:196–198](https://shamela.ws/book/3284/189) |

A treebank study shows why the missing facts matter. With visible suffixes and plain matching only **66.7%** of noun-adjective, verb-subject and number-noun pairs count as agreeing; with functional gender and number, rationality and the real rules **93.6%** do, and 95.7% after rationality labels were corrected, and about 30% of what remains is figures of speech and special rules ([Alkuhlani and Habash 2011](https://aclanthology.org/P11-2062.pdf)). The registry has `attr/gender` with an unread `sub` for حقيقي and مجازي, and no value for عاقل. The rule that a حال agrees with its owner was not found on any page read and is **unverified**.

### What a parser says about the form depends on the book

| Book | On the word's line | Beside the parse |
|---|---|---|
| Your course | «فعل» and the role, nothing more (P3 pp. 134, 154) | — |
| *Solving Tarkeeb* | Verb: tense, voice, the bāb if augmented, the ṣīgha, then the pronoun inside it: «فِعْلٌ مُضَارِعٌ مَعْرُوْفٌ … on بَابُ الْإِفْعَالِ, in the word form of اَلْوَاحِدُ الْمُذَكَّرُ الْغَائِبُ» (ST p. 35). Derived noun: «Word form of إِسْمُ الْفَاعِلِ» (ST p. 10) | no root and no wazn for any word |
| al-Jadwal | the class only as the reason for a sign | a «الصرف» block per verse: kind, source verb with its bāb, wazn, and any iʿlāl with «أصله»: «(مالك) اسم فاعل من ملك يملك … باب ضرب وزنه فاعل» (on Q 1:4, tafsir.app) |

ST names a bāb on only 7 of its verb lines against 75 ṣīgha glosses (the researcher's count over the English text layer), and al-Jadwal treats only the words that have something to say: of 178 «الصرف» blocks sampled, 110 open with جمع, 82 with مصدر and 75 with «فيه إعلال». The form matters to the parse at three points: the ṣīgha fixes the hidden pronoun (ST p. 35), the voice fixes the role of what follows (P3 p. 160), and the kind of derived noun licenses what attaches to it (ST pp. 10, 46).

Read together, the seven tables say one thing. **The registry records the result (sign, reason of estimation, substitute class) where the books reason from the class of the word to the result.** Recording the class once lets the sign, «نيابة عن», the reason and most of the place be said or checked from it, with the learner still the one who entered the class.

## 3. Registry proposal: a thin morphology layer over the leaf

Three rules shape the proposal, and each comes from something already standing in the repo. First, a morphological fact is a feature of a leaf, or of the lexeme the leaf names, and never a structure inside the word. I4 lets concatenative pieces be segments (أل, an attached pronoun, تاء التأنيث) and nothing else, I3 forbids a second parent, and the scale itself confirms it: a pattern is a mapping over the whole word. Second, the registry holds the tables, and they only word and check what the learner chose, which is the contract `particles.yaml` states for itself ("the list never classifies a word: it only words a choice the learner already made") and `particleOf` enforces (`packages/core/src/registry/index.ts` L253–260). Third, the document stays self-contained: the two projections are functions of the document and its view, and a starting analysis is shared between learners, so every fact the iʿrāb says or an advisory checks must sit on the leaf. A lexicon is where a lexeme's facts are kept once, and from where the learner applies them.

### Two shapes compared; build the second in the order that starts as the first

| | Shape A: features on the leaf only | Shape B: a morphology layer with a link to a lexicon |
|---|---|---|
| A token's facts (number class, sign, place, ṣīgha, voice) | leaf `attrs` | leaf `attrs`, the same |
| A lexeme's facts (root, bāb, wazn, gender, rationality, default transitivity, diptote cause, ending class) | typed again on every occurrence | kept once on a lexicon entry; applied to a leaf by the learner's own action, after which the leaf is free to differ |
| Registry | more attributes and values | the same, plus two kinds that hold tables: `decl/` (new), and `bab/` with `wazn/` (new) |
| Document schema | no change: `AttrMap` is open and I1 checks only attribute keys | no change while the link is by key: `attr/lemma` and `attr/root` in the document, `vocab_occurrences` in the database as today |
| Vocab bank | stays a separate notebook; SPEC §6's "shared with the verb bank" stays unbuilt | becomes the lexicon; its verb entry is already a principal-parts line |
| Checks across occurrences | none | "this word differs from its entry", as information |
| Books | every word's morphology written into each starting analysis | a per-book lexicon file beside the starting analyses |
| Standing rules | untouched | untouched for the learner's own bank; a shared lexicon needs a ruling (section 4) |
| Weakness | lexical facts drift between occurrences; nothing joins the bank | more parts; a review step if the lexicon is shared |

**Recommendation: Shape B, staged so that its first two stages are exactly Shape A.** The tradition already splits the two levels: the ṣarf ṣaghīr is a lemma card («نَصَرَ يَنْصُرُ نَصْرًا فَهُوَ نَاصِرٌ …», Treasures p. 85), and al-Jadwal keeps root, bāb and wazn in a block of their own. Every computational model does the same, and the study that collected functional gender, number and rationality did it per lemma and out of context, which cut about 197,000 token decisions to 15,720 lemmas, at about 675 words or lemmas an hour ([Alkuhlani and Habash 2011](https://aclanthology.org/P11-2062.pdf)). And the bank's verb entry (past, present, maṣdars, pattern or form) already holds most of what a conjugator, Wiktionary's verb head and a functional-morphology lexicon each take as input; transitivity is the field it lacks. Shape A alone would leave that connection unbuilt and make a learner retype a root on every occurrence.

### Concept by concept: where it goes, what it retires, what need not be recorded

| Concept (the books' name) | Home | Existing ids it uses | Duplicate it retires | Derivable, so not recorded | New |
|---|---|---|---|---|---|
| Number class with its attached forms (العدد، الملحق) | values on `attr/number` | `attr/number` | `attr/niyaba`: `muthanna`, `jam_mudhakkar_salim`, `jam_muannath_salim` | «لأنه مثنى» after a substitute sign | values `mulhaq_bil_muthanna`, `mulhaq_bi_jam_mudhakkar`, `mulhaq_bi_jam_muannath`, `ism_jins_jami` (all new) |
| Ṣarf class and its cause (المانع من الصرف) | `attr/sarf`, and a new attribute with a value tree in three groups (one cause; العلمية with; الوصفية with), so illegal pairs cannot be chosen | `attr/sarf`; `cx/murakkab_mazji` | `attr/niyaba:mamnu_min_sarf` | the fatḥa in jarr, and its absence with `attr/definiteness:bi_al` or as `role/mudaf` | `attr/mani_sarf` (new) |
| The five nouns | a lexical group, set on the leaf through the existing open `attr/lexgroup` | `attr/lexgroup`, `pred/filler_lexgroup` | `attr/niyaba:asma_khamsa` | whether the three conditions hold (from number and `role/mudaf`) | `lex/asma_khamsa` (new) |
| The five verbs | derived | `class/fiil_mudari`, `attr/person`, `attr/gender`, `attr/number`, or a split-off `class/damir_muttasil` | `attr/niyaba:af_al_khamsa` | wholly: «كل فعل مضارع اتصل بآخره ضمير تثنية أو واو جمع، أو ياء المؤنثة المخاطبة» ([Jāmiʿ 1/22](https://shamela.ws/book/3284/16)) | none |
| Ending class (صحيح الآخر، معتل الآخر) | a new leaf attribute: صحيح، مقصور، منقوص، ممدود for nouns; معتل بالألف، بالواو، بالياء for the مضارع | `attr/inflection_kind`, `attr/taqdir_reason` stay | the notes on `taadhdhur` and `thiqal` that stand in for it | the reason of estimation; ظاهر or مقدر per state; the base place | `attr/ending` (new) |
| Place of the sign | a new leaf attribute, the TODO at `docs/decisions.md` L1014–1019, with the deleted-letter forms the books add | `attr/irab_sign`, `attr/bina_marker` | none | the base place, offered from the ending class | `attr/sign_place` (new); `attr/hadhf_reason` (new, open) |
| Declension classes (أنواع المعربات) | a new registry kind: one row per class with its sign in each state, its formula, its conditions and members, and a `when` written with existing predicates | `attr/irab_sign`, `attr/inflection_state`, `pred/filler_attr`, `pred/filler_class` | `attr/niyaba` as an entered fact: mark it `deprecated`, keep reading it | «نيابة عن X» from the state; a leaf's class from the rows' `when` | kind `decl/` (new) in `declensions.yaml` (new) |
| What a vocative or a noun of لا is built on | values on `attr/bina_marker` | `role/munada`, `role/ism_la`, `attr/bina_marker` | `ma_yurfa_bih` and `ma_yunsab_bih` as recorded values; keep them as the label when the number class is unknown | the marker, from the number class | values `alif`, `waw`, `ya` (new) |
| Ṣīgha, the fourteen cells | a field on the existing derived attribute | `attr/sigha`, `attr/person`, `attr/gender`, `attr/number` | none | already derived | field `cells` (new): course number, pronoun, the names of each tradition |
| Tense | the class | `class/fiil_madi`, `class/fiil_mudari`, `class/fiil_amr` | `attr/tense`: deprecate, `replacedBy` the class | — | none |
| Voice | unchanged | `attr/voice`; `pred/governor_attr`, which is declared and never evaluated | none | the passive shape | `alt` labels; a lexeme flag for verbs that exist only in passive form (عُنِيَ) |
| Verb class (الباب) | a new registry kind; `attr/verb_form` holds its ids instead of an open string | `attr/verb_form`; `packages/core/src/vocab/patterns.json` | the bank's `simplePattern` 1–6 and `complexForm` 2–10 as numbers | present-prefix vowel, hamza type, passive shape, مجرد or مزيد, letter count | kind `bab/` (new) in `patterns.yaml` (new) |
| Root and its class | `attr/root` as a list of letters | `attr/root` | none | صحيح or معتل and its sub-class, from the letters | `attr/root_class` (new; derived; labels only) |
| Noun pattern (الوزن) | an open leaf attribute now; a registry list later | — | none | the participles of augmented verbs, which al-Jadwal states by rule from the مضارع, not by wazn | `attr/wazn` (new); kind `wazn/` (new) |
| Derived-noun kind; جامد and مشتق | the classes; two fields on a class | `class/ism_fail`, `class/ism_maful`, `class/sifa_mushabbaha`, `class/sighat_mubalagha`, `class/ism_tafdil`, `class/ism_zaman_makan`, `class/ism_ala`, `class/masdar`, `class/masdar_mimi`, `class/ism_masdar`; `role/amil_wasf`; `cx/ism_amil` | `attr/derivation` as an entered fact; keep it as an override | جامد or مشتق, from the class | fields `derivation`, `acts` (new); later `class/masdar_sinai`, `class/masdar_marra`, `class/masdar_haya`, `class/ism_mansub` (new) |
| Gender, its kind; rationality | leaf attributes, lexical by nature | `attr/gender` | the untyped `sub` on `attr/gender` | — | `attr/gender_kind` (new): حقيقي، مجازي; `attr/aql` (new): عاقل، غير عاقل |
| Transitivity, conjugability, completeness | per use on the leaf, with a default on the lexicon entry | `attr/transitivity`, `attr/conjugability`, `attr/completeness`; `lex/zanna`, `lex/alama_ara`, `lex/kana`, `lex/kada`; `role/fiil_naqis` | `attr/completeness`, which follows from `role/fiil_naqis` and is a fact about a use, not a word | — | values `mutaaddi_bi_harf`, `naqis_al_tasarruf` (new) |
| Definiteness | unchanged | `attr/definiteness`; `qual/idafa_lafziyya` | the kinds of معرفة repeated by `class/damir`, `class/alam`, `class/ism_ishara`, `class/ism_mawsul` | the kind of معرفة, from the class; the four states of اسم التفضيل | field `definiteness` on a class (new) |
| The attached subject pronouns by name | a second lexicon in the `particles.yaml` style: form, required class and role, name | `class/damir_muttasil`, `class/ta_tanith`; `attr/bina_reason`: `waw_jamaa`, `nun_niswa`, `damir_raf_mutaharrik` | none | — | `pronouns.yaml` (new; entries without ids, as in `particles.yaml`) |
| Sound change («فيه إعلال … أصله …») | open leaf attributes, read only by the «الصرف» block | `Segment.restored` | none | — | `attr/ilal` (new, open); `attr/asl` (new, open) |
| The lexeme a leaf names | the leaf, by key | `attr/lemma`, `attr/root`; `vocab_occurrences` | none | — | none |

Five recorded facts carry almost all the weight, because the books say none of them can be read off another: the ending class, whether the last letter is deleted and why, membership of an attached class, the diptote's cause, and the class of a form that several derived nouns share. `role/amil_wasf` needs one correction: it accepts `class/masdar` and so, through the parent, `class/masdar_mimi`, but not `class/ism_masdar`, which al-Ghalāyīnī says governs like the maṣdar though rarely ([Jāmiʿ 3:279](https://shamela.ws/book/3284/829)).

### The two new kinds are tables in the `particles.yaml` manner

A declension row names what the learner already recorded and lists what follows from it. The sketch uses only predicates that exist.

```yaml
# docs/tarkib-spec/registry/declensions.yaml  (new file; every decl/ id is new)
declensions:
  - id: decl/muthanna
    ar: المثنى
    when: {pred: pred/filler_attr, attr: attr/number, value: muthanna}
    signs: {rafa: alif, nasb: ya, jarr: ya}        # values of attr/irab_sign
    formula: مثنى                                    # «لأنه مثنى»
    sources: [src/qatr]
  - id: decl/mulhaq_bi_jam_mudhakkar
    ar: الملحق بجمع المذكر السالم
    like: decl/jam_mudhakkar_salim
    when: {pred: pred/filler_attr, attr: attr/number, value: mulhaq_bi_jam_mudhakkar}
    members: [أولو, عشرون, أهلون, أرضون, سنون, بنون, عالمون, عليون]
  - id: decl/mamnu_min_sarf
    ar: ما لا ينصرف
    when: {pred: pred/filler_attr, attr: attr/sarf, value: mamnu}
    signs: {rafa: damma, nasb: fatha, jarr: fatha}
    unless: "with أل, or as مضاف, the kasra returns (Qaṭr p. 52)"
estimates:                                           # keyed by attr/ending (new)
  - ending: manqus
    muqaddar: [rafa, jarr]
    reason: thiqal                                   # a value of attr/taqdir_reason
    place: ya
```

Thirteen rows cover the tradition's whole list: the seven substitute classes, their three attached classes, and the three that take the original signs. The iʿrāb then says «لأنه …» only when the recorded sign is not the original sign of the recorded state, which is the books' own practice. `pred/filler_attr` compares values exactly (`packages/core/src/advise/compat.ts` L172–178), so an attached class is its own row with `like`, not a child value that needs ancestry.

A bāb row is a line of principal parts. Simple classes are keyed by their vowel pair, because any number is unsafe: `patterns.json` numbers فتح 3 and سمع 4, the madrasa order, while your course lists سمع before فتح (P4 p. 36), and Marāḥ starts from ضرب ([Marāḥ p. 17](https://shamela.ws/book/23140/16)).

```yaml
# docs/tarkib-spec/registry/patterns.yaml  (new file; every bab/ id is new)
abwab:
  - id: bab/a_u
    ar: نَصَرَ يَنْصُرُ (ن)
    en: simple verb form (ن), group (u)
    past: فَعَلَ
    present: يَفْعُلُ
    alt: [{ar: باب نصر, school: school/tarkib}, {ar: الباب الأول فَعَلَ يَفْعُل}]
  - id: bab/form_4
    ar: أَفْعَلَ يُفْعِلُ إِفْعَالٌ
    en: enhanced verb form (IV)
    past: أَفْعَلَ
    present: يُفْعِلُ
    masdar: إِفْعَال
    alt: [{ar: باب الإفعال, school: school/tarkib}]
```

The stable core is small: six simple classes, فَعْلَلَ, the twelve augmented three-letter patterns and three augmented four-letter ones. The attached patterns, whose lists differ between Shadhā, Jāmiʿ and the Shāfiya, can wait and carry `verify: true`. Making the class optional also removes a default the learner never chose: a new verb entry today "starts at باب 1 because the schema needs one" (`docs/decisions.md` L129–132).

### What the document schema needs: nothing now, one convention, two guards

No stage needs a schema bump. New `attr/…` keys pass I8 as they are, `DOC_SCHEMA` stays `tarkib-analysis@0.2`, and "Use this entry" is a batch of the existing `attr.set` op (`packages/core/src/ops/ops.ts` L565–581), so it has an inverse. The convention is that the stem leaf carries the word's morphology and each clitic leaf carries its own class; a word object, and with it `@0.3`, is needed only if you later want one home for a word split into several segments. The two guards are value validation and stale attributes. Values are never validated today (`packages/core/src/model/integrity.ts` L79 checks keys only); values that are registry ids (`lex/…`, and `bab/…` (new)) should resolve or be `user/…` under I1, and closed local values should raise a leaf advisory, not an integrity error, so that no saved document becomes invalid. And `setTypeOp` (`packages/core/src/ops/edit.ts` L85–93) keeps a verb's attributes when the type changes to a noun; with an `applies_to` field on each attribute it can drop what no longer applies. Old documents keep working: the projections read `attr/niyaba` and `attr/tense` where the new facts are absent, and nothing writes them any more.

### Labels: your course first, the other traditions as tagged alternatives

The standing ruling already says that where one label must be chosen, the ARAB1 course decides (`docs/decisions.md` L319–321), and that the iʿrāb keeps its classical wording. Morphology needs that ruling applied to three surfaces. The interface shows the course's terms: "#3 · They (M3+)", نَصَرَ (ن), "(IV)", "source-noun (masdar)". The narrative keeps ST's, which the registry tags `school/tarkib`: «اَلْجَمْعُ الْمُذَكَّرُ الْغَائِبُ», «بَابُ الْإِفْعَالِ», «مَعْرُوْفٌ». The iʿrāb keeps the Arab-world wording through the `terms` overrides that `projections.yaml` already has: «مبني للمجهول», «باب نصر». Each entry therefore carries the course's label as primary and the others in `alt[]` with a school, which is what `alt` is for. Where two traditions cut the facts differently the ids follow the finer cut and the coarser label becomes an alias: `salim` for the leaf and `sahih` for its parent, with the madrasa's صحيح as an `alt` on `salim`; one `class/ism_zaman_makan`, which matches the madrasa's «اسم الظرف», with two Arab-world labels.

### Order of work

| Stage | Work | Main files | What it buys |
|---|---|---|---|
| 0 | Housekeeping the audits found: a typed home for حقيقي / مجازي; `setTypeOp` drops attributes that no longer apply; stale counts in SPEC (L38 "11 YAML files", L241 "76 classes", L710 "15" sources) | `docs/tarkib-spec/registry/attributes.yaml`; `packages/core/src/ops/edit.ts`; `docs/tarkib-spec/SPEC.md` | a clean base |
| 1 | The sign layer: `declensions.yaml` (new); the ملحق values; `attr/ending`, `attr/sign_place`, `attr/mani_sarf` (new); `lex/asma_khamsa` (new); template slots for «نيابة عن», the cause, the place, and a verb's class; `attr/niyaba` deprecated and still read | registry YAML; `packages/core/scripts/build-registry.ts`; `packages/core/src/registry/index.ts` (`Compiled`, `termKinds` L263–275); `docs/tarkib-spec/schema/registry.ts`; `docs/tarkib-spec/tools/validate.py`; `packages/core/src/project/irab.ts`; `packages/core/test/registry.test.ts` L44; `packages/core/test/corpus/` | closes the TODO at `docs/decisions.md` L1014–1019 and the corpus gaps it names; al-Jadwal's «ملحق» and «للعلمية والعجمة» lines become sayable |
| 2 | Entry and checks: Inspector fields driven by the registry (`applies_to`, `group`); the ṣīgha picker; leaf advisories for consistency; the sign suggestion behind the existing switch; `pred/governor_attr` evaluated | `apps/web/src/editor/Inspector.tsx`; `packages/core/src/advise/advisories.ts`, `compat.ts` | morphology can be entered and is cross-checked |
| 3 | Verb classes: `patterns.yaml` (new) promoted from `patterns.json`; `attr/verb_form` takes `bab/` ids (new); `attr/tense` deprecated; the narrative names the bāb; tables on ف ع ل; the Ṣarf view of the Grammar map | `packages/core/src/vocab/`; `packages/core/src/schema/vocab.ts`; `packages/db/src/schema.ts` with a migration; `packages/core/src/project/narrative.ts`; `packages/core/src/grammar-graph/` | Part 4 of the course (six simple, nine enhanced forms) is in the registry |
| 4 | The lexicon link: bank entries grow (class, gender, rationality, ṣarf and cause, ending, transitivity; noun roots of five letters); "Use this entry"; `attr/root`, `attr/lemma`, `attr/wazn` (new) in the Inspector; the «الصرف» block | `apps/web/src/editor/NotesCard.tsx`; `apps/web/src/vocab/forms.tsx`; `apps/api/src/routes/vocab.ts`; `projections.yaml` | SPEC §6's "shared with the verb bank" is true |
| 5 | Agreement, transitivity and government: `attr/aql`, `attr/gender_kind` (new); `acts` on classes; a governed word names its governor's class | `packages/core/src/advise/`; `roles.yaml`; `projections.yaml` | the two advisories SPEC §14 lists and nobody built |
| 6 | Each on its own decision: a per-book or shared lexicon; `wazn/` (new) for broken plurals and maṣdars; tables on a real root; morphology in books | `data/books/`; `packages/core/src/books/format.ts` | — |

Stages 1 and 3 each change a decided default (`attr/niyaba`, then `attr/tense`), so each needs its line in `docs/decisions.md` under rule 8. A new kind touches about ten places, of which the stage 1 row names the main ones; the one easiest to miss is `termKinds`, without which I1 rejects references to the kind and the projection-terms test fails.

## 4. App uses: two ways to build each, and the one to pick

Every option below is weighed against the same three standing rules. SPEC L60 puts automatic morphological analysis out of scope. SPEC L835 says "The tool never infers a feature to complete a check." And the ruling of 2026-11-22 (`docs/decisions.md` L126–132) says the Notes card fills in only the word as written, and "the learner types root, pattern and the rest." One distinction does most of the work: **wording or checking a fact the learner recorded is inside all three rules; proposing a fact about a word the learner has not described is not.**

### Entering morphology: registry-driven Inspector fields first, a step in the flow as an option

| | What it is | Trade-offs | Rules |
|---|---|---|---|
| A. Grouped Inspector fields | Three groups, «الإعراب» (state, sign, place, reason), «الصرف» (number class, ṣarf and cause, ending, ṣīgha, voice, bāb) and «المعجم» (root, lemma, wazn, gender, rationality, transitivity), each field shown only for the classes it `applies_to`. Replaces the hard-coded `LEAF_ATTRS` (`apps/web/src/editor/Inspector.tsx` L50–67), which SPEC §12.6 already asks to be registry-driven | Out of the hot path, so nothing slows a learner who works at role level; today `root`, `lemma`, `verb_form` and `derivation` cannot be entered anywhere. Slower per word and easy to overlook | Inside: pure entry |
| B. A form step in the labelling flow | After the type key (`apps/web/src/editor/label/TypeStep.tsx`): for a فعل, tense, then one of fourteen cells laid out as the course's table, then voice; for an اسم, the kind (جامد، مصدر، or which مشتق), then the number class. One key skips it, and it never counts towards `progress` | Keyboard entry is the fast path in the one tool that measured it (8.3–9.3 seconds a morpheme by keyboard, [Wasim](https://eprints.whiterose.ac.uk/127399/8/868.pdf)), and the order is ST's. But the course's own parsing question asks for roles only (P3 p. 156), so this is the ST stage; and the cells that look alike in the present (#4 and #7; #5, #8 and #11, P4 p. 28) mean the picker must never pre-select | Inside: pure entry |

Recommendation: A in stage 2, with the ṣīgha picker as a shared component; B later behind a setting. The class-gated list is the device both Wasim and the CALIMA-Star generator use: "Only the subset of morphological features that is compatible with segment's POS tag is shown."

### Number class, sign and cause: check afterwards by default, suggest behind the switch

| | What it is | Trade-offs | Rules |
|---|---|---|---|
| A. Suggest | Once the number class (or ṣarf class, or ending) and the state are recorded, the Inspector offers the sign and place from `declensions.yaml` (new), in the manner of `orderSuggestion` (`packages/core/src/advise/compat.ts` L317–350), behind `tarkeeb.suggestions`, which is off by default | Fast; it can be wrong only about the exceptions the table lists (a diptote with أل or as مضاف; كلا before a noun; the five nouns' conditions). The learner can click without reasoning | Inside, provided it is offered and never applied: it is a consequence of facts the learner entered, and accepting it is the learner's action, so SPEC L331 ("never fills an attribute the user did not enter") holds |
| B. Check afterwards | A leaf advisory when the recorded sign is not the table's sign for the recorded class and state; silent when anything is unknown; overridable like every advisory | The learner does the reasoning first, which is the exercise. It is the first advisory on a leaf (`advisories.ts` checks compositions only), and it speaks only after the fact | Squarely inside SPEC L835 |

Recommendation: B always on, A for those who switch suggestions on. Both stop asking for `attr/niyaba`: the «لأنه …» follows from what was recorded. Printed books get these labels wrong too (ST glosses الحاضر as "Third-Person" on p. 36 and "Second-Person" on p. 38), which is the argument for a check and against a silent default.

### Saying morphology in the generated text: al-Jadwal's split

| | What it is | Trade-offs |
|---|---|---|
| A. Everything on the word's line | Ibn Qāsim's chain, sign, «نيابة عن», class, cause, place, with the kind, bāb and wazn appended | One place to read. Lines grow long, and no book the iʿrāb follows puts a wazn on the iʿrāb line |
| B. The line says what decides the sign; a «الصرف» block says the rest | The line gains only the slots below. After the iʿrāb, one line for each word that has ṣarf data, built from slots the learner filled: kind, source verb with its bāb, wazn, sound change | The layout of the iʿrāb's own model book; ṣarf lines are optional and never a completion requirement. Needs a new projection, `proj/sarf_word` (new) |

Recommendation: B. Both are wording of recorded facts and inside the rules.

| Wording | Read from | Proposed default |
|---|---|---|
| «نيابة عن الكسرة» | `attr/inflection_state`, when the sign is not that state's original | where a vowel stands for a vowel, the habit of Darwīsh, al-Rājiḥī and *al-Naḥw al-Wāḍiḥ*; a style choice offers "always" (Ibn Qāsim) and "never" (al-Jadwal) |
| «لأنه ملحق بجمع المذكر السالم» | the ملحق value of `attr/number` | on |
| «… للعلمية والعجمة» | `attr/mani_sarf` (new) | on when recorded |
| «وامتنع من التنوين للعلمية والعجمة» in رفع and نصب | `attr/sarf:mamnu` with a cause and no substitute sign | off; al-Jadwal alone writes it |
| «المقدرة على الألف», «على الياء المحذوفة» | `attr/sign_place` (new) | on when recorded |
| «لأنه اسم مقصور», «فهو اسم منقوص» | `attr/ending` (new) | off; Ibn Qāsim and al-Jadwal only |
| «لأنه من الأفعال الخمسة» on a verb | the ṣīgha; the `verb` template gains the slot | on |
| «مفعول به لاسم الفاعل» | the governor's class, reached through `role/amil_wasf` or a drawn `rel/amil` | on |
| Narrative: "on بَابُ الْإِفْعَالِ" | `attr/verb_form` naming a `bab/` id (new) | augmented verbs only, as ST does |
| Narrative: "Word form of اسم الفاعل" | the class; said today | on |

### Vocab bank and leaf: the learner's bank is the lexicon now; a shared one later

| | What it is | Trade-offs | Rules |
|---|---|---|---|
| A. The bank as the lexicon | Two explicit actions on the Notes card. "Use this entry" applies the linked entry's lexical attributes to the leaf as one undoable step. "Save to bank" drafts an entry from attributes already recorded on the leaf. A word that differs from its entry gets an info advisory | No outside data; each lexeme typed once; the entry is the learner's own, so its mistakes travel with it | "Use this entry" is inside: the learner's own facts, the learner's own action. "Save to bank" guesses nothing, but the 2026-11-22 ruling as written fills in "only the word itself", so it **needs that ruling clarified** |
| B. A shared lexicon | A file compiled with the registry, or a table without `user_id` seeded as books are, keyed by lemma and root through `searchKey`. The learner types or picks a lemma or root; matching entries are listed; the learner picks one and applies it. Entries come from reviewed bank entries or are written per book; Camel Morph or a filtered Wiktionary extract could seed it at build time (section 5) | Covers the texts being taught and catches a learner's mistakes; needs a reviewer, since in the Quranic corpus it was review, not the first pass, that took accuracy from 77.2% to 98.7% ([Dukes, Atwell and Habash 2013](https://eprints.whiterose.ac.uk/id/eprint/81650/1/SupervisedCollaborationSyntacticAnnotation.pdf)); homographs return several entries | Inside SPEC L60 only while it is gated as `particleOf` is: it must never look up an unlabelled written word by stripping affixes, which is analysis under another name. Because it offers facts the learner did not type, it **needs the 2026-11-22 ruling revisited**, or confirmed not to cover a lookup the learner asks for |

Recommendation: A in stage 4; B per book, later, with a named reviewer. A live analyser is a third route and the only one to candidates for any word, and it is **outside SPEC L60 as it stands**: it would need the scope line moved and a Python service beside the Node API. The numbers argue against it for a learner. Pre-filled analyses matched the annotator's final choice 69–74% of the time in [MADARi](https://ar5iv.labs.arxiv.org/html/1808.08392), a rate at which a default is wrong for about one word in four, and a learner is less able than a trained annotator to notice.

### Advisories: tables in the registry for one word, a short hand-written set for pairs

| Family | Solution A | Solution B | Pick |
|---|---|---|---|
| Consistency on one word | Read `declensions.yaml` (new): sign against class and state; ظاهر or مقدر and the reason against the ending class; the built-on marker against the attached pronoun or the number class | Declare `applies_to` on each attribute and flag any attribute that does not fit the class (a tense on a noun) | Both; A is the substance, B is cheap and catches what `setTypeOp` leaves behind |
| Agreement | The full graded rules of section 2: warn on واجب and ممتنع, inform on جائز with the better choice the book names | Three checks only, each silent unless every feature is recorded: نعت حقيقي in four things, خبر مفرد in number and gender, the verb singular before its subject | B first, growing into A once `attr/aql` and `attr/gender_kind` (new) exist; the 4–6% residue in the treebank study is the reason it stays an advisory with an override |
| Transitivity | Count objects against `attr/transitivity` on the verb leaf, as SPEC L390 promises | Information from the bāb alone: فَعُلَ, انفعل and افعلّ are always intransitive ([Shadhā pp. 23, 32, 33](https://shamela.ws/book/11243/20)) | A where the leaf has the value; B as information. Transitivity shifts by use (التضمين), so neither may block |
| Government of derived nouns | Rank `role/amil_wasf` for the classes that act, add `class/ism_masdar`, and flag the one clean ممتنع: an اسم تفضيل with a مفعول به. The conditions on a participle without أل need its tense sense, which cannot be recorded, so they are information at most | Say it, do not check it: the governed word's line names its governor's class | B first (it is wording); A's two checks after |

All of these read recorded features and stay silent otherwise, so all are inside SPEC L835. Evaluating `pred/governor_attr` makes `role/naib_fail`'s existing condition on `attr/voice` work at last, and the passive-only verbs (عُنِيَ, whose noun is a فاعل, [Shadhā p. 42](https://shamela.ws/book/11243/41)) are why it needs the lexeme flag.

### The Grammar map: a separate Ṣarf view

| | What it is | Trade-offs |
|---|---|---|
| A. New node kinds in the present map | Extend `GraphNodeKind` (`packages/core/src/grammar-graph/model.ts` L38) with declension-class and bāb nodes hung from the class nodes, behind a fold | One map. But the present map is syntax (construction, role, filler) and is already dense; morphology is a different graph, from class to feature to sign |
| B. A separate view | A new `GraphView` variant: فعل to six simple and nine enhanced forms; اسم to جامد, مصدر, مشتق, as the course draws it (P1 p. 35); the declension classes with their signs. Class nodes link across, since a node can already point at another view | Each map stays readable; one more view to lay out, and one more `--only` target for `npm run graph` |

Recommendation: B, in stage 3. Nothing here touches the rules.

### Books carrying morphology: starting analyses, with a lexicon file per book

| | What it is | Trade-offs |
|---|---|---|
| A. A per-word field | A `words` list on `SentenceEntry` (`packages/core/src/books/format.ts` L31–57) | Light to write by hand. The object is strict, so the format, its JSON Schema and the seed all change, and a second place for word facts appears beside the analysis |
| B. Starting analyses | Leaf attributes inside the starting document, the route that exists (`packages/db/src/books.ts`) | No format change; the facts sit where the projections read them. Heavier to author, which a per-book lexicon file eases |

Recommendation: B. A book's morphology is its author's content, not the app's inference, so the rules are untouched; but morphology made by a machine offline, as story 1 of Qiṣaṣ was made by the AI pipeline, must be marked unreviewed until a person has read it.

### Conjugation tables from the bank: on ف ع ل first

| | What it is | Trade-offs | Rules |
|---|---|---|---|
| A. A table on ف ع ل | For the entry's bāb, tense and voice, the fourteen cells from `patterns.yaml` (new), with the learner's cell marked | Always correct for the word in hand, and exactly what the course has drilled; it does not show the real word | Inside |
| B. A table on the real root | Generated from the entry's past, present and bāb, for سالم roots only; a weak, doubled or hamzated root falls back to A | Shows the word itself. A wrong generated form is worse than none, the course has taught sound verbs only, and the full weak paradigms were not read (section 6) | Generation, not analysis, and only from parts the learner supplied, which is the rule Qutrub follows by asking for the middle vowel it cannot know. SPEC L60 does not name generation; **ask for a ruling** before building |

Recommendation: A in stage 3. The bank's verb entry can meanwhile be shown as the ṣarf ṣaghīr's first three words, past, present, maṣdar, with the group's letter or the form's numeral, which is also the head of a Hans Wehr entry (P4 p. 39).

### Three smaller uses the notes turned up

| Use | Solution A | Solution B | Pick |
|---|---|---|---|
| The hidden pronoun follows the ṣīgha (ST p. 35) | An advisory when the hidden pronoun's person, gender or number differs from the verb's recorded ṣīgha | With suggestions on, the Implicit popover lists the matching pronoun first | A; B later. Either way the popover should gain the missing وجوبًا / جوازًا field |
| Help at the cut | A static reference beside the Split popover: the fourteen attached pronouns with the course's numbers, and the four fused spellings the course explains (لِلنَّاسِ، ضربوني، إِلَيَّ، ـني; P3 pp. 5, 96–98, 102–103) | Once a piece is classed `class/damir_muttasil` and given a role, name it from `pronouns.yaml` (new): واو الجماعة, #3 | Both; neither cuts anything |
| Root letters set off from added letters | On the word card and in bank tables only, by weight or underline | The course's red and green, in the ف ع ل tables only | A. Hue in the diagram means case and nothing else, and marking forms in a text helped little where it was measured (d = 0.22, [Lee and Huang 2008](https://eric.ed.gov/?id=EJ805180)) |

### What the evidence does and does not say about these choices

For the design questions that matter here, a form step, a generated table, a root card, **there is no direct evidence**. What exists is nearby. Morphological awareness goes with reading in Arabic-speaking children: in 102 third graders it "accounted for 48% of the variance in word reading" ([Tibi and Kirby 2017](https://www.cambridge.org/core/journals/applied-psycholinguistics/article/abs/morphological-awareness-construct-and-predictive-validity-in-arabic/C6FE52EE67A73A24FA2E8C352FE34875)). Teaching morphology helps word-level skills modestly, overall d = 0.32 across 30 studies, mostly of English-speaking children, "but not on reading comprehension or fluency" ([Goodwin and Ahn 2013](https://doi.org/10.1080/10888438.2012.689791)). Adult learners of Arabic do process words by root, but "were much more accurate at detecting inflectional errors than derivational ones" ([Freynik 2015](https://drum.lib.umd.edu/handle/1903/16702), as paraphrased by the fetch tool), which fits the course's order and points to where a learner at the tarkīb stage will most need support: the bāb, the form, the kind of derived noun. No controlled study was found of teaching roots, patterns or abwāb to adult learners, of numbering against naming the fourteen forms, or of learners entering morphology by hand. The choices above rest on the teaching tradition and on what your course does.

## 5. Data sources and licences: little may be bundled, and the best table is hand-written

No ready-made, permissively licensed JavaScript or TypeScript library gives Arabic root-and-pattern morphology, and nothing in the Buckwalter, CAMeL, linuxscout or ElixirFM families runs in a browser or in Node; using any of them live means a Python, Java or Haskell service beside the API, which rule 1 of `CLAUDE.md` would have to allow. The table reads each stated licence against the project's rules; it is a reading, not legal advice.

| Resource | What it holds | Licence as stated | Use here |
|---|---|---|---|
| A table written by hand from the course and the ṣarf books | abwāb, declension classes, patterns | grammatical facts written afresh; quotations kept short | **Bundle.** The recommended source for `declensions.yaml` and `patterns.yaml` (both new): a few kilobytes, no licence burden; the cost is authoring and review, and weak-root paradigms are where errors creep in |
| [Camel Morph MSA](https://github.com/CAMeL-Lab/camel_morph) | 105,102 lemmas (9,333 verbs, 33,267 nominals, the rest proper nouns) with root, pattern, functional gender and number, rationality | data CC BY 4.0, code MIT. The [paper](https://aclanthology.org/2024.lrec-main.240.pdf) carries CC BY-NC 4.0 as its own licence, and the lexicon began from CALIMA-Star, which extends SAMA | Bundlable with attribution; the best seed for a shared lexicon, reduced at build time with Python. Record the lineage beside the attribution |
| [Arabic ChainBank](https://github.com/camel-lab/arabicchainbank) | derivational chains per root | data CC BY 4.0 | Bundlable |
| Wiktionary through [Kaikki](https://kaikki.org/dictionary/Arabic/index.html) | per lemma: root, verb form with past and present vowels, verbal nouns, plurals tagged as broken, a diptote tag | CC BY-SA 4.0 and GFDL | Bundlable under share-alike after filtering an 827.9 MB file outside the repo; its fields match the bank's almost one for one; no rationality |
| [Qabas](https://sina.birzeit.edu/qabas/about) | 58,171 lemmas with root, gender, number, transitivity, augmentation | CC BY-ND 4.0 | As an identifier only: filtering or merging it is a modification |
| [`jslingua`](https://www.npmjs.com/package/jslingua) | conjugation, stemming, declension | Apache-2.0; no release since 2021 | Its Arabic coverage is **unverified** |
| [Quranic Arabic Corpus](https://corpus.quran.com/download/) v0.4 and its forks | segment-level morphology of the Qur'an | GNU GPL, with a header forbidding changes and an FAQ limiting use to research: three statements that do not agree | Ideas only. Already `src/qac` in `meta.yaml` |
| [Extended Quranic Treebank](https://data.mendeley.com/datasets/rk96pn66m4/1) | about 132,736 tokens, 43 columns | CC BY 4.0, on data that began from the Quranic Arabic Corpus | Treat as ideas only until its provenance is clear |
| [MASAQ](https://data.mendeley.com/datasets/9yvrzxktmr/6) | the whole Qur'an, morphology and syntax by iʿrāb methods | CC BY-NC 3.0 on its dataset page, CC BY 3.0 in a paper record: a conflict | Not bundled. Already `src/masaq` |
| [Qutrub](https://github.com/linuxscout/qutrub), [Arramooz](https://github.com/linuxscout/arramooz), Qalsadi, Mishkal | a conjugator; a lexicon with diptote, manqūṣ and plural-acceptance flags | GPL | Ideas only: a useful checklist of fields for a learner's lexicon |
| [ElixirFM](https://github.com/otakar-smrz/elixir-fm); the default CAMeL database `calima-msa-r13` | functional morphology; an analyser database | GPL | Ideas only |
| [`@arabiyya/sarf`](https://github.com/arabiyya-app/sarf) | TypeScript and JSON: ṣarf ṣaghīr and kabīr by verb type and chapter, 2.6 MB | no licence stated | Ideas only without the author's permission; its "verb type by chapter" grid is a good shape for a pattern table |
| SAMA, PADT, MADAMIRA, UD Arabic-PADT, Farasa | analysers and treebanks | LDC agreements, or non-commercial | Not usable |
| Hans Wehr; Lane's Lexicon (Perseus TEI) | dictionaries | Hans Wehr is in copyright with no digital edition; Lane is reported as CC BY-SA 3.0 US, not read first-hand | Hans Wehr no; Lane **unverified** |

Sources for the licences: the pages linked in the table, read on 2026-11-29, and the comparison in [Taji et al. 2018](https://aclanthology.org/W18-5816.pdf).

As models these resources teach four things. The Quranic corpus treats participle and verbal-noun status as a feature on a noun, where the registry has classes; the registry's choice is kept here because `role/amil_wasf` reads classes. CALIMA-Star separates the gender and number a word shows from those it functions with, and adds rationality, which is the published case for `attr/aql` (new) and for the rule that `attr/gender` records the functional gender. Camel Morph's "specification sheets compiled into a database" is the registry's own YAML-to-JSON pipeline. And the SALMA tag set is the closest published scheme to the registry's gaps, with positions for case and mood marks, declension, augmentation, root type and noun-ending type ([Sawalha and Atwell 2013](https://eprints.whiterose.ac.uk/id/eprint/90291/)); only its position names were read, not its value lists. **No surveyed resource has a feature for the sign of iʿrāb, a substitute sign or an estimated sign, and no linter was found that checks a sign against a declension class** (the search was not exhaustive). On that layer the registry is already ahead of the field, and the declension table has to be written from the grammar books.

## 6. Books to ask for

One list, merged from all five tracks and ranked by how much each book would change a decision above. "Scan" means the book was not found online in a readable form. "Online" means a text exists and was not read, or was read in part; a scan is welcome but not required.

| # | Book | Needed for | Asked by | Status |
|---|---|---|---|---|
| 1 | *Ten Lessons of Arabic* (the edition the course uses; Lesson 3 is pp. 17–18), especially Lessons 3, 7, 9 and 10 | How the workbook tables the past tense, by number or by Arabic name; its exercise formats; the imperative and number lessons. This settles the interface labels | teaching | Scan |
| 2 | The English reference grammar pasted into the slides (sections 11.11, 12.12, 15.5, 15.11, 15.12, 15.18, 19.5 at P3 pp. 5, 21, 24, 58, 64, 97, 103, 138, 140); also the sources of the two tarkīb grids (P3 pp. 134, 154) and of «إعراب الجملة الاسمية» (P3 p. 166) | The course's English for the passive, the suffix pronouns and the five nouns comes from it; its chapters on verb forms and participles would give the course's likely next terms | teaching | Identify, then scan |
| 3 | ʿAbduh al-Rājiḥī, *al-Taṭbīq al-Ṣarfī* | The modern university arrangement; full tables of the verb with the pronouns; the order of persons in modern Arab tables; conditions on اسم الآلة (pp. 81–83, **unverified**); المصدر and اسم المصدر (pp. 67–68); the form of its «تطبيق» exercises | verb, noun, teaching | Scan (not on Shamela) |
| 4 | *Mīzān al-Ṣarf* and *Munshaʿib*; then *ʿIlm al-Ṣīgha* (with the English *The Science of Word Forms*), *Panj Ganj*, *Ṣarf-e Mīr*, *Fuṣūl-e Akbarī* | The madrasa names of the fourteen forms in their own words; the original order of the six abwāb (سمع before or after فتح); the seven classes; the three-way split مصدر / مشتق / جامد and «اسم الظرف»; the special meanings of each bāb; ʿIlm al-Ṣīgha's closing section on difficult forms | verb, noun, teaching | Scan |
| 5 | M. ʿAbd al-Khāliq ʿUḍayma, *al-Mughnī fī Taṣrīf al-Afʿāl* (the body) | Every cell of every weak class, the emphatic and the passive: the precondition for any table on a real root | verb | Scan (Shamela has 24 pages of front matter) |
| 6 | *Miṣbāḥ al-Lughāt* or *al-Qāmūs al-Waḥīd*, the key to abbreviations; Hans Wehr (4th edition), the introduction | To confirm on a page that (ن) (ض) (س) (ف) (ك) (ح) are the dictionary's abbreviations for the six abwāb (**unverified** outside the slides), and to quote how an entry marks the present vowel, the maṣdar and forms II–X | teaching | Scan, a few pages each |
| 7 | M. Muḥyī al-Dīn ʿAbd al-Ḥamīd, *al-Tuḥfa al-Saniyya* | The model iʿrābs at the end of each chapter: the school formula to set beside Ibn Qāsim's | interface | Scan (not found online) |
| 8 | ʿAbbās Ḥasan, *al-Naḥw al-Wāfī*: the chapters on الحال, الملحقات بالمثنى والجمع (vol. 1), المشتقات (3/238 on), الممنوع من الصرف (vol. 4), the number | Agreement of the حال (**unverified** here); the fullest lists of attached words; the grading of each agreement rule; اسم الجنس and اسم الجمع | interface, noun | Online (Shamela 10641, but only 2:359–381 and 3:181–183 were read) |
| 9 | Emil Badīʿ Yaʿqūb, *Muʿjam al-Iʿrāb wa-l-Imlāʾ* | Ready formulas by headword, to fill the gaps marked in section 2: a noun of لا in the dual, «نائب فاعل لاسم المفعول», the numbers, أفعل | interface | Scan |
| 10 | Maḥmūd Ṣāfī, *al-Jadwal*, volume 1 with the author's introduction | Page numbers for the lines quoted by verse, and the author's own plan for the «الصرف» section | teaching | Scan the introduction |
| 11 | Fakhr al-Dīn Qabāwa, *Taṣrīf al-Asmāʾ wa-l-Afʿāl* | The clearest modern systematic textbook; tables of weak-verb conjugation | verb | Scan |
| 12 | *Tamrīn al-Ṭullāb* and *al-Naḥw al-Taṭbīqī*, already in `research/` as image scans | A text-searchable copy, so each book can be counted whole: al-Azharī's wording for a diptote, a sound feminine plural, a manqūṣ, a vocative and a noun of لا; the applications at NT pp. 49–52, 64–68, 74–77, 88–100, 116–124 | interface | OCR, not a new scan |
| 13 | *Sharḥ al-Kafrāwī ʿalā al-Ājurrūmiyya* | A second witness for «نيابة عن» and «لأنه اسم مقصور» | interface | Scan |
| 14 | Ibn Hishām, *Awḍaḥ al-Masālik* (with *al-Taṣrīḥ* or *Ḍiyāʾ al-Sālik*) and *Sharḥ Shudhūr al-Dhahab*; the unread parts of *Sharḥ Ibn ʿAqīl* (ما لا ينصرف from 3/322, التأنيث, جمع التكسير, التصغير, النسب) and of *Sharḥ Qaṭr al-Nadā* (pp. 260–283, 314–316) | The conditions inside each diptote cause; العدل in full; the maṣdar's eight conditions and each governing noun with commentary; «متصرف / غير متصرف» for adverbs and maṣdars (**unverified**) | noun, interface | Online (OpenITI, Shamela) |
| 15 | Fāḍil al-Sāmarrāʾī, *Maʿānī al-Abniya fī al-ʿArabiyya* | What separates فعّال, فعول and فعيل, the maṣdar patterns, the plural patterns: turns the pattern tables into hints | noun | Scan |
| 16 | *Durūs al-Lugha al-ʿArabiyya* (Madinah), Book 3 with V. Abdur Rahim's key | Where and under which names المجرد, المزيد, the abwāb and the weak classes are introduced to non-Arab learners (**unverified**) | teaching | Scan |
| 17 | The original *Ḥall-e-Tarkīb* (Nānotwī) | To check two slips in the translation (ST pp. 36, 38), how the original words the ṣīgha, and how often it names a bāb | teaching | Scan |
| 18 | K. Ryding, *A Reference Grammar of Modern Standard Arabic*; W. Fischer, *A Grammar of Classical Arabic*; a clean copy of Wright, vol. 1 | Today's Western numbering and labels for the English glosses; Wright's paradigm tables and §§190–194, 304–305, which the OCR garbles | verb, noun, interface | Scan |
| 19 | M. Muḥyī al-Dīn ʿAbd al-Ḥamīd, *Durūs al-Taṣrīf* | The usual Azhar textbook with complete verb paradigms | verb | Scan |
| 20 | *Jāmiʿ al-Durūs* (the chapters not read: broken plurals 2/28–64, النسبة, التصغير, the pronouns), *al-Naḥw al-Wāḍiḥ* (secondary parts), a print copy of *Shadhā al-ʿArf*, *al-ʿArabiyya bayna Yadayk* with its teacher's guide | How Arab curricula name the cells and set exercises; stable page numbers for Shadhā, whose Shamela text has copy errors; nothing at all was found on the last | noun, teaching | Online for the first two; scan the print Shadhā and the last |
| 21 | *Arabic Tutor* (ʿArabī kā Muʿallim), *Tasheel al-Sarf*, *ʿIlm al-Ṣarf* (Charthāwalī), Bayyinah's ṣarf handouts; clean copies of *Fundamentals of Classical Arabic* vol. 1 and of *Treasures* | The other English madrasa courses: their order of ṣarf and exercise types; the Arabic of the two books read only as scrambled text | teaching, verb, noun | Scan |
| 22 | *Hidāyat al-Naḥw*, *Naḥw-e Mīr*, *Sharḥ Miʾat ʿĀmil*, *Sharḥ al-Jāmī* | The madrasa naḥw line's wording for built nouns, gender (حقيقي / لفظي), the diptote causes and the nouns that govern | noun | Scan |
| 23 | *al-Shāfiya* with al-Raḍī's commentary; Ibn ʿUṣfūr, *al-Mumtiʿ* (the body); Sībawayh's ṣarf chapters; *Lāmiyyat al-Afʿāl* with Baḥraq; Ibn Jinnī, *al-Taṣrīf al-Mulūkī* with Ibn Yaʿīsh; al-Zanjānī, *al-ʿIzzī* with al-Taftāzānī; al-Maydānī, *Nuzhat al-Ṭarf* | The classical statements behind the textbook: the attached patterns, the fullest pattern inventories, the "308 patterns", the standard definition | verb, noun | Mostly online, unread for time; *Nuzhat al-Ṭarf* was not found |
| 24 | Ibn al-Qaṭṭāʿ, *Abniyat al-Asmāʾ wa-l-Afʿāl wa-l-Maṣādir*; Ibn al-Qūṭiyya or al-Saraqusṭī, *Kitāb al-Afʿāl* | Verb lexica arranged by pattern, if a lexicon is to carry each verb's bāb from an authority | verb | Online |
| 25 | al-Suyūṭī, *Hamʿ al-Hawāmiʿ*; al-Ṣabbān's *Ḥāshiya*; al-Azharī, *Sharḥ al-Taṣrīḥ*; al-Khuḍarī's *Ḥāshiya* | Disputes cited second-hand: the kasra before ياء المتكلم in jarr; whether a diptote with أل is still called one | interface, noun | Online |
| 26 | The rest of *al-Jadwal* and of Darwīsh, *Iʿrāb al-Qurʾān wa-Bayānuh*; Bahjat Ṣāliḥ, *al-Iʿrāb al-Mufaṣṣal*; al-Daqr, *Muʿjam al-Qawāʿid al-ʿArabiyya*; the rest of al-Rājiḥī's *al-Taṭbīq al-Naḥwī* | Counts over whole books (whether al-Jadwal ever writes «نيابة عن» is **unverified** outside the sample); a third witness for the place and the cause; short entries for registry notes | interface, teaching | Online |
| 27 | The Cairo Academy's decisions (*Majmūʿat al-Qarārāt al-ʿIlmiyya*; *Uṣūl al-Lugha*); the monographs *al-Mudhakkar wa-l-Muʾannath* (al-Farrāʾ, al-Mubarrad, Ibn al-Anbārī); Ibn Hishām, *Mughnī al-Labīb*, the chapter on the faults of parsers | Modern rulings on اسم الآلة and the maṣdar ṣināʿī; the lexical list of feminines by usage; a classical statement of what ṣarf a parser must know, which no track found | noun, teaching | Scan or online |

Papers and data, not books, that the data and teaching tracks wanted and could not open. They matter less than the books above, and only if you have access. For the registry's gaps: Sawalha and Atwell 2013 in full (the value lists of the SALMA tag set), and the MASAQ data files with the "MASAQ Parser" paper (whether role, case and sign are given per segment). For form against function and the agreement rules: Habash, *Introduction to Arabic Natural Language Processing* (2010); Smrž's thesis on functional Arabic morphology (2007); Habash et al., "Determining Case in Arabic" (2007), for its hand-written case rules; Shaalan's "Arabic GramCheck" (2005). For a lexicon: Khairallah et al. on Camel Morph's nominals (EACL 2024). For teaching: Giselle Khoury, "Vocabulary acquisition in Arabic as a foreign language: the root and pattern strategy" (Boston University, 2008); the thesis "Pseudoword and Root Variation Effects on Lexical Decisions"; the full texts of Taha and Saiegh-Haddad 2016 and of Asli-Badarneh and Awawdeh, for effect sizes; and the evaluation of Qutrub («برنامج تصريف الأفعال (قطرب): نقد وتقويم»). The design papers of the Quranic Arabic Corpus (Dukes and Habash 2010; Dukes and Buckwalter 2010; Dukes's thesis) were read only through the 2013 journal paper and the online documentation.

## 7. Open questions for you

1. **Retiring `attr/niyaba` as something entered.** The proposal derives «لأنه …» from the number class, the ṣarf class, `lex/asma_khamsa` (new) and the ṣīgha. Is that acceptable, given that a learner who wants «لأنه من الأفعال الخمسة» must then record which of the five cells the verb is?
2. **The 2026-11-22 ruling.** Does "the learner types root, pattern and the rest" forbid drafting a bank entry from attributes the learner already recorded on the word? Does it forbid listing entries of a shared lexicon when the learner types a lemma or root and asks?
3. **Generated forms.** Is a conjugation table generated on a real, sound root from the entry's own past and present inside "no automatic morphological analysis", or do you want tables on ف ع ل only?
4. **Default wording.** «نيابة عن» always, only where a vowel stands for a vowel, or never? «على الألف» (al-Jadwal) or «على آخره» (*al-Naḥw al-Taṭbīqī*)? Al-Jadwal's «وامتنع من التنوين للعلمية والعجمة» in رفع and نصب: wanted?
5. **Interface labels.** The course numbers the cells and letters the six groups. Should the interface show "#3" and (ن) first with the Arabic names as alternatives, or the Arabic names first now that you are reading ST? For voice, «معروف / مجهول» (the course's pasted table, ST) or «مبني للمعلوم / للمجهول» (the registry today)?
6. **The stage of the learner.** The course's own parsing asks for roles only. Do you want the form step at all yet, and can you fill a bāb or a wazn unaided today? If not, the «الصرف» block and the bāb field should wait for the books in section 6.
7. **The five nouns.** A lexical group (proposed) or a recorded class? Five or six, with هن as an alternative tagged to Ibn Hishām?
8. **The maṣdar.** The course gives three kinds of noun, جامد / مصدر / مشتق (P1 p. 35), against the Arab textbooks' two. The proposal keeps `class/masdar` as its own class and leaves جامد or مشتق off it. Agreed?
9. **Agreement.** Has the course taught عاقل and غير عاقل, and حقيقي and مجازي? Without them the commonest real "disagreement", a non-rational plural with a feminine singular, cannot be told from an error, and the agreement advisory should wait.
10. **A shared lexicon.** Who reviews entries? Is it per book? May it be seeded from Camel Morph (attribution) or Wiktionary (share-alike), or only from entries written by hand?
11. **Use of the app.** Is the app non-commercial for good? Several datasets (MASAQ, UD Arabic-PADT) are usable only if so, and the answer changes nothing in the recommendation but closes or opens those doors.
12. **A word object.** Today a word split into segments has no home of its own, and the proposal puts its morphology on the stem leaf. Is that enough, or do you want a word-level object, which means schema `@0.3`?
13. **The class tree.** Al-Ghalāyīnī puts اسم الفاعل, اسم المفعول, الصفة المشبهة and اسم التفضيل under الصفة. In the registry all four are direct children of `class/ism`. Re-parenting them under `class/sifa` would change their ancestry, and so what any acceptance naming `class/sifa` covers (today only `role/amil_wasf`, which already lists them). Wanted, or leave the tree flat?
14. **Two things to identify.** Which grammar are the numbered passages in the Part 3 slides from, and which edition of *Ten Lessons* does the course use?

## Conclusion

The research changes the question. It began as "how do we add morphology to the registry" and ends as "the registry already holds morphology, in the wrong place": the facts are there as results, attached to the iʿrāb they produce, and the work is to move each one back to the word it belongs to. That is why the first stage needs no new science, no new data and no schema change, and why it pays at once in wording the corpus tests are already waiting for. It also explains the order. Your course spends its ṣarf on the verb, and the verb is where the learner will feel at home; but the signs are decided almost entirely by the noun's half of ṣarf, number class, ending and ṣarf class, which the course has only begun. The registry should lead with the half that decides the iʿrāb and let the verb classes follow the course.

Two limits are worth holding to as the layer grows. Morphology stays optional and never counts towards completion: al-Jadwal treats only the words that have something to say, ST names a bāb on seven lines of a whole book, and the course's own grids label the verb «فعل» and stop. And the table that makes all of this work, declension class by state to sign, exists in no dataset in iʿrāb terms; it has to be written from the grammar books and reviewed by someone who reads them, which is the real reason section 6 is an action item and not an appendix.

[QN]: https://raw.githubusercontent.com/OpenITI/0775AH/master/data/0761JamalDinIbnHisham/0761JamalDinIbnHisham.SharhQatrNada/0761JamalDinIbnHisham.SharhQatrNada.Shamela0006970-ara1
[IA]: https://raw.githubusercontent.com/OpenITI/0775AH/master/data/0769IbnCaqilBahaDinMisri/0769IbnCaqilBahaDinMisri.SharhCalaAlfiyya/0769IbnCaqilBahaDinMisri.SharhCalaAlfiyya.Shamela0009904-ara1
[WD]: https://raw.githubusercontent.com/OpenITI/1375AH/master/data/1368CaliJarim/1368CaliJarim.NahwWadih/1368CaliJarim.NahwWadih.Shamela0010018-ara1


