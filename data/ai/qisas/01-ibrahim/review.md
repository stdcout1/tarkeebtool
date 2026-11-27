# Review: data/ai/qisas/01-ibrahim/book/01-ibrahim.json

From `Qisas Story 1 Sayyiduna Ibrahim (AS).pdf`, by `google/gemini-4-argon`. Nothing here was checked by a person. Each page was
read twice, independently; every line the readings disagree on is below, with what the model
decided on a third look. Check those against the page first: the lines both readings agree on
are likelier to be right, but are not proven right.

- 12 disagreements, 0 of them low-confidence or undecided
- 0 errors, 2 warnings

## Checks

- **warning** (PDF page 9) `line-count`: the readings have 12 and 11 lines (a line skipped or merged in one; see its disagreements)
- **warning** (PDF page 11) `line-count`: the readings have 13 and 14 lines (a line skipped or merged in one; see its disagreements)

## Disagreements between the two readings

### Page 5 (PDF page 3)

- **d1**, after “وإنّ هذه الأصنام لا تضر ولا تنفع.”
  - A: “⟦ولأَيِّ⟧ شَيْء تضَع لها الطّعام والشّراب.”
  - B: “⟦ولأيِّ⟧ شَيْء تضَع لها الطّعام والشّراب.”
  - → **a** (high confidence): Reading A includes the fatha printed above the hamza in ولأَيِّ, which reading B omits.

### Page 8 (PDF page 6)

- **d1**, after “كان الجواب ﴿قَالُوا حَرِّقُوهُ وَانْصُرُوا آلِهَتَكُمْ﴾”
  - A: “⟦وهٰكَذا⟧ كان: أَوقَدوا نارا وأَلْقَوا فيها إبراهيم.”
  - B: “⟦وهكَذا⟧ كان: أَوقَدوا نارا وأَلْقَوا فيها إبراهيم.”
  - → **a** (high confidence): The page prints a dagger alif over the هـ in وهٰكَذا, which reading A includes and reading B omits.

### Page 10 (PDF page 8)

- **d1**, after “وعرَف إبراهيم أنّ الله ربّ الكوكب، وأنّ الله رب القمر، وأنّ الله رب الشمس، وأنّ الله ربّ العالمين.”
  - A: “وهدى الله إبراهيم وجعله نبيّا ⟦وخَليلا.⟧”
  - B: “وهدى الله إبراهيم وجعله نبيّا ⟦وخَلِيلا.⟧”
  - → **b** (high confidence): The page prints both a fatha on the khāʾ and a kasra under the lām in وخَلِيلا.

### Page 11 (PDF page 9)

- **d1**, after “وَيَسْقِينِ وَإِذَا مَرِضْتُ فَهُوَ يَشْفِينِ وَالَّذِي يُمِيتُنِي ثُمَّ يُحْيِينِ﴾”
  - A: “وإنّ الأصْنام لا تخلُق ولا تهْدِي، وإنّها لا تُطعِم أَحَدا ولا تسقِي.”
  - B: “وإنّ الأصْنام لا تخلُق ولا تهْدِي، وإنّها لا تُطعِم أَحَدا ولا تسقِي. ⟦وإذا⟧ ⟦مرِض⟧ ⟦أحد⟧ ⟦فهي⟧ ⟦لا⟧ ⟦تشفِي،⟧ ⟦وإنّها⟧ ⟦لا⟧ ⟦تُمِيت⟧ ⟦أحدا⟧ ⟦ولا⟧ ⟦تُحْيِي.⟧”
  - → **a** (high confidence): The first line ends with a full stop short of the left margin, so it is its own paragraph rather than wrapping onto the next line.
- **d2**, after “وَيَسْقِينِ وَإِذَا مَرِضْتُ فَهُوَ يَشْفِينِ وَالَّذِي يُمِيتُنِي ثُمَّ يُحْيِينِ﴾”
  - A: “وإذا مرِض أحد فهي لا تشفِي، وإنّها لا تُمِيت أحدا ولا تُحْيِي.”
  - B: —
  - → **a** (high confidence): This second line is printed as a separate paragraph on its own line rather than merged into the previous paragraph.

### Page 12 (PDF page 10)

