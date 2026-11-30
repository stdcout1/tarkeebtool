# Where ṣarf decides naḥw: the morphological facts that change a word's iʿrāb, and the wording the books use

Researched 2026-11-29. Every quotation below was read on the page named. Quotations are given
without vowel marks (the searches ran on unvowelled text). Registry ids are those of
`docs/tarkib-spec/registry/attributes.yaml` and `projections.yaml` at commit 078affe.

**How to read the locators**

| Key | Book, edition read | Where |
|---|---|---|
| Āj. | Ibn Ājurrūm, *al-Ājurrūmiyya* (matn), page of the Shamela edition | `https://shamela.ws/book/11371/<id>` |
| IQ | Ibn Qāsim, *Ḥāshiyat al-Ājurrūmiyya* (a full iʿrāb of every example in its footnotes), page | `https://shamela.ws/book/7368/<id>` |
| Qaṭr | Ibn Hishām, *Sharḥ Qaṭr al-Nadā* (ed. ʿAbd al-Ḥamīd), page | OpenITI text of Shamela 6970, [QN] |
| IA | *Sharḥ Ibn ʿAqīl* on the Alfiyya, volume:page | OpenITI text of Shamela 9904, [IA] |
| Jāmiʿ | al-Ghalāyīnī, *Jāmiʿ al-Durūs al-ʿArabiyya*, volume:page | `https://shamela.ws/book/3284/<id>` |
| NW | al-Jārim and Amīn, *al-Naḥw al-Wāḍiḥ*, volume:page | OpenITI text of Shamela 10018, [NW] |
| Rāj. | ʿAbduh al-Rājiḥī, *al-Taṭbīq al-Naḥwī*, page | `https://shamela.ws/book/9976/<id>` |
| NT | Khālid ʿAbd al-ʿAzīz, *al-Naḥw al-Taṭbīqī*, printed page (PDF page = printed + 1) | `research/4_5877275935526356182.pdf` (image scan, read as images) |
| Tamrīn | Khālid al-Azharī, *Tamrīn al-Ṭullāb* (iʿrāb of the Alfiyya), page (= PDF page) | `research/i3rab-alfiya.pdf` (image scan) |
| Jadwal | Maḥmūd Ṣāfī, *al-Jadwal fī Iʿrāb al-Qurʾān*, volume:page (verse) | `https://shamela.ws/book/22916/<id>` |
| Darwīsh | Muḥyī al-Dīn al-Darwīsh, *Iʿrāb al-Qurʾān wa-Bayānuh*, volume:page | `https://shamela.ws/book/2163/<id>` |

Samples, not whole books: al-Jadwal 486 pages when the counts were taken (al-Fātiḥa to Q 2:98,
all of Yūsuf, the start of al-Raʿd, and single verses looked up; a few more verses were looked up
afterwards); Darwīsh 99 pages (1:15–113); Ibn Qāsim 29 pages (pp. 16–44). Counts given for these
three are counts in the sample. Jāmiʿ al-Durūs, Qaṭr, Ibn ʿAqīl and al-Naḥw al-Wāḍiḥ were
searched in full text.

How the quotations were checked: 359 of the quotations from online texts were matched by script
against the cached page they cite (letters only, hamza and alif spellings folded). The 95
quotations from the two scanned books (NT, Tamrīn) were read from page images and could not be
checked by script. Two slips of the digital text were corrected in quotation: Jāmiʿ 1:26 prints
«حكرة الحكاية» (read as «حركة الحكاية») and Jāmiʿ 1:45 prints «وخر» in the list of three-object
verbs (read as «وخبر»).

[QN]: https://raw.githubusercontent.com/OpenITI/0775AH/master/data/0761JamalDinIbnHisham/0761JamalDinIbnHisham.SharhQatrNada/0761JamalDinIbnHisham.SharhQatrNada.Shamela0006970-ara1
[IA]: https://raw.githubusercontent.com/OpenITI/0775AH/master/data/0769IbnCaqilBahaDinMisri/0769IbnCaqilBahaDinMisri.SharhCalaAlfiyya/0769IbnCaqilBahaDinMisri.SharhCalaAlfiyya.Shamela0009904-ara1
[NW]: https://raw.githubusercontent.com/OpenITI/1375AH/master/data/1368CaliJarim/1368CaliJarim.NahwWadih/1368CaliJarim.NahwWadih.Shamela0010018-ara1

## 1. Signs of iʿrāb by declension class: original and substitute signs, the attached words, and the books' formula

### Takeaway

The tradition has one closed scheme: four original signs (الضمة، الفتحة، الكسرة، السكون) and
substitute signs confined to **seven classes** («سبعة أبواب»: five of nouns, two of verbs), each
with a short list of attached words (الملحقات). The muʿribūn agree on the sign and differ only in
how much they say after it: nothing (al-Azharī, often al-Jadwal), the class («لأنه مثنى»: the
school books), or the full chain «وعلامة رفعه الواو نيابة عن الضمة لأنه جمع مذكر سالم» (Ibn
Qāsim; Darwīsh and al-Rājiḥī for a vowel standing for a vowel).

### Cited Findings

**The scheme**

