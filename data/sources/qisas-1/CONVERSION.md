# Qiṣaṣ story 1: from the transcription to the structured book

- **Original** (kept unchanged): `transcription.json` here. It is 184 lines transcribed from the
  page images by an AI assistant, not typed by a person (correction, user, 2026-11-27: this
  said "typed by hand"), of `research/Qisas Story 1 Sayyiduna Ibrahim (AS).pdf`, one logical line each,
  with chapter, page and verse in a free-text `reference`. It was moved from
  `data/books/qisas-1-ibrahim.json` on 2026-11-27 and is still the OCR scorer's reference
  (`data/ocr/OCR.md`), though nobody has verified it: it is not a ground truth. It is no longer seeded.
- **Structured** (seeded until 2026-11-27): `data/books/qisas/01-ibrahim.json`, in the book
  format of `docs/book-format.md`. The conversion was done by an AI assistant on 2026-11-27.
  A throwaway script laid out the scaffold and checked that every split rejoins to its line.
- **Replaced** (user, 2026-11-27): the seeded chapter is now the AI pipeline's own reading of the
  page images (`npm run books:ai`, `data/ai/qisas/01-ibrahim/`), not this conversion. This file
  describes the old chapter, which is in git history: `git show 4b1d591:data/books/qisas/01-ibrahim.json`.
  Its positions below are the old ones.

## What changed, and what didn't

- **No letter or mark of the text was changed.** Each entry's text is a line of the
  transcription, or a piece of one. Its pieces, joined with a single space, are the line again.
- **Structure.** The book is قصص النبيين (slug `qisas`). Story 1, سيّدنا إبراهيم, is
  chapter 1. It has 17 sections:
  - a title page (lines 1–2);
  - the 16 parts the story heads itself, parts 1.1–1.16. They start at lines 3, 13, 24, 36,
    50, 66, 75, 89, 94, 103, 116, 125, 139, 145, 160 and 174 (`ch. N title` in the
    transcription).

  Each part's printed heading stays its first sentence, marked `"kind": "heading"`, so it can
  still be analysed. The title and subtitle are headings too. The book, the story and the
  sections have **no English titles**: we don't translate titles ourselves, so they stay
  blank until a person writes them
  (`docs/decisions.md`, 2026-11-27). The Latin-letter names we have ("Qiṣaṣ an-Nabiyyīn",
  "Sayyiduna Ibrahim", "Qisas") and the author are recorded as `titleLatin`, `shortTitle` and
  `author`, each with a `provenance` entry saying where it came from (unchecked).
- **One sentence per entry.** 18 lines held more than one sentence. They were split at
  sentence-final `.` `؟` `!`, which turns 184 lines into 207 sentences. Where a line has
  قال (or سأل) and a quotation, the quotation's first sentence stays with its verb; the
  sentences after it stand alone. A vocative ending in `!` (يا أبتِ!) is a sentence of its own.
  Lines that end in a colon or a comma (25, 130) were **not** merged with the next line: each is
  a complete clause as printed, and merging would change the entries the page has.
- **Provenance.** Every entry has `origin: "transcription N"` (with `(i/n)` for the pieces of a
  split line) and the page it is on (`page`). A Qurʾānic quotation keeps its verse in `quote`
  where the transcription gave one.
- **Notes.** Line 25 introduces the speech in the lines that follow. The misprints يّدعُو (93)
  and يّفهم (114) are kept as printed.

## The split lines

Line in the transcription → position in the book: text.

| Line | Sentences |
|---|---|
| 42 | 42: وجاء إبراهيم إلى الأصنام وقال للأصنام: إلّا تتكلمون؟ · 43: إلّا تسمعون؟ |
| 43 | 44: هذا طعام وشراب! · 45: إلّا تأكلون؟ · 46: إلّا تشربون؟ |
| 64 | 67: وكيف تسألون الأصنام وإنّها لا تنطِق ولا تسمع؟ · 68: إلّا تفهمون شيئًا؟ · 69: أفلا تعقلون؟ |
| 69 | 74: وسأل النّاس: ما عِقاب إبراهيم؟ · 75: ما جَزاء إبراهيم؟ |
| 77 | 83: ولمّا غاب الكوكب قال إبراهيم: لا! · 84: هذا ليس بربّي. |
| 79 | 86: ولمّا غاب القمر قال إبراهيم: لا! · 87: هذا ليس ربّي. |
| 81 | 89: ولمّا غابت الشَّمْس في اللَّيْل قال إبراهيم: لا! · 90: هذا ليس ربّي. |
| 82 | 91: إنّ الله حيّ لا يموت. · 92: إنّ الله باق لا يغِيب. · 93: إنّ الله قويّ لا يغلِبه شيء. |
| 104 | 115: كان في المدينة ملِك كبير جدّا، وظالم جدّا. · 116: وكان النّاس يسجدون للملك. |
| 105 | 117: وسمع الملك أنّ إبراهيم يسجد لله ولا يسجد لأحد. · 118: فغضب الملك وطلَب إبراهيم وجاء إبراهيم وكان إبراهيم لا يخاف أحدا إلّا الله. |
| 115 | 128: فتحيّر الملك وسكت. · 129: وخجِل الملك وما وجَد جوابا. |
| 120 | 134: يا أبتِ! · 135: اعبُدِ الرّحمن. |
| 136 | 151: أتترُكني هنا؟ · 152: أتتركني وليس هنا ماء ولا طعام؟ · 153: هل أمَرك الله بهذا؟ |
| 147 | 164: ولقي إسماعيل ولقي هاجر وفرِح إبراهيم بولده إسماعيل. · 165: وكان إسماعيل ولدا صغيرا، يجري ويلعَب ويخرُج مع والده. · 166: وكان إبراهيم يُحِبّ إسماعيل جدّا. |
| 148 | 167: وذات ليلة رأى إبراهيم في المنام أنّه يذبح إسماعيل. · 168: وكان إبراهيم نبيّا صادقا، وكان منامه مناما صادقا وكان إبراهيم خليل الله، فأراد أن يفعل ما أمره الله في المنام. |
| 161 | 181: وذهب إبراهيم وعاد بعد ذلك وأراد أن يبْنِي بيتا لله. · 182: وكانت البُيُوت كثيرة، وما كان بيت لله يعبدون فيه الله. |
| 168 | 189: وتقبّل الله من إبراهيم وإسماعيل وبارك في الكعبة. · 190: نحن نتوجّه إلى الكَعْبَة في كلّ صلاة. |
| 183 | 205: وكان يعقوب له اثنا عَشَرَ ولدا، منهم يوسف بن يعقوب. · 206: ويوسف له قِصَّة عجيبة في القرآن. |

## Redoing it

The seeded chapter now comes from the AI pipeline (`npm run books:ai`, `docs/book-format.md`),
which writes the same format, one story per chapter file; its working files and review list are
in `data/ai/qisas/01-ibrahim/`. To change the text, edit `data/books/qisas/01-ibrahim.json` and
run `npm run books:check` before seeding; a rerun of the pipeline would overwrite hand edits.