- **d1**, after “وقال له: أنا أذهَب من هُنا وأدعو ربّي.”
  - A: “وتأسّف إبراهيم ⟦جدّا⟧ وأراد أن يذهب إلى بلد آخر ويعبُد ربّه ويدعو النّاس إلى الله.”
  - B: “وتأسّف إبراهيم ⟦جدًّا⟧ وأراد أن يذهب إلى بلد آخر ويعبُد ربّه ويدعو النّاس إلى الله.”
  - → **b** (high confidence): The page clearly prints both a shadda and a fathatan on جدًّا in this line.

### Page 13 (PDF page 11)

- **d1**, after “وترك إبراهيم زوجه هاجر وولده إسماعيل.”
  - A: —
  - B: “ولمّا أراد إبراهيم أن يذهب قالت زوجه هاجر: إلى أين يا سيّدي؟”
  - → **neither** (high confidence): This printed line runs to the full width of the text block and wraps onto the next line as a single paragraph, as captured in d2 by reading A.
- **d2**, after “وترك إبراهيم زوجه هاجر وولده إسماعيل.”
  - A: “⟦ولمّا⟧ ⟦أراد⟧ ⟦إبراهيم⟧ ⟦أن⟧ ⟦يذهب⟧ ⟦قالت⟧ ⟦زوجه⟧ ⟦هاجر:⟧ ⟦إلى⟧ ⟦أين⟧ ⟦يا⟧ ⟦سيّدي؟⟧ أتترُكني هنا؟ أتتركني وليس هنا ماء ولا طعام؟ هل أمَرك الله بهذا؟”
  - B: “أتترُكني هنا؟ أتتركني وليس هنا ماء ولا طعام؟ هل أمَرك الله بهذا؟”
  - → **a** (high confidence): Reading A correctly joins the two wrapped printed lines of Hagar's speech into a single paragraph.

### Page 14 (PDF page 12)

- **d1**, after “وكانت هاجَر تطلب الماء وتجرِي من الصّفا إلى المروة ومن المروة إلى الصّفا.”
  - A: “ونصر الله هاجر ونصر إسماعيل فخلق لهما ماء وخرج الماء من الأرض وشرب إسماعيل وشربت هاجر ⟦وبقِي⟧ الماء، فكان بئر زمزم.”
  - B: “ونصر الله هاجر ونصر إسماعيل فخلق لهما ماء وخرج الماء من الأرض وشرب إسماعيل وشربت هاجر ⟦وبقي⟧ الماء، فكان بئر زمزم.”
  - → **b** (high confidence): The word وبقي is printed without a kasra under the qāf.
- **d2**, after “رؤيا إبراهيم”
  - A: “وعاد إبراهيم إلى مكّة بعد ⟦مُدَّة.⟧”
  - B: “وعاد إبراهيم إلى مكّة بعد ⟦مُدّة.⟧”
  - → **a** (high confidence): The word مُدَّة is clearly printed with both a shadda and a fatha over the dāl.

### Page 15 (PDF page 13)

- **d1**, after “ونجَح إبراهيم في الامتحان.”
  - A: “فأرسل الله ⟦جِبْرَئِيل⟧ بكَبْش من الجنّة، وقال: اذبَح هذا ولا تذبح إسماعيل.”
  - B: “فأرسل الله ⟦جِبْرَئيل⟧ بكَبْش من الجنّة، وقال: اذبَح هذا ولا تذبح إسماعيل.”
  - → **a** (high confidence): The page prints a kasra under the hamza chair in جِبْرَئِيل.
- **d2**, after “ونجَح إبراهيم في الامتحان.”
  - A: “⟦وأَحَبّ⟧ الله عَمَل إبراهيم فأمر المسلمين بالذَّبْح في عيد الأَضْحَى.”
  - B: “⟦وأحَبّ⟧ الله عَمَل إبراهيم فأمر المسلمين بالذَّبْح في عيد الأَضْحَى.”
  - → **a** (high confidence): The page prints a fatha over the alif-hamza in وأَحَبّ.

## Sentence splits to glance at