- The signs are of two kinds, and the substitutes are closed: «علامات أصول وعلامات فروع فالعلامات الأصول أربعة الضمة للرفع والفتحة للنصب والكسرة للجر وحذف الحركة للجزم … والعلامات الفروع منحصرة في سبعة أبواب خمسة في الأسماء واثنتان في الأفعال» — [Qaṭr p. 45][QN]
- The same seven, as a chart headed «علامات الإعراب: أصلية / فرعية», with the substitute signs listed as الألف، الواو، الياء، الفتحة، الكسرة، النون، حذف حرف العلة and the classes as المثنى، جمع المذكر السالم، جمع المؤنث السالم، الأسماء الخمسة، الممنوع من الصرف، الأفعال الخمسة، الفعل المضارع المعتل الآخر — NT p. 43
- The matn counts signs per state: «للرفع أربع علامات: الضمة، والواو، والألف، والنون», «وللنصب خمس علامات: الفتحة، والألف، والكسرة، والياء، وحذف النون», «وللخفض ثلاث علامات: الكسرة، والياء، والفتحة» (the Shamela copy prints the two halves of this line in reverse order), «وللجزم علامتان: السكون، والحذف» — [Āj. pp. 6–8](https://shamela.ws/book/11371/3)
- The matn's two-way split of declinable words: «المعربات قسمان: قسم يعرب بالحركات، وقسم يعرب بالحروف. فالذي يعرب بالحركات أربعة أنواع: الاسم المفرد، وجمع التكسير، وجمع المؤنث السالم، والفعل المضارع الذي لم يتصل بآخره شيء … وخرج عن ذلك ثلاثة أشياء: جمع المؤنث السالم ينصب بالكسرة، والاسم الذي لا ينصرف يخفض بالفتحة، والفعل المضارع المعتل الآخر يجزم بحذف آخره. والذي يعرب بالحروف أربعة أنواع: التثنية، وجمع المذكر السالم، والأسماء الخمسة، والأفعال الخمسة» — [Āj. pp. 8–9](https://shamela.ws/book/11371/5); repeated almost word for word in [Jāmiʿ 1:21–22](https://shamela.ws/book/3284/15)

**Table 1a. The signs, class by class** (— = the state does not occur)

| Class (the books' name) | Rafʿ | Naṣb | Jarr | Jazm | Source of the rule |
|---|---|---|---|---|---|
| الاسم المفرد المنصرف | الضمة | الفتحة | الكسرة | — | [Āj. pp. 6–7](https://shamela.ws/book/11371/3) |
| جمع التكسير المنصرف | الضمة | الفتحة | الكسرة | — | [Āj. pp. 6–7](https://shamela.ws/book/11371/3) |
| ما لا ينصرف (الممنوع من الصرف) | الضمة | الفتحة | **الفتحة** (عن الكسرة); الكسرة again with أل or when مضاف | — | «وحكمه أن يجر بالفتحة نيابة عن الكسرة … ويستثنى من ذلك صورتان إحداهما أن تدخل عليه أل والثانية أن يضاف فإنه يجر فيهما بالكسرة على الأصل» [Qaṭr p. 52][QN]; NT pp. 101, 113 |
| جمع المؤنث السالم (ما جمع بألف وتاء مزيدتين) | الضمة | **الكسرة** (عن الفتحة) | الكسرة | — | «فإنه ينصب بالكسرة نيابة عن الفتحة» [Qaṭr p. 50][QN] |
| المثنى | **الألف** (عن الضمة) | **الياء** (عن الفتحة) | **الياء** (عن الكسرة) | — | «يرفع بالألف نيابة عن الضمة ويجر وينصب بالياء نيابة عن الكسرة والفتحة» [Qaṭr p. 48][QN] |
| جمع المذكر السالم | **الواو** | **الياء** | **الياء** | — | «يرفع بالواو ويجر وينصب بالياء» [Qaṭr p. 49][QN] |
| الأسماء الخمسة (الستة) | **الواو** | **الألف** | **الياء** | — | «ترفع بالواو نيابة عن الضمة وتنصب بالألف نيابة عن الفتحة وتجر بالياء نيابة عن الكسرة» [Qaṭr p. 46][QN] |
| المضارع الصحيح الآخر الذي لم يتصل بآخره شيء | الضمة | الفتحة | — | السكون | [Āj. pp. 6–8](https://shamela.ws/book/11371/3) |
| المضارع المعتل الآخر | الضمة (مقدرة) | الفتحة (مقدرة على الألف، ظاهرة على الواو والياء) | — | **حذف حرف العلة** (عن السكون) | «يجزم بحذف آخره فينوب حذف الحرف عن حذف الحركة» [Qaṭr p. 55][QN]; «يرفع بضمة مقدرة على الألف والواو والياء، وينصب بفتحة مقدرة على الألف، وظاهرة على الواو والياء، ويجزم بحذف الآخر» [NW 1:125][NW] |
| الأفعال الخمسة (الأمثلة الخمسة) | **ثبوت النون** (عن الضمة) | **حذف النون** (عن الفتحة) | — | **حذف النون** (عن السكون) | «ترفع بثبوت النون نيابة عن الضمة وتجزم وتنصب بحذفها نيابة عن السكون والفتحة» [Qaṭr p. 55][QN] |

**Table 1b. Conditions that move a word in or out of a class**

| Class | Condition | Otherwise | Source |
|---|---|---|---|
| الأسماء الخمسة | three: مفردة، مكبرة، مضافة; and the مضاف إليه is not ياء المتكلم | dual → declined as a dual; broken plural or diminutive or not مضاف → vowels; before ياء المتكلم → estimated vowels («والحركات مقدرة فيه كما تقدر في جميع الأسماء المضافة إلى الياء») | [Qaṭr pp. 46–47][QN] |
| الأسماء الخمسة: which words | «أبوه وأخوه وحموها وهنوه وفوه وذو مال»; the sixth, الهن, is declined with vowels by most («والأفصح استعمال الهن كغد») so some count five | — | [Qaṭr pp. 46–48][QN]; «أما كلمة "هن" فلا تكاد تستعمل الآن؛ ولذلك اشتهرت هذه الأسماء بأنها خمسة» [Rāj. p. 25](https://shamela.ws/book/9976/18) |
| كلا وكلتا | declined as duals only when مضاف to a pronoun | مضاف to a visible noun → «بحركات مقدرة في الألف لأنهما مقصوران» | [Qaṭr p. 48][QN] |
| اثنان واثنتان | declined as duals always, also in اثنا عشر | — | [Qaṭr pp. 48–49][QN] |
| الأفعال الخمسة | «كل فعل مضارع اتصلت به ألف الاثنين … أو واو الجمع … أو ياء المخاطبة» | — | [Qaṭr p. 55][QN]; NT p. 125 |
| جمع المؤنث السالم | the alif and tāʾ must both be added: أبيات، أموات، قضاة، غزاة take the fatḥa | — | [Qaṭr p. 51][QN] |
| ما لا ينصرف | loses the fatḥa-for-kasra with أل or in iḍāfa | — | [Qaṭr p. 52][QN]; NT p. 113 |

**Table 1c. The attached words (الملحقات): closed lists**

| Attached to | Members | Source |
|---|---|---|
| المثنى | «أربعة ألفاظ لفظين بشرط ولفظين بغير شرط»: كلا، كلتا (مضافتين إلى الضمير); اثنان، اثنتان | [Qaṭr p. 48][QN]; «وهو أربعة ألفاظ هي: (اثنان، واثنتان، وكلا، وكلتا)» NT p. 45 |
| المثنى (wider list) | adds «ما ثني من باب التغليب كالعمرين والأبوين والقمرين» and «ما سمي به من الأسماء المثناة كحسنين وزيدين» | [Jāmiʿ 2:12](https://shamela.ws/book/3284/231) |
| جمع المذكر السالم | أولو، عشرون وأخواته (إلى التسعين)، أهلون، وابلون، أرضون، سنون وبابه (عضون، عزون، ثبون، قلون…)، بنون، عليون «وما أشبهه مما سمي به من الجموع»; عالمون is in the matn | [Qaṭr pp. 48–50][QN] |
| جمع المذكر السالم (school list) | «أولو، بنون، أهلون، أرضون، عشرون وبابه، سنون، عالمون، ذوو», each with a reason («اسم جمع لا واحد له من لفظه», «ليس علما ولا صفة») | NT pp. 57–62 |
| جمع المذكر السالم (definition) | «ما ورد عن العرب مجموعا هذا الجمع، غير مستوف للشروط» | [Jāmiʿ 2:18–19](https://shamela.ws/book/3284/237); «فإذا فقد الاسم شرطا من الشروط السابقة وجمع مع ذلك جمع مذكر سالم، فإننا نسميه ملحقا بجمع المذكر السالم» [Rāj. p. 24](https://shamela.ws/book/9976/17) |
| جمع المؤنث السالم | two things: أولات («بمعنى صاحبات»), and «ما سمي به من هذا الجمع، مثل عرفات وأذرعات» | [Jāmiʿ 2:24–25](https://shamela.ws/book/3284/243); [Qaṭr p. 50][QN]; [NW 2:311][NW]; NT p. 71 |

**Table 1d. The formula, book by book** (the same fact in six voices)

| Book | Letter sign (dual, sound plural, five nouns) | Vowel for a vowel (fem. plural, diptote) | Five verbs |
|---|---|---|---|
| Ibn Qāsim (fullest) | «والزيدان فاعل مرفوع، وعلامة رفعه الألف نيابة عن الضمة لأنه مثنى، والنون عوض عن الحركة والتنوين في الاسم المفرد» [p. 30](https://shamela.ws/book/7368/26); «وعلامة رفعه الواو نيابة عن الضمة، لأنه جمع مذكر سالم» [p. 28](https://shamela.ws/book/7368/24); «وعلامة رفعه الواو، نيابة عن الضمة، لأنه من الأسماء الخمسة» [p. 29](https://shamela.ws/book/7368/25); «وعلامة نصبه الياء المفتوح ما قبلها المكسور ما بعدها، نيابة عن الفتحة، لأنه مثنى» [p. 33](https://shamela.ws/book/7368/29) | «والسموات: مفعول به منصوب، وعلامة نصبه الكسرة نيابة عن الفتحة، لأنه جمع مؤنث سالم» [p. 33](https://shamela.ws/book/7368/29); «وعلامة جره الفتحة نيابة عن الكسرة، لأنه اسم لا ينصرف، والمانع له من الصرف…» [p. 36](https://shamela.ws/book/7368/32) | «ويستوفون: فعل مضارع مرفوع، وعلامة رفعه ثبوت النون والواو فاعل» [p. 16](https://shamela.ws/book/7368/12) (no «لأنه من الأفعال الخمسة» in the sample) |
| Darwīsh | «خبر نحن مرفوع وعلامة رفعه الواو لأنه جمع مذكر سالم» [1:35](https://shamela.ws/book/2163/32); «مجرور وعلامة جره الياء لأنه جمع مذكر سالم» [1:15](https://shamela.ws/book/2163/12) | «مفعول به منصوب وعلامة نصبه الكسرة نيابة عن الفتحة لأنه جمع مؤنث سالم» [1:64](https://shamela.ws/book/2163/61); «وعلامة جره الفتحة نيابة عن الكسرة لأنه ممنوع من الصرف للعلمية والعجمة» [1:99](https://shamela.ws/book/2163/96) | «فعل مضارع وعلامة رفعه ثبوت النون لأنه من الأفعال الخمسة» [1:32](https://shamela.ws/book/2163/29); «مجزوم بلا وعلامة جزمه حذف النون لأنه من الأفعال الخمسة» [1:35](https://shamela.ws/book/2163/32) |
| al-Rājiḥī | «الطالبان: فاعل مرفوع بالألف لأنه مثنى», «المحتاجون: مبتدأ مرفوع بالواو لأنه جمع مذكر سالم», «أبوه: اسم صار مرفوع بالواو لأنه من الأسماء الستة» [p. 23](https://shamela.ws/book/9976/16) | «شجرات: مفعول به منصوب بالكسرة نيابة عن الفتحة؛ لأنه جمع مؤنث سالم», «أماكن: مجرور بفي وعلامة جره الفتحة نيابة عن الكسرة؛ لأنه ممنوع من الصرف» [p. 22](https://shamela.ws/book/9976/15) | «يطلبون: فعل مضارع مرفوع بثبوت النون لأنه من الأفعال الخمسة», «مجزوم بلم وعلامة جزمه حذف النون» [p. 23](https://shamela.ws/book/9976/16) |
| al-Naḥw al-Wāḍiḥ | «جوادان: فاعل مرفوع بالألف لأنه مثنى» [1:168][NW]; «السائحون: مبتدأ مرفوع بالواو لأنه جمع مذكر سالم» [1:172][NW]; «أخو: فاعل مرفوع بالواو لأنه من الأسماء الخمسة، وهو مضاف» [1:185][NW]; «جانبي: مجرور بعلى وعلامة جره الياء لأنه مثنى» [1:181][NW] | «الفائزات: مفعول به منصوب بالكسرة لأنه جمع مؤنث سالم» [1:176][NW]; «ومساجد مجرور بالباء، وعلامة جره الفتحة نيابة عن الكسرة لأنه ممنوع من الصرف» [1:376][NW] | «يلعبون: فعل مضارع مرفوع بثبوت النون لأنه من الأفعال الخمسة و"الواو" فاعل مبني على السكون في محل رفع» [1:158][NW] |
| al-Naḥw al-Taṭbīqī | «فتيان: فاعل مرفوع، وعلامة رفعه الألف؛ لأنه مثنى» p. 44; «المؤمنون: فاعل مرفوع، وعلامة رفعه الواو؛ لأنه جمع مذكر سالم» p. 53; «أبا: منادى منصوب، وعلامة نصبه الألف؛ لأنه من الأسماء الخمسة» p. 444 | «مكتبات: مفعول به منصوب وعلامة نصبه الكسرة؛ لأنه جمع مؤنث سالم» p. 72; «إبراهيم: اسم مجرور، وعلامة جره الفتحة؛ لأنه ممنوع من الصرف» p. 101 (never «نيابة عن» on the pages read) | «يؤمنون: فعل مضارع مرفوع؛ لتجرده من الناصب والجازم، وعلامة رفعه ثبوت النون؛ لأنه من الأفعال الخمسة», «منصوب بـ(أن)، وعلامة نصبه حذف النون؛ لأنه من الأفعال الخمسة» p. 126 |
| al-Jadwal | «خبر المبتدأ (أولئك) مرفوع وعلامة الرفع الواو لأنه جمع مذكر سالم» [1:45](https://shamela.ws/book/22916/30) (Q 2:5); «مضاف إليه مجرور وعلامة الجر الياء فهو مثنى» [1:159](https://shamela.ws/book/22916/144); «وعلامة الجر الياء فهو من الأسماء الخمسة» [1:185](https://shamela.ws/book/22916/170); often the sign alone: «(فتيان) فاعل مرفوع، وعلامة الرفع الألف» [6:426](https://shamela.ws/book/22916/2722), «(أبانا) اسم إن منصوب وعلامة النصب الألف» [6:385](https://shamela.ws/book/22916/2681) | «(الصالحات) مفعول به منصوب وعلامة نصبه الكسرة فهو جمع مؤنث سالم» [1:86](https://shamela.ws/book/22916/71) (Q 2:25); the sign alone: «(كلمات) مفعول به منصوب وعلامة نصبه الكسرة» [1:113](https://shamela.ws/book/22916/98) | «(يؤمنون) فعل مضارع مرفوع وعلامة رفعه ثبوت النون فهو من الأفعال الخمسة» [1:41](https://shamela.ws/book/22916/26) (Q 2:3) |
| al-Azharī, Tamrīn (shortest) | «و(أخو) فاعل جاء مرفوع بالواو و(بني) جمع ابن مضاف إليه مجرور بالياء» p. 15; «(أخو) فاعل جاء وعلامة رفعه الواو و(أبيك) مضاف إليه مجرور وعلامة جره الياء و(ذا) … وعلامة نصبه الألف» p. 17 | not seen on pp. 13–18 | not seen on pp. 13–18 |

**The attached words in the iʿrāb**

- «أولو: فاعل مرفوع، وعلامة رفعه الواو؛ لأنه ملحق بجمع المذكر السالم، وهو مضاف» — NT p. 57; the same formula for بنون، أهلون، أرضون، ثلاثون، أربعين، ستين، سنون، العالمين، ذوو — NT pp. 58–62
- «اثنتا: فاعل مرفوع، وعلامة رفعه الألف؛ لأنه ملحق بالمثنى، عشرة: مبني على الفتح لا محل له من الإعراب» — NT p. 45; «كلاهما: كلا: توكيد معنوي مرفوع، وعلامة رفعه الألف؛ لأنه ملحق بالمثنى، وهو مضاف» — NT p. 46
- «أولات: خبر كان منصوب، وعلامة نصبه الكسرة؛ لأنه ملحق بجمع المؤنث السالم» — NT p. 71
- «(العالمين) مضاف إليه مجرور وعلامة الجر الياء لأنه ملحق بجمع المذكر السالم» — [Jadwal 1:29](https://shamela.ws/book/22916/14) (Q 1:2); «(أربعين) مفعول به ثان منصوب وعلامة النصب الياء فهو ملحق بجمع المذكر السالم» — [Jadwal 1:132](https://shamela.ws/book/22916/117) (Q 2:51); «(اثنتا) فاعل مرفوع وعلامة الرفع الألف فهو ملحق بالمثنى (عشرة) جزء عددي مبني على الفتح لا محل له» — [Jadwal 1:145](https://shamela.ws/book/22916/130) (Q 2:60); the shortest form «وعلامة النصب الياء، ملحق بجمع المذكر» — [Jadwal 11:247](https://shamela.ws/book/22916/4500) (Q 35:1)
- «استشر ذوي الاختصاص: مفعول به منصوب بالياء لأنه ملحق بجمع المذكر السالم» — [Rāj. p. 25](https://shamela.ws/book/9976/18)
- Counts in the samples: «ملحق بجمع المذكر» 13 times and «ملحق بالمثنى» 3 times in al-Jadwal; 2 and 1 in Darwīsh — pages listed in the source key

**«نيابة عن»: who says it, and when**

- Counted in the samples: Ibn Qāsim 45 times (15 after a letter or the nūn, 11 after الكسرة or الفتحة); Darwīsh 4 times, all four after الكسرة or الفتحة and none after a letter; al-Jadwal 0 times in 486 pages — sample pages in the source key
- al-Rājiḥī and al-Naḥw al-Wāḍiḥ follow Darwīsh's habit: «نيابة عن» only where one vowel stands for another (fem. plural, diptote), and the bare class after a letter — [Rāj. pp. 22–23](https://shamela.ws/book/9976/15); [NW 1:376][NW] against [NW 1:168][NW]
- al-Jadwal once says «عوضا عن»: «فالممنوع من الصرف لا يجر دائما بالفتحة عوضا عن الكسرة» — [Jadwal 3:242](https://shamela.ws/book/22916/1230)
- Two shapes of the same statement: short, «مرفوع بالألف لأنه مثنى» ([Rāj. p. 23](https://shamela.ws/book/9976/16); [NW 1:168][NW]); long, «مرفوع، وعلامة رفعه الألف؛ لأنه مثنى» (NT p. 44). al-Rājiḥī states the rule of wording that separates iʿrāb from bināʾ: «مبني على الفتح، ولم نقل: مبني بالفتحة أو على الفتحة. ومرفوع بالضمة، ولم نقل: مرفوع بالضم أو على الضم» — [Rāj. p. 18](https://shamela.ws/book/9976/11)
- «وعلامة رفعه» against «وعلامة الرفع»: al-Jadwal's sample has the bare form 381 times and the form with the pronoun 32 times; Darwīsh (35) and Ibn Qāsim (60) use only the form with the pronoun — sample pages in the source key

**A follower of a word with a substitute sign takes the original sign**

- «مكتبات: مفعول به منصوب وعلامة نصبه الكسرة؛ لأنه جمع مؤنث سالم. كثيرة: نعت منصوب وعلامة نصبه الفتحة» — NT p. 72; «مواطن: اسم مجرور بفي وعلامة جره الفتحة؛ لأنه ممنوع من الصرف. كثيرة: نعت مجرور وعلامة جره الكسرة» — NT p. 114; al-Rājiḥī says why: «أعربنا الصفة حسب أصل الموصوف» — [Rāj. p. 22](https://shamela.ws/book/9976/15)

**Mapping onto the registry**

| Fact in the books | Registry today | What is missing |
|---|---|---|
| The sign itself | `attr/irab_sign`: damma, fatha, kasra, sukun, waw, alif, ya, thubut_nun, hadhf_nun, hadhf_harf_illa: complete against Table 1a | nothing |
| The class said after the sign («لأنه مثنى») | `attr/niyaba`: muthanna, jam_mudhakkar_salim, jam_muannath_salim, asma_khamsa, af_al_khamsa, mamnu_min_sarf | the seventh class, the weak-ending present, has no value; the three attached classes have none |
| «لأنه …» against «فهو …» | template `murab` has «لأنه {niyaba}» | al-Jadwal's «فهو …» is a second connective (a style choice, not a fact) |
| «نيابة عن الضمة» | none | a slot between sign and class; the value follows from the state (rafa → الضمة, nasb → الفتحة, jarr → الكسرة, jazm → السكون) |
| A verb's class («لأنه من الأفعال الخمسة») | value `af_al_khamsa` exists; term override «من الأفعال الخمسة» exists | template `verb` has no `{niyaba}` slot |

### Inferences

- The class named after a substitute sign is the word's declension class, a morphological fact. `attr/niyaba` records it a second time: four of its six values repeat `attr/number` (muthanna, the two sound plurals) or `attr/sarf` (mamnu). Only asma_khamsa and af_al_khamsa have no other home.
- «نيابة عن X» never needs recording: X is the original sign of the state. A projection can say it from `attr/inflection_state` alone, and a style setting can choose between Ibn Qāsim's habit (always), Darwīsh's (vowel for vowel only) and al-Jadwal's (never).
- The order of the full chain is fixed where it is attested: sign → «نيابة عن» → class → (for a diptote) cause. Section 3 gives the diptote chain.
- A mulḥaq needs its own value, not a flag on the base class, because the formula names it whole («ملحق بجمع المذكر السالم») and because the feminine-plural mulḥaq takes the kasra only in naṣb like its base.

### Gaps

- *al-Tuḥfa al-Saniyya* was not found online, so its end-of-chapter model iʿrābs could not be compared; Ibn Qāsim's Ḥāshiya stands in for the Ājurrūmiyya tradition.
- Tamrīn al-Ṭullāb was read only on pp. 13–18; its wording for a diptote and a sound feminine plural was not seen.
- Whether al-Jadwal ever writes «نيابة عن» outside the 486 pages sampled is unverified.

## 2. Estimated iʿrāb: the five kinds, the reason, and where the sign sits

### Takeaway

The books agree on five places of estimation (maqṣūr, manqūṣ, the noun before ياء المتكلم, the
present ending in alif, the present ending in wāw or yāʾ) and three reasons (التعذر، الثقل، اشتغال
المحل بحركة المناسبة). They differ on how to name the place: by the letter («على الألف», «على
الياء»), by position («على آخره»), or by what follows («على ما قبل ياء المتكلم»). A deleted letter
is named as deleted, with the cause of deletion.

### Cited Findings

**The closed list of what is estimated**

- «فالذي يقدر الإعراب خمسة أنواع»: the maqṣūr («ما يقدر فيه حركات الإعراب جميعها … الحرف الآخر منه لا يقبل الحركة لذاته»), the noun before ياء المتكلم («اشتغال آخر الاسم الذي قبلها بكسرة المناسبة منع من ظهور حركات الإعراب فيه»), the manqūṣ («ما يقدر فيه الضمة والكسرة فقط للاستثقال»), the verb in alif («ما تقدر فيه الضمة والفتحة للتعذر»), the verb in wāw or yāʾ («ما تقدر فيه الضمة فقط») — [Qaṭr p. 56][QN]
- The same five as a numbered list and a chart — NT pp. 31, 38
- Definitions: «الاسم المقصور: هو كل اسم معرب آخره ألف لازمة» NT p. 32; «الاسم المنقوص: هو كل اسم معرب آخره ياء لازمة مكسور ما قبلها» NT p. 33; «الاسم المنقوص هو اسم معرب آخره ياء ثابتة مكسور ما قبلها» [Jāmiʿ 1:107](https://shamela.ws/book/3284/100)
- Wider list: also «في المحكي، إن لم يكن جملة، وفيما يسمى به من الكلمات المبنية أو الجمل» — [Jāmiʿ 1:23](https://shamela.ws/book/3284/17); and after an extra preposition: «مرفوع بضمة مقدرة منع من ظهورها اشتغال المحل بحركة حرف الجر الزائد» — [Rāj. p. 33](https://shamela.ws/book/9976/26)
- al-Rājiḥī's three causes: «عدم صلاحية الحرف الأخير من الكلمة لتحمل علامة الإعراب», «وجود حرف يقتضي حركة معينة تناسبه», «وجود حرف جر زائد أو شبيه به» — [Rāj. p. 27](https://shamela.ws/book/9976/20)
- The two reasons defined: «ومعنى التعذر أنه لا يستطاع أبدا إظهار علامات الإعراب … ومعنى الثقل أن ظهور الضمة والكسرة على الواو والياء ممكن … لكن ذلك ثقيل مستبشع» — [Jāmiʿ 1:23–24](https://shamela.ws/book/3284/17)

**Table 2a. What is estimated, in which state, for what reason**

| Word | Rafʿ | Naṣb | Jarr | Jazm | Reason | Source |
|---|---|---|---|---|---|---|
| الاسم المقصور | ضمة مقدرة | فتحة مقدرة | كسرة مقدرة | — | التعذر | NT p. 32; [Qaṭr p. 56][QN] |
| الاسم المنقوص | ضمة مقدرة | **فتحة ظاهرة** («لخفتها») | كسرة مقدرة | — | الثقل | NT pp. 33–34; [Qaṭr p. 56][QN] |
| المنقوص النكرة (قاضٍ) | ضمة مقدرة على الياء المحذوفة | فتحة ظاهرة (قاضيًا) | كسرة مقدرة على الياء المحذوفة | — | الثقل | [Rāj. p. 29](https://shamela.ws/book/9976/22) |
| المضاف إلى ياء المتكلم | ضمة مقدرة | فتحة مقدرة | كسرة مقدرة (the majority) or كسرة ظاهرة (Ibn Mālik) | — | اشتغال المحل بحركة المناسبة | NT p. 35 and its note 2; [Jāmiʿ 1:24](https://shamela.ws/book/3284/18) |
| المضارع المعتل بالألف | ضمة مقدرة | فتحة مقدرة | — | حذف حرف العلة (a visible sign) | التعذر | NT pp. 36, 133–134 |
| المضارع المعتل بالواو أو الياء | ضمة مقدرة | **فتحة ظاهرة** | — | حذف حرف العلة | الثقل | NT pp. 37, 134–135 |
| ممنوع من الصرف مقصور (تقوى، مثنى) | ضمة مقدرة | فتحة مقدرة | **فتحة** مقدرة | — | التعذر | NT p. 103; [Rāj. p. 28](https://shamela.ws/book/9976/21) |
| منقوص ممنوع من الصرف (جوارٍ) | ضمة مقدرة على الياء المحذوفة | فتحة ظاهرة (جواريَ) | **فتحة** مقدرة على الياء المحذوفة | — | الثقل | [Rāj. p. 29](https://shamela.ws/book/9976/22); its tanwīn is «عوض من الياء المحذوفة» [Jāmiʿ 1:11](https://shamela.ws/book/3284/5) |
| بعد حرف جر زائد أو شبيه به | ضمة (or واو) مقدرة | فتحة (or ياء) مقدرة | — | — | اشتغال المحل بحركة حرف الجر الزائد | [Rāj. p. 33](https://shamela.ws/book/9976/26) |
| المحكي | ضمة مقدرة | — | — | — | حركة الحكاية | [Jāmiʿ 1:26](https://shamela.ws/book/3284/20) |

**Table 2b. Where the sign sits: every wording found**

| Place as worded | Used for | Quotation and source |
|---|---|---|
| على آخره | maqṣūr; the weak-ending present; any word | «الهدى: فاعل مرفوع، وعلامة رفعه الضمة المقدرة على آخره منع من ظهورها التعذر» NT p. 32; «يعفو … وعلامة رفعه الضمة المقدرة على آخره منع من ظهورها الثقل» NT p. 37; «منصوب … وعلامة نصبه الفتحة الظاهرة على آخره» NT p. 37; «بضمة مقدرة على آخره، منع من ظهورها حركة الحكاية» [Jāmiʿ 1:26](https://shamela.ws/book/3284/20) |
| على الألف | maqṣūr; the present in alif | «(هدى) خبر ثان … مرفوع وعلامة رفعه الضمة المقدرة على الألف منع من ظهورها التعذر» [Jadwal 1:39](https://shamela.ws/book/22916/24) (Q 2:2); «والفتى فاعل مرفوع، بضمة مقدرة على الألف، منع من ظهورها التعذر لأنه اسم مقصور» [IQ p. 23](https://shamela.ws/book/7368/19); «يرضى: فعل مضارع مرفوع بضمة مقدرة على الألف» [NW 1:172][NW] |
| على الياء | manqūṣ with its yāʾ; the present in yāʾ | «أيديكم: فاعل مرفوع، وعلامة رفعه الضمة المقدرة على الياء، منع من ظهورها الثقل» NT p. 33; «(تجري) فعل مضارع مرفوع وعلامة رفعه الضمة المقدرة على الياء» [Jadwal 1:86](https://shamela.ws/book/22916/71); «يختفي: فعل مضارع مرفوع بضمة مقدرة على الياء» [NW 1:127][NW] |
| على الواو | the present in wāw | «ويدعو: فعل مضارع مرفوع، وعلامة رفعه ضمة مقدرة على الواو منع من ظهورها الثقل» [IQ p. 24](https://shamela.ws/book/7368/20) |
| على الياء المحذوفة | manqūṣ with tanwīn | «جاء قاض: فاعل مرفوع بضمة مقدرة على الياء المحذوفة منع من ظهورها الثقل» [Rāj. p. 29](https://shamela.ws/book/9976/22); «(قاض) خبر أنت مرفوع، وعلامة الرفع الضمة المقدرة على الياء المحذوفة فهو اسم منقوص» [Jadwal 8:394](https://shamela.ws/book/22916/3545) (Q 20:72) |
| على الياء المحذوفة للتنوين | the same, cause of deletion named | «(ناج) خبر أن مرفوع وعلامة الرفع الضمة المقدرة على الياء المحذوفة للتنوين، فهو اسم منقوص» [Jadwal 6:434](https://shamela.ws/book/22916/2730) (Q 12:42) |
| على الألف المحذوفة لالتقاء الساكنين | maqṣūr with tanwīn (هدًى) | «(هدى) فاعل مرفوع وعلامة رفعه الضمة المقدرة على الألف المحذوفة لالتقاء الساكنين» [Darwīsh 1:88](https://shamela.ws/book/2163/85) (Q 2:38); al-Jadwal on the same word writes only «على الألف» [1:114](https://shamela.ws/book/22916/99) |
| على ما قبل ياء المتكلم | noun + ياء المتكلم | «أبي: فاعل مرفوع، وعلامة رفعه الضمة المقدرة على ما قبل ياء المتكلم، منع من ظهورها اشتغال المحل بحركة المناسبة، وياء المتكلم مضاف إليه» NT p. 35; «(هداي) مفعول تبع وعلامة نصبه الفتحة المقدرة على ما قبل ياء المتكلم» [Darwīsh 1:88](https://shamela.ws/book/2163/85); the matn of Ibn Qāsim's page: «فتقدر فيه الحركات الثلاث، على ما قبل ياء المتكلم» [IQ p. 24](https://shamela.ws/book/7368/20) |
| على ما قبل الياء | the same, shorter | «جاء صديقي: فاعل مرفوع بضمة مقدرة على ما قبل الياء منع من ظهورها اشتغال المحل بحركة المناسبة» [Rāj. p. 31](https://shamela.ws/book/9976/24) |
| على ما قبل الياء المحذوفة للتخفيف | the yāʾ itself deleted (ربِّ) | «(رب) منادى مضاف منصوب وعلامة النصب الفتحة المقدرة على ما قبل الياء المحذوفة للتخفيف.. و(الياء) المحذوفة مضاف إليه» [Jadwal 6:422](https://shamela.ws/book/22916/2718) (Q 12:33) |
| على الياء المدغمة في ياء المتكلم | manqūṣ, dual or sound plural + ياء المتكلم | «جاء محامي: فاعل مرفوع بضمة مقدرة على الياء "المدغمة في ياء المتكلم"»; «رأيت صديقي: مفعول به منصوب بالياء "المدغمة في ياء المتكلم"» [Rāj. p. 32](https://shamela.ws/book/9976/25); the reason given elsewhere is «سكون الإدغام» [Jāmiʿ 1:24–25](https://shamela.ws/book/3284/18) |
| على + the letter's own name | the older style | «منصوب على المفعولية وعلامة نصبه فتحة مقدرة على الباء الموحدة منع من ظهورها اشتغال آخر الكلمة بحركة المناسبة» Tamrīn pp. 8–9 (quoted in `docs/irab-wording-research.md`; not re-read) |
| no place | the short forms | «جاء القاضي: فاعل مرفوع بضمة مقدرة منع من ظهورها الثقل» [Rāj. p. 28](https://shamela.ws/book/9976/21); «(موسى) مفعول به منصوب وعلامة نصبه الفتحة المقدرة على الألف» without the reason [Jadwal 1:132](https://shamela.ws/book/22916/117) |

**The reason, as worded**

| Reason | Long form | Short form | Source |
|---|---|---|---|
| التعذر | «منع من ظهورها التعذر» | «للتعذر»: «وعلامة الجر الكسرة المقدرة على الألف للتعذر» | NT p. 32; [Jadwal 1:45](https://shamela.ws/book/22916/30) |
| الثقل | «منع من ظهورها الثقل» | «للثقل»: «الضمة المقدرة على آخره للثقل» | NT pp. 33, 134 |
| المناسبة | «منع من ظهورها اشتغال المحل بحركة المناسبة» | «منع ظهورها حركة المناسبة»; «يمنع من ظهورهما كسرة المناسبة» | NT p. 35; [Rāj. p. 25](https://shamela.ws/book/9976/18); [Jāmiʿ 1:24](https://shamela.ws/book/3284/18) |
| حرف الجر الزائد | «منع من ظهورها اشتغال المحل بحركة حرف الجر الزائد» | «منعت ظهورها كسرة حرف الجر الزائد» | [Rāj. p. 33](https://shamela.ws/book/9976/26); [NW 2:85][NW] |
| الحكاية | «منع من ظهورها حركة الحكاية» | — | [Jāmiʿ 1:26](https://shamela.ws/book/3284/20) |
| سكون الإدغام | «يمنع من ظهورهما سكون الإدغام» (manqūṣ + ياء المتكلم; the plural pronoun is the print's) | — | [Jāmiʿ 1:24–25](https://shamela.ws/book/3284/18) |

**The ending class said as the reason of the estimation**

- Ibn Qāsim adds the class after the reason: «وعلامة جره كسرة مقدرة على الألف، منع من ظهورها التعذر، لأنه اسم مقصور، معتل الآخر بالألف» — [IQ p. 23](https://shamela.ws/book/7368/19); «والقاضي فاعل مرفوع، وعلامة رفعه ضمة مقدرة على الياء منع من ظهورها الثقل، لأنه اسم منقوص، معتل الآخر بالياء» — [IQ p. 23](https://shamela.ws/book/7368/19)
- al-Jadwal adds it with «فهو»: «…الضمة المقدرة على الياء المحذوفة فهو اسم منقوص منون» — [Jadwal 7:98](https://shamela.ws/book/22916/2838) (Q 13:10); «وعلامة الجر الكسرة المقدرة على الياء المحذوفة فهو اسم منقوص» — [Jadwal 7:100](https://shamela.ws/book/22916/2840) (Q 13:11)
- Counts in the samples: «اسم مقصور» 14 and «اسم منقوص» 6 in Ibn Qāsim; «اسم منقوص» 8 and «اسم مقصور» 0 in al-Jadwal; «المقدرة على الألف» 51, «المقدرة على الياء» 39, «المقدرة على ما قبل» 31 and «على آخره» 0 in al-Jadwal — sample pages in the source key

**Estimated letters and estimated bināʾ exist too**

- A letter can be estimated: «مخلصين مبتدأ مرفوع بواو مقدرة منع من ظهورها اشتغال المحل بعلامة حرف الجر الزائد»; «خبر "ليس" منصوب بياء مقدرة» — [Rāj. p. 33](https://shamela.ws/book/9976/26)
- Bināʾ is estimated with the same vocabulary: «(استوى) فعل ماض مبني على الفتح المقدر على الألف» — [Jadwal 1:97](https://shamela.ws/book/22916/82); «سعى محمد إلى الخير: … مبني على الفتح المقدر منع من ظهوره التعذر» — [Rāj. p. 36](https://shamela.ws/book/9976/29); «(موسى) منادى مفرد علم مبني على الضم المقدر في محل نصب» — [Jadwal 1:137](https://shamela.ws/book/22916/122) (Q 2:55); «(تلك) اسم إشارة مبني على السكون الظاهر على الياء المحذوفة لالتقاء الساكنين» — [Jadwal 6:375](https://shamela.ws/book/22916/2671) (Q 12:1)

**Dual and sound plural before ياء المتكلم keep their letters**

- «ويعرب المثنى وجمع المذكر السالم - المضافان إلى ياء المتكلم - بالحروف، كما كانا يعربان قبل الإضافة إليها» — [Jāmiʿ 1:26](https://shamela.ws/book/3284/20); «جاء مهندسي: فاعل مرفوع بالواو "التي انقلبت ياء ثم أدغمت في ياء المتكلم، أصلها: مهندسوي"» — [Rāj. p. 32](https://shamela.ws/book/9976/25)

**Mapping onto the registry**

| Fact in the books | Registry today | What is missing |
|---|---|---|
| ظاهرة / مقدرة | `attr/inflection_kind`: zahir, muqaddar; `sign_kind` words for the three vowels and the sukūn | no «مقدرة» for a letter (واو مقدرة، ياء مقدرة: al-Rājiḥī) |
| The reason | `attr/taqdir_reason`: taadhdhur, thiqal, munasaba, harf_jarr_zaid, hikaya, jiwar (open) | سكون الإدغام (Jāmiʿ); حرف الجر الشبيه بالزائد (al-Rājiḥī) |
| The place | none | Table 2b; see section 4 for the closed list |
| The ending class («لأنه اسم مقصور») | none (the notes on taadhdhur and thiqal stand in) | see section 4 |
| Bināʾ estimated and placed | `attr/bina_marker` has no ظاهر/مقدر and no place | the same two slots as the sign |

### Inferences

- The place has two layers. The base is one of four: the last letter, the alif, the wāw, the yāʾ. On top comes at most one of: «المحذوفة» with its cause (للتنوين، لالتقاء الساكنين، للتخفيف), or the ياء المتكلم forms («على ما قبل ياء المتكلم»). «على آخره» and «على الألف» name the same place in a maqṣūr; the choice is a style (al-Naḥw al-Taṭbīqī always «على آخره»; al-Jadwal never, in the sample).
- The place follows from the ending class in every case but one: a learner must still say whether the last letter was deleted (قاضٍ against القاضي). So one attribute for the ending class plus the visible text would be enough to derive the place; recording the place by hand is the safer choice for an app that does not parse.
- The reason follows from the ending class too (maqṣūr → التعذر; manqūṣ → الثقل; ياء المتكلم → المناسبة), which is why `attr/taqdir_reason` has been standing in for the class.

### Gaps

- The dispute over the kasra before ياء المتكلم in jarr (ظاهرة for Ibn Mālik, مقدرة for the majority) is reported from NT p. 35 note 2 and Jāmiʿ 1:24; the primary texts (al-Ṣabbān, Ibn Hishām) were not opened.
- No book read gives a list of places as a list; Table 2b is collected from model iʿrābs.

## 3. The diptote: the substitute sign, the cause, and how the muʿribūn word them

### Takeaway

The causes are a closed set. The classical count is nine ʿilal, of which a word needs two, or one
that counts as two; the school books turn this into twelve named cases (three single causes, six
with العلمية, three with الوصفية). A muʿrib who names the cause writes «للعلمية والعجمة» or «فهو
على صيغة منتهى الجموع»; most stop at «لأنه ممنوع من الصرف»; al-Jadwal alone also flags a diptote in
rafʿ and naṣb, with «وامتنع من التنوين».

### Cited Findings

**The rule and the nine causes**

- «ما لا ينصرف وهو ما فيه علتان فرعيتان من علل تسع أو واحدة منها تقوم مقامها» — [Qaṭr p. 52][QN]
- The nine in a verse: «اجمع وزن عادلا أنث بمعرفة ركب وزد عجمة فالوصف قد كملا»: الجمع، وزن الفعل، العدل، التأنيث، التعريف (العلمية)، التركيب، زيادة الألف والنون، العجمة، الوصف — [Qaṭr p. 312][QN]; the same verse in [IQ p. 36](https://shamela.ws/book/7368/32)
- Which stand alone and which need a partner: «فألف التأنيث والجمع الذي لا نظير له في الآحاد كل منهما يتأثر بالمنع والبواقي لا بد من مجامعة كل علة منهن للصفة أو العلمية وتتعين العلمية مع التركيب والتأنيث والعجمة» — [Qaṭr p. 312][QN]
- Definition for teaching: «هو الاسم المعرب الذي لا يلحقه تنوين ولا كسر» — NT p. 101; «هو ما لا يجوز أن يلحقه تنوين ولا كسرة» — [Jāmiʿ 2:211](https://shamela.ws/book/3284/429)

**Table 3a. The closed set of causes**

| # | Cause as named | Example | Rule source | In an iʿrāb |
|---|---|---|---|---|
| 1 | ألف التأنيث الممدودة (one cause) | صحراء، شهداء، علماء | NT p. 102; [Jāmiʿ 2:211](https://shamela.ws/book/3284/429) | «(عن أشياء) … وعلامة الجر الفتحة فهو ممنوع من الصرف ملحق بالمنتهي بألف التأنيث الممدودة» [Jadwal 4:35](https://shamela.ws/book/22916/1451) (Q 5:101) |
| 2 | ألف التأنيث المقصورة (one cause) | سلمى، تقوى، سكارى | NT pp. 102–103 | «تقوى: اسم مجرور، وعلامة جره الفتحة؛ لأنه ممنوع من الصرف، والفتحة مقدرة على آخره منع من ظهورها التعذر» NT p. 103 |
| 3 | صيغة منتهى الجموع (one cause) | مساجد، مصابيح | NT p. 104; «كل جمع تكسير وقع بعد ألف تكسيره حرفان، أو ثلاثة أوسطها ساكن» | «(في مواطن) … وعلامة الجر الفتحة لامتناعه من الصرف فهو على صيغة منتهى الجموع» [Jadwal 5:311](https://shamela.ws/book/22916/2196) (Q 9:25); «والمانع له من الصرف، علة واحدة تقوم مقام علتين، وهي: صيغة منتهى الجموع» [IQ p. 36](https://shamela.ws/book/7368/32) |
| 4 | العلمية والتأنيث | فاطمة، مريم، مكة، حمزة | NT p. 105; [Jāmiʿ 2:212](https://shamela.ws/book/3284/430) | «(مصر) مفعول به منصوب، وامتنع من التنوين للعلمية والتأنيث» [Jadwal 7:67](https://shamela.ws/book/22916/2807) (Q 12:99) |
| 5 | العلمية وزيادة الألف والنون | عثمان، سليمان | NT p. 106 | «سليمان: اسم مجرور، وعلامة جره الفتحة؛ لأنه ممنوع من الصرف» NT p. 106 |
| 6 | العلمية والعجمة | إبراهيم، يوسف، فرعون | NT p. 107; condition: more than three letters, [Jāmiʿ 2:213](https://shamela.ws/book/3284/431) | «(إسرائيل) مضاف إليه مجرور وعلامة جره الفتحة فهو ممنوع من الصرف للعلمية والعجمة» [Jadwal 1:118](https://shamela.ws/book/22916/103) (Q 2:40) |
| 7 | العلمية ووزن الفعل | أحمد، يزيد | NT p. 108 | «والمانع له من الصرف: علتان فرعيتان من علل تسع، وهما: العلمية، ووزن الفعل» [IQ p. 37](https://shamela.ws/book/7368/33) |
| 8 | العلمية والتركيب المزجي | حضرموت، بعلبك | NT p. 108 (those ending in ويه are built on the kasr, p. 109) | «فبعلبك: اسم مجرور بالباء وعلامة جره الفتحة نيابة عن الكسرة لأنه اسم لا ينصرف والمانع له من الصرف، علتان فرعيتان من علل تسع وهما: العلمية والتركيب المزجي» [IQ p. 37](https://shamela.ws/book/7368/33) |
| 9 | العلمية والعدل | عمر، مضر، زحل | NT p. 109 | «مضر: اسم مجرور، وعلامة جره الفتحة؛ لأنه ممنوع من الصرف» NT p. 109 |
| 10 | الوصفية وزيادة الألف والنون | غضبان، سكران | NT p. 110 | «فسكران: مجرور بالباء وعلامة جره الفتحة نيابة عن الكسرة، والمانع الوصف، وزيادة الألف والنون» [IQ p. 38](https://shamela.ws/book/7368/34) |
| 11 | الوصفية ووزن الفعل (وزن أفعل) | أحمر، أحسن، أفضل | NT pp. 110–111 | «(بأحسن) … وعلامة الجر الفتحة فهو ممنوع من الصرف للوصفية ووزن أفعل» [Jadwal 3:118](https://shamela.ws/book/22916/1106) (Q 4:86); «وهما: الوصف ووزن الفعل» [IQ p. 37](https://shamela.ws/book/7368/33) |
| 12 | الوصفية والعدل | مثنى، ثلاث، رباع؛ أخر | NT pp. 111–112 | «(مثنى) نعت لأجنحة مجرور، وعلامة الجر الفتحة المقدرة على الألف، ممنوع من الصرف، صفة معدولة» [Jadwal 11:247](https://shamela.ws/book/22916/4500) (Q 35:1); «(أخر) … ومنع من التنوين لأنه نعت معدول عن لفظ آخر» [Jadwal 6:437](https://shamela.ws/book/22916/2733) (Q 12:43) |
| + | العلمية وألف الإلحاق | أرطى، ذفرى as names | only in [Jāmiʿ 2:218](https://shamela.ws/book/3284/436), which counts seven cases for a name | not seen in an iʿrāb |

- The chart of all twelve in one place («يمنع لعلة واحدة» three; «العلمية مع» six; «الوصفية مع» three) — NT p. 115; the same three groups as rules 155–157 — [NW 1:369–372][NW]
- A name of three letters with a silent middle may go either way: «إلا ما كان عربيا ثلاثيا ساكن الوسط، كدعد وهند وجمل، فيجوز منعه وصرفه» — [Jāmiʿ 2:212](https://shamela.ws/book/3284/430); «ويجوز في نحو هند وجهان» — [Qaṭr p. 312][QN]
- Six prophets' names are fully declined: «جميع أسماء الأنبياء المذكورة في القرآن ممنوعة من الصرف؛ للعلمية مع العجمة ما عدا ستة أعلام، هي: (محمد، صالح، شعيب، هود، نوح، لوط)» — NT p. 107
- A cause by exception: «(إبليس) … ومنع من الصرف للعلمية فقط شذوذا» (one view) — [Jadwal 1:109](https://shamela.ws/book/22916/94)

**Table 3b. The wording, from least to most**

| Level | Formula | Source |
|---|---|---|
| Sign only | «(فرعون) مضاف إليه مجرور وعلامة الجر الفتحة»; «(لجبريل) … وعلامة الجر الفتحة» | [Jadwal 1:131](https://shamela.ws/book/22916/116), [1:214](https://shamela.ws/book/22916/199) |
| Sign + class | «وعلامة جره الفتحة؛ لأنه ممنوع من الصرف»; «وعلامة الجر الفتحة فهو ممنوع من الصرف»; «وعلامة الجر الفتحة لامتناعه من الصرف»; «فهو ممنوع من التنوين»; several words at once: «وعلامة الجر الفتحة لأنها جميعا ممنوعة من الصرف» | NT p. 101; [Jadwal 1:196](https://shamela.ws/book/22916/181), [1:373](https://shamela.ws/book/22916/356), [1:184](https://shamela.ws/book/22916/169), [3:241](https://shamela.ws/book/22916/1229) |
| Sign + niyāba + class | «وعلامة جره الفتحة نيابة عن الكسرة؛ لأنه ممنوع من الصرف» | [Rāj. p. 22](https://shamela.ws/book/9976/15); [NW 1:376][NW] |
| Sign + class + cause | «وعلامة جره الفتحة فهو ممنوع من الصرف للعلمية والعجمة»; «وعلامة الجر الفتحة لامتناعه من الصرف للعلمية والعجمة» | [Jadwal 1:118](https://shamela.ws/book/22916/103), [1:108](https://shamela.ws/book/22916/93) |
| Sign + niyāba + class + cause | «وعلامة جره الفتحة نيابة عن الكسرة لأنه ممنوع من الصرف للعلمية والعجمة»; with the typo-like variant «نيابة على الكسرة» once | [Darwīsh 1:99](https://shamela.ws/book/2163/96), [1:90](https://shamela.ws/book/2163/87) |
| The scholastic chain | «وعلامة جره الفتحة نيابة عن الكسرة، لأنه اسم لا ينصرف، والمانع له من الصرف، علتان فرعيتان من علل تسع، وهما: الوصف ووزن الفعل» | [IQ p. 37](https://shamela.ws/book/7368/33) |
| With an estimated sign | «وعلامة جره فتحة مقدرة على الألف، وهذه الفتحة نيابة عن الكسرة، لأنه اسم لا ينصرف، والمانع له من الصرف علتان … الوصف، والعدل» | [IQ p. 37](https://shamela.ws/book/7368/33) |
| In rafʿ or naṣb (no substitute sign) | «(يوسف) فاعل مرفوع، وامتنع من التنوين للعلمية والعجمة»; «(إبليس) مستثنى بـ(إلا) منصوب ممتنع من التنوين للعلمية والعجمة» | [Jadwal 6:379](https://shamela.ws/book/22916/2675) (Q 12:4), [1:108](https://shamela.ws/book/22916/93) (Q 2:34) |
| In rafʿ or naṣb, the school books | nothing: «إبراهيم: فاعل مرفوع، وعلامة رفعه الضمة»; «مفعول به منصوب، وعلامة نصبه الفتحة» | NT p. 101 |
| With أل or as مضاف | the kasra, and nothing said: «المساجد: اسم مجرور، وعلامة جره الكسرة»; «خزائن: اسم مجرور، وعلامة جره الكسرة، وهو مضاف» | NT p. 113 |

- Counts in al-Jadwal's sample: «ممنوع من الصرف» 18, «لامتناعه من الصرف» 4, «امتنع / ممتنع / ممنوع / منع من التنوين» 11, «للعلمية والعجمة» 10, «للعلمية والتأنيث» 1 — sample pages in the source key
- al-Jadwal grows terser as it goes: «(بمصابيح) متعلق بـ(زينا)» with no sign and no cause — [Jadwal 15:16](https://shamela.ws/book/22916/5509) (Q 67:5)
- The cause is also given in the lexical note, away from the iʿrāb line: «(آدم): اسم علم أعجمي … وهو ممنوع من الصرف للعلمية والعجمة» under «اللغة» — [Darwīsh 1:80](https://shamela.ws/book/2163/77)

**Mapping onto the registry**

| Fact in the books | Registry today | What is missing |
|---|---|---|
| منصرف / ممنوع من الصرف | `attr/sarf`: munsarif, mamnu (never read); `attr/niyaba:mamnu_min_sarf` (read) | one of the two is redundant |
| The fatḥa for the kasra | `attr/irab_sign:fatha` with `inflection_state:jarr` | «نيابة عن الكسرة» (derivable) |
| The cause | none | Table 3a |
| «وامتنع من التنوين» in rafʿ and naṣb | nothing is said unless a substitute sign is recorded | a line that depends on `attr/sarf` alone |

### Inferences

- The cause is best held as two parts, the way every source names it: a base (العلمية or الوصفية, or none) and a partner. That gives 3 + 6 + 3 legal pairs and keeps illegal ones (الوصفية والعجمة) out.
- The diptote's sign is not a property of the word but of word plus context: with أل or iḍāfa the kasra returns. So `attr/sarf:mamnu` is the stable fact and the fatḥa-for-kasra is its result in one context; this is the strongest case in the registry for moving the class out of `attr/niyaba`.
- al-Jadwal's «وامتنع من التنوين…» shows that the class is worth saying even when no sign is substituted. Today the generator can only say a class as the reason for a substitute sign.

### Gaps

- Whether any muʿrib names the cause in the form «لأنه على وزن أفعل» or «لأنه منته بألف التأنيث» was not confirmed; al-Jadwal's forms are «للوصفية ووزن أفعل» and «ملحق بالمنتهي بألف التأنيث الممدودة».
- The conditions inside each cause (العجمة needs more than three letters; الوصف must be original and not take the tāʾ) were read only in the matn of Qaṭr p. 312, not in the commentary.

## 4. The registry's gaps: what the tradition calls each missing fact, and its closed set of values

### Takeaway

Each gap in the two audit notes has a settled name and a closed list in the books. Three of them
(«نيابة عن», the place for a present with a sound ending, the reason of estimation) follow from
facts already recorded and need no new attribute; four need a home (the ending class, the
attached classes, the diptote's cause, the place when a letter is deleted).

### Cited Findings

**Gap 1. `attr/niyaba` holds the declension classes**

- The tradition's name for the fact: the kind of declinable word (المعربات and their أنواع): «المعربات قسمان: قسم يعرب بالحركات، وقسم يعرب بالحروف» — [Āj. p. 8](https://shamela.ws/book/11371/5); the substitute-sign classes are «ما خرج عن الأصل», «سبعة أبواب» — [Qaṭr pp. 45–46][QN]
- Closed set, with existing ids:

| Value (the books' name) | Existing id | Note |
|---|---|---|
| الاسم المفرد | `attr/number:mufrad` | original signs |
| جمع التكسير | `attr/number:jam_taksir` | original signs |
| جمع المؤنث السالم | `attr/number:jam_muannath_salim`; `attr/niyaba:jam_muannath_salim` | held twice |
| المثنى | `attr/number:muthanna`; `attr/niyaba:muthanna` | held twice |
| جمع المذكر السالم | `attr/number:jam_mudhakkar_salim`; `attr/niyaba:jam_mudhakkar_salim` | held twice |
| الأسماء الخمسة | `attr/niyaba:asma_khamsa` | only here; a lexical class of five (six) words, under three conditions (Table 1b) |
| ما لا ينصرف | `attr/sarf:mamnu`; `attr/niyaba:mamnu_min_sarf` | held twice |
| الأفعال الخمسة | `attr/niyaba:af_al_khamsa` | only here; follows from the attached pronoun (ألف الاثنين، واو الجماعة، ياء المخاطبة) |
| المضارع المعتل الآخر | none (`attr/irab_sign:hadhf_harf_illa` is the sign) | the seventh class has no value |
| المضارع الصحيح الآخر الذي لم يتصل بآخره شيء | none | original signs |

**Gap 2. `attr/taqdir_reason` stands in for maqṣūr and manqūṣ; no ending class**

- The tradition's name: the kind of ending, «صحيح الآخر» against «معتل الآخر»: «والحركات تكون ظاهرة على آخر الاسم، إن كان صحيح الآخر، غير مضاف إلى ياء المتكلم … فإن كان معتل الآخر بالألف … وإن كان معتل الآخر بالياء» — [Jāmiʿ 2:210–211](https://shamela.ws/book/3284/428); the chapter title for nouns is «المقصور والممدود والمنقوص» — [Jāmiʿ 1:101](https://shamela.ws/book/3284/94)
- It is said in the iʿrāb as a reason: «لأنه اسم مقصور، معتل الآخر بالألف»; «لأنه اسم منقوص، معتل الآخر بالياء» — [IQ p. 23](https://shamela.ws/book/7368/19); «فهو اسم منقوص» — [Jadwal 8:394](https://shamela.ws/book/22916/3545); for a verb: «لأنه فعل مضارع معتل الآخر بالياء» — [IQ p. 18](https://shamela.ws/book/7368/14)
- Closed set:

| For | Values | Effect on the iʿrāb | Source |
|---|---|---|---|
| Noun | صحيح الآخر | visible signs | [Jāmiʿ 2:210](https://shamela.ws/book/3284/428) |
| Noun | مقصور (آخره ألف لازمة) | three vowels estimated, للتعذر | NT p. 32 |
| Noun | منقوص (آخره ياء لازمة مكسور ما قبلها) | ḍamma and kasra estimated, للثقل; yāʾ dropped under tanwīn in rafʿ and jarr | NT p. 33; [Jāmiʿ 1:107](https://shamela.ws/book/3284/100) |
| Noun | ممدود | no effect on the sign by itself; with ألف التأنيث الممدودة it is a diptote cause | NT p. 102 |
| Verb (present) | صحيح الآخر | visible signs; jazm by sukūn | [Āj. p. 8](https://shamela.ws/book/11371/5) |
| Verb (present) | معتل الآخر بالألف | ḍamma and fatḥa estimated, للتعذر; jazm by deleting the letter | NT p. 133 |
| Verb (present) | معتل الآخر بالواو | ḍamma estimated, للثقل; fatḥa visible; jazm by deleting the letter | NT p. 134 |
| Verb (present) | معتل الآخر بالياء | the same | NT p. 134 |
| A state, not a class | مضاف إلى ياء المتكلم | three vowels estimated, للمناسبة | NT p. 35 |

- The same split decides the bināʾ of the past and the imperative («فإن كان معتل الآخر بالألف، كرمى، ودعا، بني على فتح مقدر على آخره»; the imperative «على حذف آخره، إن كان معتل الآخر») — [Jāmiʿ 2:162–164](https://shamela.ws/book/3284/380)

**Gap 3. No mulḥaq value**

- The tradition's name: «الملحق بالمثنى», «الملحق بجمع المذكر السالم», «الملحق بجمع المؤنث السالم» (chapter headings) — [Jāmiʿ 2:12](https://shamela.ws/book/3284/231), [2:18](https://shamela.ws/book/3284/237), [2:24](https://shamela.ws/book/3284/243); NT pp. 45, 57, 71; the older phrasing is «ما حمل عليه» («وحملوا عليه في ذلك أربعة ألفاظ») — [Qaṭr p. 48][QN]
- Closed set: three values, one per base class; members in Table 1c
- Formula: «لأنه ملحق بالمثنى» / «لأنه ملحق بجمع المذكر السالم» / «لأنه ملحق بجمع المؤنث السالم» — NT pp. 45, 57, 71; «فهو ملحق بالمثنى» — [Jadwal 1:145](https://shamela.ws/book/22916/130)

**Gap 4. No diptote cause**

- The tradition's name: the مانع (pl. موانع) or علّة of ṣarf: «باب موانع صرف الاسم تسعة» — [Qaṭr p. 311][QN]; «علتان فرعيتان من علل تسع» — [Qaṭr p. 52][QN]; «والمانع له من الصرف» — [IQ p. 36](https://shamela.ws/book/7368/32)
- Closed set: nine ʿilal; as legal combinations, the twelve of Table 3a (plus Jāmiʿ's ألف الإلحاق)

**Gap 5. No place for the sign**

- The tradition has no single term seen on the pages read; the books say «مقدرة على …» and speak of «محل الإعراب»: «الحرف الأخير من الكلمة هو محل الإعراب» — [Rāj. p. 27](https://shamela.ws/book/9976/20); «حركة البناء - كحركة الإعراب - لا تكون إلا على الأحرف الأخيرة من الكلمة» — [Jāmiʿ 2:162](https://shamela.ws/book/3284/380)
- Closed set, collected from Table 2b and section 5:

| Layer | Values |
|---|---|
| Base | على آخره · على الألف · على الواو · على الياء |
| The letter deleted | على الياء المحذوفة · على الألف المحذوفة · على الواو المحذوفة (bināʾ of دعَوا: [Rāj. p. 37](https://shamela.ws/book/9976/30)) · على حرف العلة المحذوف ([Jāmiʿ 2:163](https://shamela.ws/book/3284/381)) |
| Cause of the deletion | للتنوين · لالتقاء الساكنين · للتخفيف · لاتصاله بواو الجماعة |
| Before the speaker's yāʾ | على ما قبل ياء المتكلم (= على ما قبل الياء) · على ما قبل الياء المحذوفة · على الياء المدغمة في ياء المتكلم |

- `docs/decisions.md` (the TODO the audit cites) lists five: على آخره، على الألف، على الواو، على الياء، على ما قبل ياء المتكلم. The books add the deleted-letter forms, which are the usual wording for قاضٍ and for خلَوا — [Rāj. p. 29](https://shamela.ws/book/9976/22); [Jadwal 1:61](https://shamela.ws/book/22916/46)

**Gap 6. No «نيابة عن»**

- The tradition's name: «النيابة», «العلامات الفروع» against «العلامات الأصول» — [Qaṭr p. 45][QN]
- Closed set of pairs (substitute → original), all from [Qaṭr pp. 46–55][QN] and [IQ pp. 28–33](https://shamela.ws/book/7368/24):

| State | Original | Substitutes |
|---|---|---|
| رفع | الضمة | الواو · الألف · ثبوت النون |
| نصب | الفتحة | الألف · الياء · الكسرة · حذف النون |
| جر | الكسرة | الياء · الفتحة |
| جزم | السكون | حذف النون · حذف حرف العلة |

**Gap 7. The verb template has no niyāba slot**

- What a muʿrib says of a verb after the sign: the class «لأنه من الأفعال الخمسة» — NT p. 126; [Rāj. p. 23](https://shamela.ws/book/9976/16); [NW 1:158][NW]; [Darwīsh 1:32](https://shamela.ws/book/2163/29); «فهو من الأفعال الخمسة» — [Jadwal 1:41](https://shamela.ws/book/22916/26); and of an imperative: «فعل أمر مبني على حذف النون لأن مضارعه من الأفعال الخمسة» — [Darwīsh 1:53](https://shamela.ws/book/2163/50)
- What else a verb's line carries that the template lacks: the place and reason of an estimated sign («وعلامة رفعه الضمة المقدرة على آخره منع من ظهورها الثقل» NT p. 37); the reason of rafʿ («مرفوع؛ لتجرده من الناصب والجازم» NT p. 36, already known to the project); the place of a built present («فعل مضارع مبني على الفتح لاتصاله بنون التوكيد في محل جزم بلا الناهية» [NW 1:118][NW])
- A fully worked case where the sign is there but deleted: «(يسجنن) مضارع مرفوع وعلامة الرفع ثبوت النون وقد حذفت لتوالي الأمثال والواو المحذوفة لالتقاء الساكنين … فاعل» — [Jadwal 6:424](https://shamela.ws/book/22916/2720) (Q 12:35)

**Gap 8. `attr/sarf` and `attr/number` are never read**

- Where the books say number: as the reason of a letter sign (Table 1d); as what decides the bināʾ of a vocative and of the noun of لا (section 5); in agreement (section 7)
- Where the books say ṣarf: as the reason of the fatḥa in jarr; in al-Jadwal also in rafʿ and naṣb («وامتنع من التنوين…», Table 3b); as what a manqūṣ plural keeps («جوار … بفتحة مقدرة», [Rāj. p. 29](https://shamela.ws/book/9976/22))
- Morphology proper sits in a separate block in al-Jadwal, not in the iʿrāb line: under «الصرف:» each word gets its class, source verb, bāb and pattern, e.g. «(أحرص) اسم تفضيل من فعل حرص يحرص باب ضرب وباب فرح، وزنه أفعل» — [Jadwal 1:213](https://shamela.ws/book/22916/198); «(أربعين)، اسم من أسماء ألفاظ العقود في الأعداد، وهو ملحق بجمع المذكر» — [Jadwal 1:133](https://shamela.ws/book/22916/118). In 178 such blocks of the sample the opening labels were: جمع 110, «فيه إعلال» 75, مصدر (سماعي / قياسي / ميمي) 82, اسم جامد 33, اسم فاعل 31, صفة مشبهة 21, اسم تفضيل 6, اسم مكان 6, اسم مفعول 4, اسم جمع 4, اسم مصدر 4

### Inferences

- One reading of the eight gaps together: the registry records the *result* (sign, reason of estimation, substitute class) where the books reason from the *class of the word* (number class, ending class, ṣarf class, attached pronoun) to the result. Recording the class once would let the sign, «نيابة عن», the reason and, mostly, the place be said or checked from it, without the app parsing anything: the learner still enters the class.
- Derivable, so no new attribute is needed: «نيابة عن X» (from state); the reason of estimation (from ending class); the base place (from ending class); the bināʾ marker of a vocative or of the noun of لا (from number class, section 5).
- Not derivable, so they need a recorded value: the ending class itself; whether the last letter is deleted and why; mulḥaq membership; the diptote's cause; whether a five-noun meets its three conditions.
- al-Jadwal's separate «الصرف» block supports the registry's present choice to keep derived-noun classes out of the iʿrāb line (`ar: null` in `proj/irab_word`): the class is said, but elsewhere.

### Gaps

- No source read gives a name for "the place of the sign" as a category; «محل الإعراب» (al-Rājiḥī) is the nearest and means the last letter, not the list.
- Whether the five nouns should be a value of the declension class or a lexical group was not settled by any source; the books treat them as a class of words with conditions.

## 5. Bināʾ decided by form: the past, the imperative, the built present, the vocative and the noun of لا

### Takeaway

What a built word is built on is decided by its form, never by its role: for the past and the
imperative by what is attached to it and by its last letter; for the vocative and the noun of لا
by the noun's number class («يبنى على ما يرفع به», «على ما ينصب به»). Each is a small closed table.

### Cited Findings

**Table 5a. The past tense** («له ثلاث حالات الضم والفتح والسكون», [Qaṭr p. 27][QN])

| Attached | Built on | Wording in an iʿrāb | Source |
|---|---|---|---|
| nothing (sound ending) | الفتح | «فعل ماض مبني على الفتح» | NT p. 19; [Rāj. p. 36](https://shamela.ws/book/9976/29) |
| nothing, ends in alif (رمى، دعا، استوى) | الفتح المقدر | «مبني على الفتح المقدر على الألف» [Jadwal 1:97](https://shamela.ws/book/22916/82); «مبني على الفتح المقدر منع من ظهوره التعذر» [Rāj. p. 36](https://shamela.ws/book/9976/29); rule «بني على فتح مقدر على آخره» [Jāmiʿ 2:162](https://shamela.ws/book/3284/380) | as cited |
| تاء التأنيث الساكنة | الفتح | «قالت: فعل ماض مبني على الفتح، والتاء حرف للتأنيث مبني على السكون» NT p. 26; with a weak ending (رمت): «على فتح مقدر على الألف المحذوفة لالتقاء الساكنين» [Jāmiʿ 2:162](https://shamela.ws/book/3284/380) | as cited |
| ألف الاثنين | الفتح | «الطالبان فهما: فعل ماض مبني على الفتح، والألف ضمير مبني على السكون في محل رفع فاعل» | [Rāj. p. 36](https://shamela.ws/book/9976/29); NT p. 19 |
| ضمير نصب (ـني، ـك، ـه، ـنا) | الفتح | (rule only) | NT p. 19 and its note 1 |
| ضمير رفع متحرك: تاء الفاعل، نا الفاعلين، نون النسوة | السكون | «فعل ماض مبني على السكون لاتصاله بضمير رفع متحرك» [Rāj. p. 37](https://shamela.ws/book/9976/30); [Darwīsh 1:15](https://shamela.ws/book/2163/12); «مبني على السكون لاتصاله بضمير الرفع» [Jadwal 1:35](https://shamela.ws/book/22916/20) (Q 1:7); bare «فعل ماض مبني على السكون و"نا" فاعل» [NW 1:122][NW] | as cited |
| واو الجماعة (sound ending) | الضم | «فعل ماض مبني على الضم لاتصاله بواو الجماعة» [Rāj. p. 37](https://shamela.ws/book/9976/30); [Darwīsh 1:77](https://shamela.ws/book/2163/74); «مبني على الضم و(الواو) فاعل» [Jadwal 1:99](https://shamela.ws/book/22916/84) | as cited |
| واو الجماعة, ends in alif (خلَوا، اشترَوا، مشَوا) | الضم المقدر على الألف المحذوفة | «(خلوا) فعل ماض مبني على الضم المقدر على الألف المحذوفة لالتقاء الساكنين» [Jadwal 1:61](https://shamela.ws/book/22916/46) (Q 2:14); the same words in [Darwīsh 1:38](https://shamela.ws/book/2163/35); al-Rājiḥī names the root letter instead: «مشوا: فعل ماض مبني على الضم على الياء المحذوفة لاتصاله بواو الجماعة» [p. 37](https://shamela.ws/book/9976/30) | as cited |
| واو الجماعة, ends in wāw or yāʾ (دعُوا، رضُوا) | ضم مقدر على حرف العلة المحذوف | «فبناء مثل ما ذكر، إنما هو ضم مقدر على حرف العلة المحذوف لاجتماع الساكنين» | [Jāmiʿ 2:163](https://shamela.ws/book/3284/381) |

- The rule in one line: «وبناؤه على الفتح كضرب إلا مع واو الجماعة فيضم كضربوا أو الضمير المرفوع المتحرك فيسكن كضربت» — [Qaṭr p. 26][QN]
- Why the vowel before the wāw in رمَوا is not the bināʾ: «حركة البناء - كحركة الإعراب - لا تكون إلا على الأحرف الأخيرة من الكلمة والحرف الأخير هنا محذوف» — [Jāmiʿ 2:162](https://shamela.ws/book/3284/380)
- The passive past keeps the same rule: «(رزقوا) فعل ماض مبني للمجهول مبني على الضم» — [Jadwal 1:86](https://shamela.ws/book/22916/71)

**Table 5b. The imperative** («يبنى الأمر على ما يجزم به مضارعه», NT p. 21; [Rāj. p. 38](https://shamela.ws/book/9976/31))

| Form | Built on | Wording | Source |
|---|---|---|---|
| sound ending, nothing attached | السكون | «اغفر: فعل أمر مبني على السكون» NT p. 26 | NT p. 20; [Jāmiʿ 2:164](https://shamela.ws/book/3284/382) |
| + نون النسوة | السكون | (rule) «إن اتصل بنون النسوة، نحو (اكتبن)» | [Jāmiʿ 2:164](https://shamela.ws/book/3284/382); NT p. 20 |
| weak ending, nothing attached | حذف حرف العلة (حذف آخره) | «(اهد) فعل أمر دعائي مبني على حذف حرف العلة» [Jadwal 1:33](https://shamela.ws/book/22916/18) (Q 1:6); «اعف: فعل أمر مبني على حذف حرف العلة» NT p. 26; the school book names the letter: «مبني على حذف الألف / الواو / الياء» [NW 1:112–113][NW] | as cited |
| + ألف الاثنين، واو الجماعة، ياء المخاطبة | حذف النون | «(آمنوا) فعل أمر مبني على حذف النون و(الواو) فاعل» [Jadwal 1:59](https://shamela.ws/book/22916/44); «اذكروا: فعل أمر مبني على حذف النون لاتصاله بواو الجماعة» [Darwīsh 1:90](https://shamela.ws/book/2163/87); «مبني على حذف النون لأن مضارعه من الأفعال الخمسة» [Darwīsh 1:53](https://shamela.ws/book/2163/50) | as cited |
| + نون التوكيد المباشرة | الفتح | (rule) «وعلى الفتح، إن اتصلت به إحدى نوني التوكيد» | [Jāmiʿ 2:164](https://shamela.ws/book/3284/382); NT p. 20 |
| + ضمير نصب | unchanged (أكرمني: السكون; اهدني: حذف حرف العلة) | (rule) | NT p. 20 |

- Qaṭr counts three states, without the nūn of emphasis: «حكم فعل الأمر في الأصل البناء على السكون … وقد يبنى على حذف آخره وذلك إن كان معتلا … وقد يبنى على حذف النون» — [Qaṭr p. 31][QN]; Jāmiʿ and NT count four — [Jāmiʿ 2:164](https://shamela.ws/book/3284/382); NT p. 20
- The Kufan view that the imperative is jussive, not built: «يرى الكوفيون أن فعل الأمر مجزوم وليس مبنيا» — [Rāj. p. 38 n. 1](https://shamela.ws/book/9976/31); the matn of the Ājurrūmiyya words it that way: «والأمر: مجزوم أبدا» — [Āj. p. 10](https://shamela.ws/book/11371/7)

**Table 5c. The present tense**

| Form | Status | Wording | Source |
|---|---|---|---|
| + نون النسوة | مبني على السكون, with a place | «ويرعن فعل مضارع مبني على السكون لاتصاله بنون الإناث التي هي في محل رفع على الفاعلية» Tamrīn p. 15; «(يضفن) … فعل مضارع مبني على السكون لاتصاله بالنون النائبة عن الفاعل والفعل في موضع نصب بأن» Tamrīn p. 16; «يرضعن: فعل مضارع مبني على السكون» NT p. 26 | rule: [Qaṭr p. 35][QN]; [Jāmiʿ 2:165](https://shamela.ws/book/3284/383) |
| + نون التوكيد المباشرة (ثقيلة أو خفيفة) | مبني على الفتح, with a place | «تعذبن: فعل مضارع مبني على الفتح لاتصاله بنون التوكيد في محل جزم بلا الناهية» [NW 1:118][NW]; «وأصلب: فعل مضارع مبني على الفتح، لاتصاله بنون التوكيد الثقيلة، محله رفع» [IQ p. 16](https://shamela.ws/book/7368/12); «نخرجن: فعل مضارع مبني على الفتح، والنون حرف للتوكيد مبني على الفتح» NT p. 26 | rule: [Qaṭr p. 35][QN] |
| نون التوكيد not touching (ألف الاثنين، واو الجماعة or ياء المخاطبة between, spoken or deleted) | معرب | «(يسجنن) مضارع مرفوع وعلامة الرفع ثبوت النون وقد حذفت لتوالي الأمثال والواو المحذوفة لالتقاء الساكنين … فاعل» [Jadwal 6:424](https://shamela.ws/book/22916/2720) (Q 12:35) | rule: «واحترزت بذكر المباشرة من نحو … لتبلون … فإما ترين» [Qaṭr p. 35][QN]; [Jāmiʿ 2:165–166](https://shamela.ws/book/3284/383) |
| anything else | معرب | — | [Jāmiʿ 2:161](https://shamela.ws/book/3284/379) |

- The built present keeps a position: «ويكون رفعه ونصبه وجزمه حينئذ محليا» — [Jāmiʿ 2:165](https://shamela.ws/book/3284/383); «إن كان المضارع مبنيا وسبق بناصب كان مبنيا في محل نصب … وإن سبق بجازم، كان مبنيا في محل جزم» — NT p. 23 n. 1

**Table 5d. The vocative** («والمفرد المعرفة يبنى على ما يرفع به», [Qaṭr p. 204][QN])

| The munādā | Number class or ending | Status | Wording | Source |
|---|---|---|---|---|
| مفرد علم، نكرة مقصودة | مفرد، جمع تكسير، جمع مؤنث سالم | مبني على الضم في محل نصب | «يا رجل: منادى مبني على الضم في محل نصب»; «يا معلمات: منادى مبني على الضم في محل نصب» NT p. 442; «(آدم) منادى مفرد علم مبني على الضم في محل نصب» [Jadwal 1:106](https://shamela.ws/book/22916/91) (Q 2:33); «(أي) منادى نكرة مقصودة مبني على الضم في محل نصب» [Jadwal 6:437](https://shamela.ws/book/22916/2733) | as cited |
| the same | مثنى | مبني على الألف في محل نصب | «يا رجلان: منادى مبني على الألف في محل نصب» | NT p. 442 |
| the same | جمع مذكر سالم | مبني على الواو في محل نصب | «يا مهندسون: منادى مبني على الواو في محل نصب» | NT p. 442 |
| the same | مقصور (يا موسى، يا فتى) | مبني على الضم المقدر | «(موسى) منادى مفرد علم مبني على الضم المقدر في محل نصب» [Jadwal 1:137](https://shamela.ws/book/22916/122) (Q 2:55) | as cited |
| the same | built before the call (يا سيبويه، يا هذا) | ضمة مقدرة | «إنه مبني على ضمة مقدرة، منع من ظهورها حركة البناء الأصلية» | [Jāmiʿ 3:149–150](https://shamela.ws/book/3284/700) |
| مضاف، شبيه بالمضاف، نكرة غير مقصودة | any | معرب منصوب, with the sign of its class | «أولي: منادى منصوب، وعلامة نصبه الياء؛ لأنه ملحق بجمع المذكر السالم»; «أبا: منادى منصوب، وعلامة نصبه الألف؛ لأنه من الأسماء الخمسة»; «طالبات: منادى منصوب، وعلامة نصبه الكسرة؛ لأنه جمع مؤنث سالم» NT p. 444; «(أبانا) منادى مضاف منصوب وعلامة النصب الألف» [Jadwal 6:388](https://shamela.ws/book/22916/2684) | as cited |

- The rule as stated: «فإذا وجب في الاسم هذان الأمران [إفراده وتعريفه] استحق أن يبنى على ما يرفع به لو كان معربا تقول يا زيد بالضم ويا زيدان بالألف ويا زيدون بالواو» — [Qaṭr p. 204][QN]; «وبناؤه على ما يرفع به من ضمة أو ألف أو واو» — [Jāmiʿ 3:149](https://shamela.ws/book/3284/700)
- Five kinds of munādā: «المفرد المعرفة، والنكرة المقصودة، والنكرة غير المقصودة، والمضاف، والشبيه بالمضاف» — [Jāmiʿ 3:148](https://shamela.ws/book/3284/699); NT p. 441
- A dual or plural name called by name becomes a نكرة مقصودة: «إذا ثني العلم أو جمع زالت عنه العلمية وصار نكرة، فإذا نودي تعرف بالنداء» — NT p. 442 n. 1

**Table 5e. The noun of لا النافية للجنس** («يبنى على ما ينصب به لو كان معربا», [Qaṭr p. 167][QN])

| The noun | Number class | Status | Source |
|---|---|---|---|
| مفرد (not مضاف, not like one) | مفرد، جمع تكسير | مبني على الفتح: لا رجلَ، لا رجالَ | [Qaṭr p. 167][QN] |
| the same | مثنى، جمع مذكر سالم | مبني على الياء: لا رجلين، لا مسلمين | [Qaṭr p. 167][QN]; «وإن كان ينصب بالياء لأنه مثنى أو جمع مذكر سالم بني على الياء» [NW 2:146][NW] |
| the same | جمع مؤنث سالم | مبني على الكسر, and الفتح is allowed: «بني على الكسر وقد يبنى على الفتح نحو لا مسلمات في الدار» | [Qaṭr p. 167][QN]; [Jāmiʿ 2:333](https://shamela.ws/book/3284/550) |
| مضاف، شبيه بالمضاف | any | معرب منصوب: لا صاحبَ علم ممقوت؛ لا طالعا جبلا حاضر | [Qaṭr p. 166][QN]; [Jāmiʿ 2:333](https://shamela.ws/book/3284/550) |

- In an iʿrāb: «(ريب) اسم لا مبني على الفتح في محل نصب» — [Jadwal 1:38](https://shamela.ws/book/22916/23) (Q 2:2); the same formula at [1:104](https://shamela.ws/book/22916/89), [7:17](https://shamela.ws/book/22916/2757), [7:59](https://shamela.ws/book/22916/2799)
- The rule in the school book: «ينصب اسمها إذا كان مضافا، أو شبيها بالمضاف، ويبنى على ما ينصب به إذا كان مفردا» — [NW 2:146][NW]
- Its three conditions (the particle negates the genus; both parts indefinite; the noun first and next to it) — [Qaṭr p. 166][QN]; [NW 2:146][NW]

**Other form-decided bināʾ met on the way**

- Compound numbers 11–19: «يبنى على فتح الجزأين، ويكون في محل رفع أو نصب، أو جر»: «ثلاثة عشر: فاعل مبني على فتح الجزأين في محل رفع»; except اثنا عشر: «اثنا: فاعل مرفوع، علامة رفعه الألف؛ لأنه ملحق بالمثنى، عشر: مبني على الفتح لا محل له من الإعراب» — NT pp. 499–500; al-Jadwal's wording: «(أحد عشر) جزءان عدديان مبنيان على الفتح في محل نصب مفعول به» — [Jadwal 6:379](https://shamela.ws/book/22916/2675) (Q 12:4)
- A name ending in ويه is built on the kasr in every position: «سيبويه: فاعل مبني على الكسر في محل رفع» — NT p. 109

**Mapping onto the registry**

| Fact in the books | Registry today | What is missing |
|---|---|---|
| What the word is built on | `attr/bina_marker`: damm, fath, kasr, sukun, hadhf_nun, hadhf_harf_illa, ma_yurfa_bih, ma_yunsab_bih, fath_juzayn | the letters a vocative or a noun of لا is built on (الألف، الواو، الياء): the muʿrib names the letter, and «على ما يرفع به» is the rule, not the iʿrāb |
| Why («لاتصاله ب…») | `attr/bina_reason`: damir_raf_mutaharrik, waw_jamaa, nun_niswa, nun_tawkid, iltiqa_sakinayn (open) | «لأن مضارعه من الأفعال الخمسة» (Darwīsh, for the imperative); the reason is otherwise complete |
| Estimated bināʾ and its place | none | «المقدر», «على الألف», «على الألف المحذوفة لالتقاء الساكنين» |
| The built present's position | `in_place` template («في محل …») exists for built words | nothing new; the verb template must allow it for a مضارع |
| What decides the marker | chosen by hand | attached pronoun and ending class (past, imperative); number class (vocative, noun of لا) |

### Inferences

- `ma_yurfa_bih` and `ma_yunsab_bih` are names of rules. No model iʿrāb read uses them in a word's line: every one names the actual marker (الضم، الألف، الواو; الفتح، الياء، الكسر). With the number class recorded, the marker follows: مفرد / جمع تكسير / جمع مؤنث سالم → الضم (vocative) or الفتح (لا; الكسر for the fem. plural); مثنى → الألف or الياء; جمع مذكر سالم → الواو or الياء.
- The past tense's marker follows from two facts the learner already shows when splitting a word: which pronoun is attached, and whether the verb ends in a weak letter. A check ("you chose السكون but nothing is attached") needs no parsing, only the split.
- Estimated bināʾ uses the estimated sign's whole vocabulary (المقدر، على الألف، المحذوفة، منع من ظهوره التعذر), so one place attribute can serve both.

### Gaps

- No model iʿrāb of a noun of لا in the dual or plural («مبني على الياء لأنه مثنى في محل نصب») was found; the wording in Table 5e is the rule's, not a muʿrib's. al-Naḥw al-Taṭbīqī has no chapter on لا النافية للجنس (its contents, pp. 594–599).
- The present with نون النسوة was not looked up in al-Jadwal; the wording comes from al-Azharī and the school books.

## 6. The government (ʿamal) of derived nouns and the maṣdar

### Takeaway

Seven kinds of noun govern like their verb («يعمل عمل فعله سبعة»). Whether one of them takes a
subject or an object in a given sentence depends on morphological facts: its class, whether it
has أل, its tense sense, and what it leans on. The muʿribūn mark the result by naming the
governor's class on the governed word: «فاعل لاسم الفاعل», «مفعول به للمصدر».

### Cited Findings

**Table 6a. Who governs what, and on what conditions**

| Governor | Governs | Conditions | Source |
|---|---|---|---|
| اسم الفعل (three kinds: ماض هيهات، أمر صه، مضارع وي) | what its verb governs; its pronoun never shows | never deleted; never after its governed word («ولا يحذف ولا يتأخر عن معموله … ولا يبرز ضميره») | [Qaṭr pp. 255–257][QN] |
| المصدر | a subject (often as its مضاف إليه) and an object | eight in Qaṭr; the first: a verb with أن or ما can replace it; and it is not مصغر، مضمر، محدود (by a تاء of once), منعوت قبل العمل، محذوف، مفصول من المعمول، مؤخر عنه | «إن حل محله فعل مع أن أو مع ما ولم يكن مصغرا ولا مضمرا ولا محدودا ولا منعوتا قبل العمل ولا محذوفا ولا مفصولا من المعمول ولا مؤخرا عنه» [Qaṭr p. 260][QN] |
| المصدر: three shapes | مضاف (most common), منون (the most regular by analogy), بأل (rare) | «وإعماله مضافا أكثر … ومنونا أقيس … وبأل شاذ» | [Qaṭr p. 260][QN]; [Jāmiʿ 3:277](https://shamela.ws/book/3284/827) |
| المصدر: what does not govern | — | «لا يعمل المصدر المؤكد، ولا المبين للنوع، ولا المصغر، ولا ما لم يرد به الحدث» | [Jāmiʿ 3:278](https://shamela.ws/book/3284/828) |
| المصدر الميمي | like the maṣdar | — | [Jāmiʿ 3:279](https://shamela.ws/book/3284/829) |
| اسم المصدر | like the maṣdar, but rarely | «يعمل عمل المصدر الذي هو بمعناه، وبشروطه، غير أن عمله قليل» | [Jāmiʿ 3:279](https://shamela.ws/book/3284/829) |
| اسم الفاعل بأل | subject and object | none: «فإن كان بأل عمل مطلقا» (any tense, leaning on nothing) | [Qaṭr pp. 269–270][QN] |
| اسم الفاعل مجرد من أل | subject and object | two: present or future sense; and leaning on نفي، استفهام، مخبر عنه or موصوف («فبشرطين كونه حالا أو استقبالا واعتماده على نفي أو استفهام أو مخبر عنه أو موصوف»); Jāmiʿ adds a fifth support, صاحب الحال | [Qaṭr pp. 269–271][QN]; [Jāmiʿ 3:280–281](https://shamela.ws/book/3284/830) |
| صيغ المبالغة (فعّال، فعول، مفعال often; فعيل، فعِل rarely) | like اسم الفاعل | the same conditions: «وهي في التفصيل والاشتراط كاسم الفاعل سواء»; the Kufans deny it | [Qaṭr pp. 270, 276][QN]; [Jāmiʿ 3:281](https://shamela.ws/book/3284/831) |
| اسم المفعول | a نائب فاعل | as اسم الفاعل: «يعمل اسم المفعول عمل الفعل المجهول، فيرفع نائب الفاعل … وشروط إعماله كما مر في اسم الفاعل تماما» | [Jāmiʿ 3:282](https://shamela.ws/book/3284/832); [Qaṭr p. 277][QN] |
| الصفة المشبهة | its governed word in one of three cases: رفع as فاعل (or بدل); نصب as تمييز (if indefinite) or على التشبيه بالمفعول به (if definite); جر by iḍāfa | the governed word never comes before it and is never unrelated to the described noun («ولا يتقدمها معمولها ولا يكون أجنبيا») | [Qaṭr p. 277][QN]; four ways counted in [Jāmiʿ 3:282–283](https://shamela.ws/book/3284/832) |
| اسم التفضيل | a hidden pronoun always; a visible subject only in مسألة الكحل; never an object | «لا ينصب المفعول به مطلقا … يرفع الضمير المستتر باتفاق»; «ولا يرفع أكثرهم بأفعل الاسم الظاهر إلا في مسألة الكحل» | [Qaṭr p. 282][QN]; [Jāmiʿ 3:283](https://shamela.ws/book/3284/833) |

- Dual and plural participles govern like the singular: «والمثنى والجمع، من اسم الفاعل وصيغ المبالغة، يعملان كالمفرد منهما» — [Jāmiʿ 3:281](https://shamela.ws/book/3284/831)
- A maṣdar joined to its subject or object: «وإذا أضيف المصدر إلى فاعله جره لفظا، وكان مرفوعا حكما (أي في محل رفع)، ثم ينصب المفعول به … وإذا أضيف إلى مفعوله جره لفظا، وكان منصوبا حكما» — [Jāmiʿ 3:278–279](https://shamela.ws/book/3284/828)
- A participle is never joined to its subject: «ولا تجوز إضافته إلى فاعله، كما يجوز ذلك في المصدر» — [Jāmiʿ 3:280](https://shamela.ws/book/3284/830)
- A follower of the joined word may take either case: «جاز في التابع الجر مراعاة للفظ، والرفع أو النصب مراعاة للمحل» — [Jāmiʿ 3:279](https://shamela.ws/book/3284/829)
- The related noun and the nisba adjective also raise a نائب فاعل: «والمراد بشبه الفعل المجهول اسم المفعول، والاسم المنسوب إليه» — [Jāmiʿ 2:246](https://shamela.ws/book/3284/463)

**The false iḍāfa (الإضافة اللفظية)**

- Definition: «وضبطها المصنف بما إذا كان المضاف وصفا يشبه يفعل … وهو كل اسم فاعل أو مفعول بمعنى الحال أو الاستقبال أو صفة مشبهة» — [IA 3:45][IA]; «وضابطها أن يكون المضاف اسم فاعل أو مبالغة اسم فاعل، أو اسم مفعول، أو صفة مشبهة، بشرط أن تضاف هذه الصفات إلى فاعلها أو مفعولها في المعنى» — [Jāmiʿ 3:208](https://shamela.ws/book/3284/759)
- Its effect: «لا تفيد تعريف المضاف ولا تخصيصه وإنما الغرض منها التخفيف في اللفظ، بحذف التنوين أو نوني التثنية والجمع» — [Jāmiʿ 3:208](https://shamela.ws/book/3284/759); so the مضاف stays indefinite and can describe an indefinite noun or be a حال — [Jāmiʿ 3:208–209](https://shamela.ws/book/3284/759)
- Its other names: «الإضافة المجازية», «غير المحضة», against «المعنوية / الحقيقية / المحضة» — [Jāmiʿ 3:208–209](https://shamela.ws/book/3284/759)
- It allows أل on the مضاف under conditions (مثنى, جمع مذكر سالم, or the مضاف إليه has أل): «المكرما سليم», «المكرمو علي», «الكاتب الدرس» — [Jāmiʿ 3:210](https://shamela.ws/book/3284/761)
- A maṣdar's iḍāfa is true, not false: «فإن كان المضاف غير وصف أو وصفا غير عامل فالإضافة محضة كالمصدر» — [IA 3:45][IA]

**Table 6b. How the muʿribūn word it**

| Case | Wording | Source |
|---|---|---|
| Subject of an active participle | «ثوره: ثور فاعل لاسم الفاعل قبله، وهو مضاف والضمير بعده مضاف إليه» | [NW 2:259][NW] |
| the same | «(لون) فاعل لاسم الفاعل فاقع مرفوع» | [Jadwal 1:163](https://shamela.ws/book/22916/148) (Q 2:69) |
| Object of an active participle | «الأرض مفعول به لاسم الفاعل» | [NW 2:259][NW] |
| the same, the governor quoted | «(خليفة) مفعول به لاسم الفاعل جاعل، منصوب» | [Jadwal 1:99](https://shamela.ws/book/22916/84) (Q 2:30); «(رسلا) مفعول به لاسم الفاعل جاعل» [Jadwal 11:247](https://shamela.ws/book/22916/4500) |
| the same, the class as a reason | «(خليفة) مفعول به لجاعل لأنه اسم فاعل» | [Darwīsh 1:77](https://shamela.ws/book/2163/74) |
| Object of a maṣdar | «(العجل) مفعول به للمصدر اتخاذ» | [Jadwal 1:135](https://shamela.ws/book/22916/120) (Q 2:54); «مفعول به للمصدر: اتخاذ» [Darwīsh 1:103](https://shamela.ws/book/2163/100) |
| A maṣdar joined to its subject, then its object | «و(الله) مضاف إليه مجرور بالكسرة من إضافة المصدر إلى فاعله و(عبده) مفعول ذكر منصوب بالفتحة» | Tamrīn p. 15 |
| A maṣdar joined to its object | «و(الحرف) مضاف إليه من إضافة المصدر إلى مفعوله بعد حذف الفاعل» | Tamrīn p. 14 |
| Deputy subject inside a passive participle | «واسم المفعول صلتها والعائد إليها ضمير مستتر فيه مرفوع على النيابة عن الفاعل» | Tamrīn p. 18 |
| Attachment to a participle, with the class as reason | «و(لشبه) متعلق بمبني لأنه اسم مفعول» | Tamrīn p. 14 |
| Subject of a ṣifa mushabbaha | «لسانه: لسان فاعل للصفة المشبهة، والهاء ضمير مضاف إليه» | [NW 2:275][NW] |
| Tamyīz after a ṣifa mushabbaha or an أفعل | «مراسا تمييز» [NW 2:275][NW]; «(أكثر) خبر مرفوع … (مالا) تمييز منصوب» [Jadwal 8:185](https://shamela.ws/book/22916/3337) (Q 18:34) | as cited |
| اسم الفعل | «(هيت) اسم فعل ماض بمعنى تهيأت»; in the note «أو اسم فعل أمر بمعنى أقبل أو أسرع، والفاعل أنت» | [Jadwal 6:405](https://shamela.ws/book/22916/2701) (Q 12:23) |
| The class of the governor on its own line | «(أحسن) اسم تفضيل خبر النقص»; «(أشهر) اسم تفضيل خبر قصرها» | Tamrīn p. 16 |

**Mapping onto the registry**

| Fact in the books | Registry today | What is missing |
|---|---|---|
| The governing classes | `class/ism_fiil`, `class/masdar`, `class/masdar_mimi`, `class/ism_masdar`, `class/ism_fail`, `class/sighat_mubalagha`, `class/ism_maful`, `class/sifa_mushabbaha`, `class/ism_tafdil`; `role/amil_wasf` accepts all but masdar_mimi and ism_masdar | masdar_mimi and ism_masdar as governors (Jāmiʿ 3:279) |
| «فاعل لاسم الفاعل», «مفعول به للمصدر» | the role is said, the governor's class is hidden (`class/ism_fail: {ar: null}` and the rest in `proj/irab_word`) | a governed word's line cannot name its governor's class |
| Conditions (أل, tense sense, support) | none; `attr/definiteness:bi_al` exists | tense sense of a participle; what it leans on |
| الإضافة اللفظية / المعنوية | none seen in the two audit notes | a two-valued fact on the iḍāfa; it decides `attr/definiteness` of the مضاف (false iḍāfa does not make it definite) |
| The joined word's double status (مجرور لفظا، مرفوع محلا) | `attr/inflection_state` against `attr/position` already separate form from place | nothing new: this is the registry's existing split |
| التشبيه بالمفعول به | not checked in roles.yaml (out of scope here) | to be confirmed by the registry's owner |

### Inferences

- The derived-noun class is exactly the fact that is hidden in the iʿrāb of the word itself and spoken in the iʿrāb of the word it governs. The projection needs the class of the *governor*, reached through `role/amil_wasf` or a drawn `rel/amil`, not a change to the word's own line.
- The conditions of ʿamal are advisory material, not wording: no muʿrib read states them in a line (only Darwīsh's «لأنه اسم فاعل» comes close). They suit the registry's advisory layer: "an اسم فاعل without أل governs only with a present or future sense and a support".
- The false iḍāfa is the one place where a morphological class changes a syntactic feature the registry already derives: `attr/definiteness` says a composition "inherits from the mudaf ilayh"; for a participle joined to its object that inheritance is wrong (Jāmiʿ 3:208).

### Gaps

- No model iʿrāb was found with «نائب فاعل لاسم المفعول» in those words, or with «من إضافة اسم الفاعل إلى مفعوله»; al-Azharī's maṣdar formulas suggest the pattern but the participle forms are unverified.
- The eight conditions of the maṣdar were read in the matn of Qaṭr (p. 260); the commentary on each was not read through.
- Sharḥ Ibn ʿAqīl's chapters on إعمال المصدر and إعمال اسم الفاعل were located but not read.

## 7. Agreement, the number and its counted noun, transitivity, the passive, and أفعل التفضيل

### Takeaway

Agreement in Arabic grammar is a set of rules graded واجب / جائز / ممتنع, and each rule is keyed
to morphological facts the registry already names: gender (with حقيقي / مجازي), number class,
rational or not, and whether the agreeing word raises a hidden pronoun or a visible noun. The
number system and أفعل التفضيل are two small closed tables. Transitivity is a three-step scale
that fixes the object count and, through the passive, what becomes the نائب فاعل.

### Cited Findings

**Table 7a. Verb and subject**

| Rule | Grade | Source |
|---|---|---|
| The verb stays singular before a dual or plural subject: «الفعل يجب أن يبقى معه بصيغة الواحد، وإن كان مثنى أو مجموعا» | واجب (the other is «لغة ضعيفة»: أكلوني البراغيث) | [Jāmiʿ 2:239](https://shamela.ws/book/3284/456); «ولا تلحقه علامة تثنية ولا جمع بل يقال قام رجلان ورجال ونساء كما يقال قام رجل» [Qaṭr p. 180][QN] |
| Masculine verb: the subject is masculine singular, dual or sound masculine plural | واجب | [Jāmiʿ 2:240](https://shamela.ws/book/3284/457) |
| Masculine verb: a feminine subject is cut off from the verb by إلا («ما قام إلا فاطمة») | واجب | [Jāmiʿ 2:240](https://shamela.ws/book/3284/457); [IA 2:89][IA] |
| Feminine verb: the subject is a visible, truly feminine noun next to the verb (singular, dual or sound feminine plural) | واجب | [Jāmiʿ 2:241](https://shamela.ws/book/3284/458); [IA 2:88][IA] |
| Feminine verb: the subject is a hidden pronoun going back to a feminine, true or figurative («خديجة ذهبت، والشمس تطلع») | واجب | [Jāmiʿ 2:241](https://shamela.ws/book/3284/458); [IA 2:88][IA] |
| Feminine verb (by تاء or نون النسوة): the subject is a pronoun going back to a sound feminine plural, or to a broken plural of feminines or of non-rational masculines («الجمال تسير أو يسرن») | واجب | [Jāmiʿ 2:241](https://shamela.ws/book/3284/458) |
| Either: a visible figuratively feminine subject («طلعت الشمس، وطلع الشمس») | جائز; feminine is better | [Jāmiʿ 2:241](https://shamela.ws/book/3284/458); [IA 2:89][IA] |
| Either: a truly feminine subject separated from the verb by something other than إلا | جائز; feminine is better | [Jāmiʿ 2:242](https://shamela.ws/book/3284/459); [IA 2:89][IA] |
| Either: a separate feminine pronoun («إنما قام، أو إنما قامت هي») | جائز; masculine is better | [Jāmiʿ 2:242](https://shamela.ws/book/3284/459) |
| Either: نعم، بئس، ساء with a feminine subject | جائز | [Jāmiʿ 2:242](https://shamela.ws/book/3284/459); [IA 2:95][IA] |
| Either: a masculine noun pluralised with alif and tāʾ («الطلحات») | جائز; masculine is better | [Jāmiʿ 2:242](https://shamela.ws/book/3284/459) |
| Either: a broken plural, of masculines or feminines («جاء، أو جاءت الفواطم، أو الرجال») | جائز | [Jāmiʿ 2:242](https://shamela.ws/book/3284/459); «فإثبات التاء لتأوله بالجماعة وحذفها لتأوله بالجمع» [IA 2:95][IA] |
| Either: a pronoun going back to a broken plural of rational masculines («الرجال جاءوا، أو جاءت») | جائز; the plural pronoun is better | [Jāmiʿ 2:242](https://shamela.ws/book/3284/459) |
| Either: a word attached to a sound plural («جاء أو جاءت البنون»; «قامت، أو قام البنات») | جائز | [Jāmiʿ 2:242–243](https://shamela.ws/book/3284/459) |
| Either: an اسم جمع or an اسم جنس جمعي («جاء، أو جاءت النساء، أو القوم … قال، أو قالت العرب») | جائز | [Jāmiʿ 2:243](https://shamela.ws/book/3284/460) |
| A sound masculine plural with a feminine verb | ممتنع (Kufans allow it) | «لم يجز اقتران الفعل بالتاء فتقول قام الزيدون ولا يجوز قامت الزيدون» [IA 2:94][IA]; [Jāmiʿ 2:240](https://shamela.ws/book/3284/457) |
| A sound feminine plural | feminine verb is the sounder view in Jāmiʿ («فالأصح تأنيثه»); Ibn ʿAqīl treats it like a broken plural (either) | [Jāmiʿ 2:241](https://shamela.ws/book/3284/458); [IA 2:95][IA]; Qaṭr sides with Jāmiʿ: «إلا جمعي التصحيح فكمفرديهما» [Qaṭr p. 180][QN] |

- The نائب فاعل takes every one of these rules: «كل ما تقدم من أحكام الفاعل يجب أن يراعى مع نائبه … وأن يؤنث فعله إن كان هو مؤنثا، وأن يكون فعله موحدا، وإن كان هو مثنى أو مجموعا» — [Jāmiʿ 2:253](https://shamela.ws/book/3284/470)
- A مضاف may borrow gender from its مضاف إليه when it can be dropped («قطعت بعض أصابعه»); following the مضاف is better — [Jāmiʿ 3:210–211](https://shamela.ws/book/3284/761)

**Table 7b. Mubtadaʾ and khabar; naʿt and manʿūt**

| Pair | Agrees in | Grade | Source |
|---|---|---|---|
| خبر مفرد with its مبتدأ | number and gender: «وجوب مطابقته للمبتدأ إفرادا وتثنية وجمعا وتذكيرا وتأنيثا» | واجب | [Jāmiʿ 2:259](https://shamela.ws/book/3284/476) |
| نعت حقيقي (raises a hidden pronoun) | four of ten: case; definiteness; gender; number («طابق المنعوت في أربعة من عشرة») | واجب | [IA 3:192–194][IA]; [Jāmiʿ 3:224](https://shamela.ws/book/3284/775) |
| نعت سببي (raises a visible noun) | two of five: case and definiteness only; gender follows the noun after it; always singular («وإذا رفع ظاهرا طابقه في اثنين من خمسة» (Ibn ʿAqīl); «ويراعى في تأنيثه وتذكيره ما بعده. ويكون مفردا دائما» (Jāmiʿ)) | واجب | [IA 3:193–194][IA]; [Jāmiʿ 3:224](https://shamela.ws/book/3284/775) |
| نعت سببي that carries the manʿūt's pronoun («الرجلان الكريما الأب») | everything, like a real naʿt | واجب | [Jāmiʿ 3:225](https://shamela.ws/book/3284/776) |
| The governing principle | «فحكمه فيها حكم الفعل»: the naʿt behaves as a verb would in its place | — | [IA 3:193][IA] |
| عطف البيان with its متبوع | case, number, gender, definiteness | واجب | [Jāmiʿ 3:241](https://shamela.ws/book/3284/792) |

**Four exceptions to naʿt agreement** («واعلم أنه يستثنى من ذلك أربعة أشياء», [Jāmiʿ 3:225–226](https://shamela.ws/book/3284/776))

| Exception | Rule | Grade |
|---|---|---|
| Patterns that serve both genders: فعول (= فاعل), فعيل (= مفعول), مفعال, مفعيل, مِفعَل | one form for masculine and feminine: «رجل غيور، وامرأة غيور» | واجب |
| A maṣdar used as a description («رجل عدل … ونساء عدل») | one form for all numbers and genders | واجب |
| The naʿt of a plural of non-rational things | either plural or feminine singular: «خيول سابقات، وخيول سابقة»; also for a rational plural that is not a sound masculine plural («الأمم الغابرة») | جائز |
| The naʿt of an اسم جمع | singular by its form or plural by its meaning: «قوم صالح وقوم صالحون» | جائز |

**Table 7c. The number and the counted noun**

| Number | Gender against the counted noun | The counted noun (تمييز) | Iʿrāb of the number | Source |
|---|---|---|---|---|
| 1, 2 | agrees, in every position (single, compound, coordinated) | none: «لا تمييز لهما» (NT p. 498) | declined; اثنان as a dual | [Qaṭr p. 310][QN]; [NW 2:362][NW]; NT pp. 494, 498 |
| 3–9 | reversed, in every position: «يؤنث مع المذكر ويذكر مع المؤنث دائما» | plural, majrūr by iḍāfa: «تمييزها جمع مجرور، ويعرب مضافا إليه مجرورا» (NT p. 498) | declined | [Qaṭr p. 310][QN]; NT pp. 495, 498; [Jāmiʿ 3:116–117](https://shamela.ws/book/3284/667) |
| 10 | reversed when single; agrees when compound | as 3–9 when single | declined when single | [Qaṭr p. 311][QN]; [NW 2:362][NW]; NT pp. 496–497 |
| 11, 12 | both parts agree | singular, manṣūb | 11 built on the fatḥ of both parts; 12: first part as a dual, second built on the fatḥ with no place | NT pp. 494, 499–500; [Jāmiʿ 1:17–18](https://shamela.ws/book/3284/11) |
| 13–19 | first part reversed, عشر agrees | singular, manṣūb: «وأما مع أحد عشر إلى تسعة وتسعين، فالتمييز مفرد منصوب» | built on the fatḥ of both parts, in a place | [Jāmiʿ 3:117](https://shamela.ws/book/3284/668); NT pp. 495, 499–500 |
| 20–90 (ألفاظ العقود) | one form for both genders | singular, manṣūb | attached to the sound masculine plural (واو / ياء) | [NW 2:362][NW]; NT pp. 60, 497–499 |
| 21–99 (coordinated) | the unit follows its own rule (1, 2 agree; 3–9 reversed) | singular, manṣūb | each part declined | NT pp. 494–496, 499 |
| 100, 1000 and their multiples | one form | singular, majrūr by iḍāfa: «تمييزها مفرد مجرور» | declined | NT pp. 497–499; «مائة وألفا … لا يضافان إلا إلى مفرد» [IA 4:68–69][IA] |
| Ordinal on فاعل (ثالث، رابع) | agrees always: «على القياس دائما» | — | declined; built on the fatḥ of both parts when compound | [Qaṭr pp. 310–311][QN]; [Jāmiʿ 1:17–18](https://shamela.ws/book/3284/11) |

- The gender is taken from the singular: «عند الحكم على المعدود بالتذكير أو التأنيث يرجع إلى المفرد»: «ثلاث قواعد» because قاعدة is feminine; «خمسة جنيهات» because جنيه is masculine — NT p. 496
- With 3–10 a plural of paucity is preferred where one exists: «لم يضف العدد في الغالب إلا إلى جمع القلة» — [IA 4:68][IA]
- With 3–10 an اسم جمع or اسم جنس is joined by مِن, not iḍāfa: «فإن كان اسم جمع أو اسم جنس، جر بمن … كثلاثة من القوم» — [Jāmiʿ 3:117](https://shamela.ws/book/3284/668)
- The shīn of عشرة: open with a masculine counted noun, silent with a feminine — NT p. 497; [Jāmiʿ 1:18](https://shamela.ws/book/3284/12)
- In an iʿrāb: «(أحد عشر) جزءان عدديان مبنيان على الفتح في محل نصب مفعول به (كوكبا) تمييز منصوب» — [Jadwal 6:379](https://shamela.ws/book/22916/2675); «(سبع) مفعول به منصوب (بقرات) مضاف إليه مجرور» — [Jadwal 6:437](https://shamela.ws/book/22916/2733); «(أربعين) مفعول به ثان … (ليلة) تمييز منصوب» — [Jadwal 1:132](https://shamela.ws/book/22916/117); «طلاب: مضاف إليه مجرور، وعلامة جره الكسرة»; «مهندسا: تمييز منصوب، وعلامة نصبه الفتحة» — NT pp. 498–499

**Table 7d. Transitivity and the object count**

| Class | Definition or members | Source |
|---|---|---|
| لازم (قاصر، غير متعد) | «ما لا يتعدى أثره فاعله، ولا يتجاوزه إلى المفعول به» | [Jāmiʿ 1:46](https://shamela.ws/book/3284/39); [IA 2:145–146][IA] |
| متعد (واقع، مجاوز) | «ما يتعدى أثره فاعله، ويتجاوزه إلى المفعول به»; test: it takes the هاء of the object («الباب أغلقته») | [Jāmiʿ 1:34](https://shamela.ws/book/3284/27); [IA 2:146][IA] |
| متعد بنفسه / متعد بغيره | by itself, or through a preposition (then the مجرور is «مفعول به غير صريح», «مجرور لفظا بحرف الجر، منصوب محلا») | [Jāmiʿ 1:34–35](https://shamela.ws/book/3284/27) |
| The scale | «ينقسم الفعل المتعدي إلى ثلاثة أقسام. متعد إلى مفعول به واحد، ومتعد إلى مفعولين، ومتعد إلى ثلاثة مفاعيل» | [Jāmiʿ 1:35](https://shamela.ws/book/3284/28) |
| Two objects, not from a mubtadaʾ and khabar | أعطى، سأل، منح، منع، كسا، ألبس، علّم | [Jāmiʿ 1:35](https://shamela.ws/book/3284/28) |
| Two objects, from a mubtadaʾ and khabar | أفعال القلوب: رأى، علم، درى، وجد، ألفى، تعلّم، ظن، خال، حسب، جعل، حجا، عدّ، زعم، هب; and the verbs of changing (صيّر and its sisters) | [Jāmiʿ 1:36–37](https://shamela.ws/book/3284/29), [1:45](https://shamela.ws/book/3284/38) |
| Three objects | seven: «أرى وأعلم وأنبأ ونبأ وأخبر وخبر وحدث» | [Jāmiʿ 1:45](https://shamela.ws/book/3284/38) |
| The same verb in two classes by sense | رأى: two objects when it means "know", one when it means "see with the eye" | [Jāmiʿ 1:37](https://shamela.ws/book/3284/30) |

**Table 7e. The passive and the نائب فاعل**

| Point | Rule | Source |
|---|---|---|
| What the passive is | «الفعل المجهول ما لم يذكر فاعله في الكلام»; built only from a transitive verb, direct or through a preposition | [Jāmiʿ 1:50](https://shamela.ws/book/3284/43) |
| What deputises (four things) | المفعول به; المجرور بحرف الجر (not a preposition of reason); الظرف المتصرف المختص; المصدر المتصرف المختص | [Jāmiʿ 2:247–249](https://shamela.ws/book/3284/464) |
| Priority | the object if there is one: «فلا ينوب عن الفاعل غيره مع وجوده» | [Jāmiʿ 2:248](https://shamela.ws/book/3284/465) |
| Two or three objects | the first deputises, the rest stay manṣūb: «أعطي الفقير درهما، وظن زهير مجتهدا … وأعلمت الأمر واقعا» | [Jāmiʿ 2:248](https://shamela.ws/book/3284/465) |
| The second object of أعطى | may deputise if nothing is confused: «كسي الفقير ثوب» | [Jāmiʿ 2:249](https://shamela.ws/book/3284/466) |
| Its governor may be a noun | «نائب الفاعل هو المسند إليه بعد الفعل المجهول أو شبهه»: the اسم المفعول and the nisba adjective | [Jāmiʿ 2:246](https://shamela.ws/book/3284/463) |
| In an iʿrāb | «(أنزل) فعل ماض مبني للمجهول، ونائب الفاعل ضمير مستتر تقديره هو» [Jadwal 1:44](https://shamela.ws/book/22916/29); «(فهم) مبني للمفعول ونائب الفاعل مستتر فيه يعود إلى أمر» Tamrīn p. 13; «مرفوع على النيابة عن الفاعل» Tamrīn pp. 13–14 | as cited |
| Two names for the voice | «مبني للمجهول» (al-Jadwal, the school books); al-Azharī uses both: «(وصلا) فعل ماض مبني للمفعول», «(يضفن) بالبناء للمفعول», and «(ثني) مبني للمجهول» | [Jadwal 1:44](https://shamela.ws/book/22916/29); Tamrīn pp. 16–18 |

**Table 7f. The four states of أفعل التفضيل** («لاسم التفضيل أربع حالات», [Jāmiʿ 1:195–196](https://shamela.ws/book/3284/188); [NW 2:279][NW])

| State | Form | Agreement with what it describes | مِن + the surpassed | Source |
|---|---|---|---|---|
| مجرد من أل والإضافة | أفعل | none: «فلا بد من إفراده وتذكيره في جميع أحواله» | required, spoken or understood | [Jāmiʿ 1:196](https://shamela.ws/book/3284/189); [Qaṭr p. 281][QN] |
| مقترن بأل | الأفعل / الفُعلى / الأفعلان / الأفعلون / الفُعليات | full: «ووجبت مطابقته لما قبله إفرادا وتثنية وجمعا وتذكيرا وتأنيثا» | forbidden | [Jāmiʿ 1:197](https://shamela.ws/book/3284/190) |
| مضاف إلى نكرة | أفعل + نكرة | none: «وجب إفراده وتذكيره» | forbidden | [Jāmiʿ 1:197](https://shamela.ws/book/3284/190) |
| مضاف إلى معرفة | أفعل + معرفة | either: «وجاز فيه وجهان إفراده وتذكيره … ومطابقته لما قبله»; not agreeing is more eloquent («وعدم المطابقة أفصح») | forbidden | [Jāmiʿ 1:197–198](https://shamela.ws/book/3284/190); [Qaṭr p. 281][QN] |

- Qaṭr and Ibn ʿAqīl count three states by merging the two iḍāfas: «لا يخلو أفعل التفضيل عن أحد ثلاثة أحوال: الأول: أن يكون مجردا، الثاني: أن يكون مضافا، الثالث: أن يكون بالألف واللام» — [IA 3:176][IA]; [Qaṭr p. 281][QN]
- What follows it: a tamyīz, manṣūb, when not of its own kind («أنت أعلى منزلا»); a مضاف إليه when of its kind («أنت أفضل رجل») — [Jāmiʿ 3:116](https://shamela.ws/book/3284/667)
- Its form is a diptote cause (الوصفية ووزن الفعل): «أحسن: اسم مجرور، وعلامة جره الفتحة؛ لأنه ممنوع من الصرف» — NT p. 111; and أُخَر is a diptote because it left this rule («فهو معدول عن آخر؛ لأن اسم التفضيل في حال تجرده من أل والإضافة يكون مفردا مذكرا دائما») — NT p. 112
- Three have lost their hamza: «خير وشر وحب» — [Jāmiʿ 1:194](https://shamela.ws/book/3284/187); «(خير)، اسم تفضيل حذف منه الهمزة لكثرة الاستعمال وزنه فعل» — [Jadwal 1:136](https://shamela.ws/book/22916/121)
- What it can be built from: «من فعل ثلاثي الأحرف مثبت، متصرف، معلوم، تام، قابل للتفضيل، غير دال على لون أو عيب أو حلية» — [Jāmiʿ 1:194](https://shamela.ws/book/3284/187)

**Mapping onto the registry**

| Fact in the books | Registry today | What is missing |
|---|---|---|
| Gender, and true against figurative | `attr/gender`: mudhakkar, muannath; `sub`: haqiqi, majazi (unread by any code) | nothing; حقيقي / مجازي is exactly what Table 7a keys on |
| Number class | `attr/number`: mufrad, muthanna, jam_mudhakkar_salim, jam_muannath_salim, jam_taksir, ism_jam | اسم الجنس الجمعي (Jāmiʿ 2:243); the mulḥaq classes (they change the verb's gender options) |
| Rational or not (عاقل / غير عاقل) | none | a two-valued fact; it decides the feminine-singular treatment of plurals |
| Raises a hidden pronoun or a visible noun (حقيقي / سببي) | the tree shows it (a `role/fail` under the naʿt) | nothing to record; derivable |
| Object count | `attr/transitivity`: lazim, mutaaddi_1, mutaaddi_2, mutaaddi_3 (unread) | متعد بحرف جر as a distinct value; the two kinds of two-object verb (`lex/zanna` covers one) |
| Voice | `attr/voice`: maalum, majhul | the second name «مبني للمفعول» (al-Azharī) as an `alt` label |
| State of أفعل | none; `class/ism_tafdil` exists | the four states follow from `attr/definiteness` (bi_al; bil_idafa) and the مضاف إليه's definiteness: derivable |
| Number words | `class/adad`; `cx/murakkab_adadi`; `attr/bina_marker:fath_juzayn` | the number's range class (1–2, 3–9, 10, 11–12, 13–19, tens, 100/1000), which decides both the gender rule and the تمييز's form |

### Inferences

- Every agreement rule can be written as a check over features the learner entered, with three grades of outcome (must, may, must not). Only "must" and "must not" would warn; "may" is where a suggestion could name the better choice the books give («والتأنيث أفصح»).
- Two missing features carry most of the weight: عاقل / غير عاقل, and the mulḥaq classes. Without the first, the commonest "disagreement" in real text (a non-rational plural with a feminine singular verb, naʿt or pronoun) cannot be told from an error.
- The number's gender is the one agreement rule that runs backwards and reads the *singular's* gender (NT p. 496); a check needs the counted noun's singular gender, which is not the gender of the plural form in front of the learner.
- The state of أفعل is a clean example of morphology deciding agreement: one fact (أل, or the kind of iḍāfa) switches agreement from forbidden to obligatory to optional.

### Gaps

- **Ḥāl agreement was not verified on a page.** The rule that a ḥāl agrees with its owner in gender and number as a khabar does was not found in Jāmiʿ al-Durūs's chapter (searched), in al-Naḥw al-Wāfī 2:363–381 (read), or in Qaṭr, Ibn ʿAqīl and al-Naḥw al-Wāḍiḥ (searched). Treat it as unverified.
- Exceptions to khabar agreement (a maṣdar as khabar, فعيل and فعول forms, a khabar that raises a visible noun) were not read; only the bare rule (Jāmiʿ 2:259) is cited.
- The agreement of a pronoun with what it refers to (ضمير and مرجع) was not researched beyond Table 7a's rows.
- al-Naḥw al-Wāfī's fuller treatment of the number was not opened.

## 8. What iḍāfa, the vocative and لا النافية للجنس do to the form of the word

### Takeaway

Three constructions strip or change the end of the noun, and each change is conditioned by the
noun's class: iḍāfa removes the tanwīn and the nūn of the dual and sound plural, and is itself a
condition for the five nouns' letters and against the diptote's fatḥa; the vocative and لا remove
the tanwīn and freeze the ending on what the number class dictates.

### Cited Findings

**Table 8a. Iḍāfa**

| Effect on the مضاف | Applies to | Source |
|---|---|---|
| The tanwīn goes | every munawwan noun | «حذف ما في المضاف من نون تلي الإعراب وهي نون التثنية أو نون الجمع وكذا ما ألحق بهما أو تنوين» [IA 3:43][IA] |
| The nūn goes | dual, sound masculine plural, and what is attached to them | [IA 3:43][IA]; «تجريده من التنوين ونوني التثنية وجمع المذكر السالم ككتاب الأستاذ، وكتابي الأستاذ، وكاتبي الدرس» [Jāmiʿ 3:209–210](https://shamela.ws/book/3284/760) |
| أل goes | in a true iḍāfa: «فلا يقال "الكتاب الأستاذ"» | [Jāmiʿ 3:210](https://shamela.ws/book/3284/761) |
| أل may stay | in a false iḍāfa, if the مضاف is a dual or sound masculine plural, or the مضاف إليه has أل (or is مضاف to what has it) | [Jāmiʿ 3:210](https://shamela.ws/book/3284/761) |
| It becomes definite or specified | true iḍāfa only: «تخصيصا إن كان المضاف إليه نكرة … وتعريفا إن كان المضاف إليه معرفة» | [IA 3:44][IA] |
| It stays indefinite | false iḍāfa; and words deep in vagueness (غير، مثل، شبه) | [Jāmiʿ 3:208](https://shamela.ws/book/3284/759) |
| The five nouns take their letters | only as مضاف to something other than ياء المتكلم | [Qaṭr pp. 46–47][QN] |
| كلا and كلتا take the dual's letters | only as مضاف to a pronoun | [Qaṭr p. 48][QN] |
| A diptote takes the kasra again | as مضاف (or with أل) | [Qaṭr p. 52][QN]; NT p. 113 |
| A manqūṣ keeps its yāʾ | as مضاف or with أل; without both it drops it in rafʿ and jarr | [Jāmiʿ 1:107](https://shamela.ws/book/3284/100) |
| Before ياء المتكلم | the last letter takes a kasra and the sign is estimated; a maqṣūr keeps its alif; a manqūṣ, dual or sound plural merges its yāʾ (or wāw turned yāʾ) into the pronoun | [Jāmiʿ 1:24–26](https://shamela.ws/book/3284/18); [Rāj. pp. 31–32](https://shamela.ws/book/9976/24) |
| The nūn of the dual and plural is itself a stand-in | «والنون عوض عن الحركة والتنوين في الاسم المفرد», which is why iḍāfa removes it as it removes the tanwīn | [IQ p. 30](https://shamela.ws/book/7368/26) |

- The books mark the مضاف in its line with «وهو مضاف»: «أخو: فاعل مرفوع بالواو لأنه من الأسماء الخمسة، وهو مضاف» — [NW 1:185][NW]; «أولو: فاعل مرفوع، وعلامة رفعه الواو؛ لأنه ملحق بجمع المذكر السالم، وهو مضاف» — NT p. 57
- A common slip the form rule explains: «سنيّ دراسته» with a doubled yāʾ is wrong, because «إذا أضيفت حذفت النون ليس غير» — [Rāj. p. 25](https://shamela.ws/book/9976/18)

**Table 8b. The vocative**

| Kind of munādā | Form | Source |
|---|---|---|
| مفرد علم، نكرة مقصودة | no tanwīn; ends on what it would be raised with: ḍamma, alif (dual), wāw (sound plural) | [Qaṭr p. 204][QN]; NT pp. 441–442 |
| نكرة غير مقصودة | tanwīn of naṣb: «يا غافلا تنبه» | [Jāmiʿ 3:149](https://shamela.ws/book/3284/700); NT p. 443 |
| مضاف | manṣūb, with the sign of its class; the nūn and tanwīn already gone by iḍāfa | NT pp. 443–444 |
| شبيه بالمضاف | manṣūb with tanwīn: «يا طالعا جبلا» | [Qaṭr p. 203][QN]; NT pp. 444–445 |
| A noun with أل | cannot be called directly; أيها / أيتها comes first, and the noun follows as a naʿt in rafʿ | NT p. 446 |
| مضاف إلى ياء المتكلم | six forms: «يا غلامي» (yāʾ silent), «يا غلامِ» (yāʾ dropped, kasra kept), «يا غلامُ» (weak), «يا غلاميَ», «يا غلاما», «يا غلامَ» | [Qaṭr pp. 204–206][QN] |
| أب and أم before ياء المتكلم | ten forms, with «يا أبتِ» and «يا أبتَ» | [Qaṭr p. 206][QN] |
| A name described by ابن between two names | may take a fatḥa instead of the ḍamma: «يا خليلَ بن أحمد» | [Jāmiʿ 3:150](https://shamela.ws/book/3284/701) |

- In an iʿrāb, the dropped yāʾ is named: «(رب) منادى مضاف منصوب وعلامة النصب الفتحة المقدرة على ما قبل الياء المحذوفة للتخفيف.. و(الياء) المحذوفة مضاف إليه» — [Jadwal 6:422](https://shamela.ws/book/22916/2718) (Q 12:33); and the tāʾ of «يا أبت»: «منصوب وعلامة النصب الفتحة المقدرة على ما قبل ياء المتكلم، ونقلت الكسرة - كسرة المناسبة - إلى التاء المبدلة من ياء المتكلم» — [Jadwal 6:379](https://shamela.ws/book/22916/2675) (Q 12:4)
- A dropped vocative particle is said: «(يوسف) منادى مفرد علم محذوف منه أداة النداء، مبني على الضم في محل نصب» — [Jadwal 6:410](https://shamela.ws/book/22916/2706) (Q 12:29)

**Table 8c. The noun of لا النافية للجنس**

| Kind | Form | Source |
|---|---|---|
| مفرد | no tanwīn («غير منون»); ends on what it would be made manṣūb with: fatḥ, yāʾ, kasr | [Jāmiʿ 2:333](https://shamela.ws/book/3284/550); [Qaṭr p. 167][QN] |
| مضاف | manṣūb, declined: «لا رجلَ سوء عندنا. ولا رجلي شر محبوبان. ولا مهملي واجباتهم محبوبون. ولا أخا جهل مكرم» | [Jāmiʿ 2:333](https://shamela.ws/book/3284/550) |
| شبيه بالمضاف | manṣūb with tanwīn: «لا قبيحا فعله ممدوح», «لا طالعا جبلا حاضر» | [Qaṭr p. 166][QN] |
| Why it is built | «وقد بني لتركيبه مع "لا" كتركيب "خمسة عشر"» | [Jāmiʿ 2:333](https://shamela.ws/book/3284/550) |
| A naʿt of the built noun | three ways when single and adjacent: built on the fatḥ, manṣūb, or marfūʿ («لا رجل ظريف»); only manṣūb or marfūʿ when separated or not single | [Qaṭr pp. 169–170][QN] |
| «لا حول ولا قوة» | five ways in all | [Qaṭr p. 168][QN] |

**Mapping onto the registry**

| Fact in the books | Registry today | What is missing |
|---|---|---|
| The dropped nūn and tanwīn | the text itself; `Segment.restored` exists for underlying forms | nothing to record; a check "a مضاف keeps no tanwīn or nūn" reads the role and the number class |
| Kinds of munādā | `attr/definiteness:munada_maqsud`; `role/munada` | مفرد / مضاف / شبيه بالمضاف as a three-valued fact shared by the vocative and the noun of لا (Jāmiʿ 3:148 says the terms mean the same in both chapters) |
| The deleted yāʾ of the speaker | an implicit node can hold it (`attr/implicit_kind:mahdhuf`) | the place «على ما قبل الياء المحذوفة» (section 4, gap 5) |
| True against false iḍāfa | none | see section 6 |

### Inferences

- "مفرد" has three senses that a registry must keep apart: not dual or plural (`attr/number:mufrad`); not مضاف and not like one (the vocative and لا); not a sentence (الخبر المفرد, [Jāmiʿ 2:263](https://shamela.ws/book/3284/480)). The second sense has no id today.
- The form changes of this section are all visible in the text, so the app needs no new recorded fact for them; their value is as checks that tie the role (مضاف, منادى, اسم لا) to the number class and to the absence of tanwīn or nūn.

### Gaps

- The followers of a built munādā (Qaṭr pp. 208–209) and the ترخيم were located but not read.
- The six forms of «يا غلامي» were read in Qaṭr only; how each is worded in an iʿrāb was seen for two of them (al-Jadwal on «ربِّ» and «يا أبتِ»).

## Books wanted but not opened

Every book below was wanted for this question and was not read, or read only in part. The reader
can scan any of them.

| Book | Status | What it is needed for |
|---|---|---|
| Muḥammad Muḥyī al-Dīn ʿAbd al-Ḥamīd, *al-Tuḥfa al-Saniyya bi-Sharḥ al-Muqaddima al-Ājurrūmiyya* | not found: absent from Shamela's grammar category and from OpenITI; two web searches found only sellers | its model iʿrābs and exercises at the end of each chapter (the Ājurrūmiyya tradition's school formula, to set beside Ibn Qāsim's) |
| ʿAbbās Ḥasan, *al-Naḥw al-Wāfī* | on Shamela (book 10641) but its online contents list only the four volumes; read only 2:359–381 | ḥāl agreement (unverified here); the fullest list of attached words; the manqūṣ and maqṣūr in detail; the number; the grading of each agreement rule |
| Emil Badīʿ Yaʿqūb, *Muʿjam al-Iʿrāb wa-l-Imlāʾ* | not found online | ready formulas by headword (numbers, أفعل, the vocative, the noun of لا in the dual), to fill the gaps marked in sections 5 and 6 |
| W. Wright, *A Grammar of the Arabic Language* | not opened (time); scans exist on archive.org | English names for the classes and causes (diptote causes, attached plurals), for glosses |
| *Sharḥ al-Kafrāwī ʿalā al-Ājurrūmiyya* | not opened; no text found | the classic full iʿrāb of every example; a second witness for «نيابة عن» and «لأنه اسم مقصور» |
| Khālid al-Azharī, *Tamrīn al-Ṭullāb* (in `research/`) | image scan; read pp. 13–18 only (and pp. 7–9 in the earlier research) | his wording for a diptote, a sound feminine plural, a manqūṣ, a vocative and a noun of لا; a text-searchable copy would let the whole book be counted |
| Khālid ʿAbd al-ʿAzīz, *al-Naḥw al-Taṭbīqī* (in `research/`) | image scan; read pp. 15–47, 53–62, 71–72, 101–115, 125–126, 133–135, 342–346, 441–446, 493–500 and the contents | its applications after each chapter (pp. 49–52, 64–68, 74–77, 88–100, 116–124) hold more model iʿrābs; it has no chapter on لا النافية للجنس, on أفعل التفضيل or on the government of derived nouns |
| ʿAbduh al-Rājiḥī, *al-Taṭbīq al-Naḥwī* | on Shamela (book 9976); read pp. 18–38 only | its chapters on built nouns, the number, and the governing derived nouns; a printed copy would settle page numbers |
| Maḥmūd Ṣāfī, *al-Jadwal* | on Shamela (book 22916); 486 of several thousand pages sampled | counts over the whole book: how often each diptote cause, each place and each attached class is named; whether «نيابة عن» ever appears |
| Muḥyī al-Dīn al-Darwīsh, *Iʿrāb al-Qurʾān wa-Bayānuh* | on Shamela (book 2163); 99 pages sampled | the same counts; his wording for a manqūṣ and for a noun of لا |
| Bahjat ʿAbd al-Wāḥid Ṣāliḥ, *al-Iʿrāb al-Mufaṣṣal li-Kitāb Allāh al-Murattal* | on Shamela (book 150578); not opened | the fullest modern style (sign and governor always); a third witness for the place and the cause |
| Ibn Hishām, *Awḍaḥ al-Masālik* and *Sharḥ Shudhūr al-Dhahab* | downloaded from OpenITI; searched for one phrase only | the conditions inside each diptote cause; the eight conditions of the maṣdar with commentary |
| Khālid al-Azharī, *Sharḥ al-Taṣrīḥ*; al-Ṣabbān's *Ḥāshiya* on al-Ushmūnī; al-Suyūṭī, *Hamʿ al-Hawāmiʿ* | on Shamela; not opened | the disputes cited second-hand here: the kasra before ياء المتكلم in jarr; whether a diptote with أل is still a diptote (NT p. 113 n. 1 cites *Hamʿ* 1:85–86) |
| ʿAbd al-Ghanī al-Daqr, *Muʿjam al-Qawāʿid al-ʿArabiyya* | on Shamela (book 12933); not opened | short entries per term, useful for registry notes and `alt` labels |
| al-Ḥamalāwī, *Shadhā al-ʿArf fī Fann al-Ṣarf* | on Shamela (book 11243); not opened | the ṣarf side proper (patterns of the derived nouns and plurals), outside this note's scope but the natural companion |