- model: p4.6, p4.9, p4.10, p8.2: إلّا is printed several times where ألا (interrogative/exhortative particle) is clearly intended.
- model: p10.6 (يّدعُو), p12.3 (يّفهم): shadda printed on ي (likely assimilation mark from أنْ or typo).
- model: p13.9: ونزل فيه (masculine pronoun referring to مكة).
- model: p14.5: التّي printed with shadda on ت instead of ل.
- gemini-4-argon p.8 l.12 + p.9 l.1: one sentence joins paragraphs: “ورأى النّاس أنّ إبراهيم مَسْرُور وأنّ إبراهيم سالِم ودُهِش النّاس وتحيّروا.”
- gemini-4-argon p.9 l.15 + p.10 l.1: one sentence joins paragraphs: “وينصرني الله لأنّ الله حيّ لا يمُوت وباقٍ لا يغيب وقويّ لا يغلبه شيء.”
- gemini-4-argon p.10 l.13 + p.11 l.1: one sentence joins paragraphs: “أنا أعبد رب العالمين ﴿الَّذِي خَلَقَنِي فَهُوَ يَهْدِينِ وَالَّذِي هُوَ يُطْعِمُنِي وَيَسْقِينِ وَإِذَا مَرِضْتُ فَهُوَ يَشْفِينِ وَالَّذِي يُمِيتُنِي ثُمَّ يُحْيِينِ﴾”

## Against `data/books/qisas/01-ibrahim.json`

197 sentences the same, 10 only in `data/books/qisas/01-ibrahim.json`, 11 only in the new text.

- was: “⟦بائعِ⟧ الأَصْنام”<br>now: “⟦بائِع⟧ الأَصْنام”
- was: “وكان آزر يَبيع ⟦الأَصْنام.⟧”<br>now: “وكان آزر يَبيع ⟦الأصْنام.⟧”
- was: “⟦وسكَتَتِ⟧ الأصنام لأنّها حجارة لا تنطق.”<br>now: “⟦وسكَتتِ⟧ الأصنام لأنّها حجارة لا تنطق.”
- was: “وكانوا يعرفون أن الصّنم ⟦الأَكْبَر⟧ أيضًا حَجَر وأنّ الصّنم الأكبر لا يقدِر أن يمشِي ويتحرّك وأنّ الصّنم الأكبر لا يقدِر أن يكسِر الأصنام.”<br>now: “وكانوا يعرفون أن الصّنم ⟦الأَكْبَرَ⟧ أيضًا حَجَر وأنّ الصّنم الأكبر لا يقدِر أن يمشِي ويتحرّك وأنّ الصّنم الأكبر لا يقدِر أن يكسِر الأصنام.”
- was: “وإنّ ⟦الأَصْنام⟧ لا تخلُق ولا تهْدِي، وإنّها لا تُطعِم أَحَدا ولا تسقِي.”<br>now: “وإنّ ⟦الأصْنام⟧ لا تخلُق ولا تهْدِي، وإنّها لا تُطعِم أَحَدا ولا تسقِي.”
- was: “قال ⟦الملك:⟧ من الله يا إبراهيم؟”<br>now: “قال ⟦الملِك:⟧ من الله يا إبراهيم؟”
- was: “وأراد إبراهيم أن يّفهم الملك ويفهم قومه، فقال إبراهيم للملك: ﴿فَإِنَّ اللَّهَ يَأْتِي بِالشَّمْسِ مِنَ الْمَشْرِقِ فَأْتِ بِهَا مِنَ الْمَغْرِبِ﴾”<br>now: “وأراد إبراهيم أن يّفهم الملك ويفهم قومه، فقال إبراهيم للملك:”<br>now: “﴿فَإِنَّ اللَّهَ يَأْتِي بِالشَّمْسِ مِنَ الْمَشْرِقِ فَأْتِ بِهَا مِنَ الْمَغْرِبِ﴾”
- was: “فبارك الله في زمزم وهذه هي البئر ⟦الّتي⟧ يشرَب منها النّاس في الحجّ ويأتون بماءِ زمزمَ إلى بَلَدهم.”<br>now: “فبارك الله في زمزم وهذه هي البئر ⟦التّي⟧ يشرَب منها النّاس في الحجّ ويأتون بماءِ زمزمَ إلى بَلَدهم.”
- was: “وأخذ إبراهيم إسماعيل معه وأخذ ⟦سِكِّيْنا.⟧”<br>now: “وأخذ إبراهيم إسماعيل معه وأخذ ⟦سِكِّينا.⟧”
- was: “فأرسل الله ⟦جِبْرَئِيْل⟧ بكَبْش من الجنّة، وقال: اذبَح هذا ولا تذبح إسماعيل.”<br>now: “فأرسل الله ⟦جِبْرَئِيل⟧ بكَبْش من الجنّة، وقال: اذبَح هذا ولا تذبح إسماعيل.”

