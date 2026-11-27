# The book format (`tarkeeb-book/1`)

This is how a book gets into Tarkeeb. The seed imports every book in `data/books/`. An import
pipeline (OCR → structure, or a publisher's source file) should write this format and nothing
else. The format is defined by the Zod schemas in `packages/core/src/books/format.ts`. The JSON
Schemas beside this file, `book-format/book.schema.json` and `book-format/chapter.schema.json`,
are generated from them (`npm run book-schema`; a test fails if they drift).

## Files

A book is either:

- **one file**, `data/books/<slug>.json`, holding everything; or
- **a folder**, `data/books/<slug>/`, holding `book.json` plus one file per chapter, listed in
  `book.json` as `{ "file": "01-ibrahim.json" }`. A pipeline can then write one story at a time.

Both start with `"$schema"` (optional, for editors) and `"format"`.

```jsonc
// data/books/qisas/book.json
{
  "format": "tarkeeb-book/1",
  "slug": "qisas",                       // unique, a-z 0-9 -; the URL: /books/qisas/12
  "titleAr": "قصص النبيين",               // no "title": English only from the source or a person
  "titleLatin": "Qiṣaṣ an-Nabiyyīn",     // the Arabic in Latin letters: not a translation
  "shortTitle": "Qisas",                 // used in labels: "Qisas 1.4"
  "author": "Abul Ḥasan ʿAlī Nadwī",
  "source": "Where the text came from, and how it was made",
  "license": null,
  "order": 10,                           // place in the Library, low first (default 100)
  "names": {                             // English nouns for the levels (defaults:
    "chapter": { "one": "story", "many": "stories" },   //  chapter, section, sentence)
    "section": { "one": "part", "many": "parts" }
  },
  "provenance": {                        // where a field's value came from, by field name
    "titleLatin": { "from": "The design canvas (Tarkeeb Tool), Book flow page", "checked": false },
    "shortTitle": { "from": "The source PDF's file name: …", "checked": false },
    "author": { "from": "…", "checked": false, "note": "not checked against an edition" }
  },
  "chapters": [{ "file": "01-ibrahim.json" }]
}

// data/books/qisas/01-ibrahim.json
{
  "format": "tarkeeb-chapter/1",
  "key": "1", "num": "1",
  "titleAr": "سيّدنا إبراهيم",
  "titleLatin": "Sayyiduna Ibrahim",
  "provenance": { "titleLatin": { "from": "The source PDF's file name: …", "checked": false } },
  "sections": [
    {
      "key": "1", "num": "1.1",
      "titleAr": "بائعِ الأَصْنام",     // no "title": English only from the source or a person
      "sentences": [
        { "text": "بائعِ الأَصْنام", "kind": "heading", "page": "4", "origin": "transcription 3" },
        { "text": "قَبْل أيّام كَثيرة كثيرة جِدّا.", "page": "4", "origin": "transcription 4" }
      ]
    }
  ]
}
```

## Levels

- **Book** → `chapters` (inline objects or `{ "file" }`), or, for a short book, `sentences`
  directly. Not both. A book needs `title` (English, optional, never machine-translated),
  `titleAr` or both. `shortTitle` names it in labels and defaults to `title`, else the slug.
- **Chapter** (a story, a surah…) → `sections` or `sentences`. Not both. A chapter with no
  sections and more than 60 sentences is listed in the Contents panel in runs of 20. Real
  sections are better.
- **Section** → `sentences`.
- Chapters and sections have:
  - `key`: stable, unique among their siblings;
  - `num`: optional, what the contents shows ("1", "3.1");
  - `title`: English, **optional**. Give it only as the source prints it or a person wrote it;
    never machine-translate a title, leave it out instead. Labels then use the number ("Qisas
    1.4");
  - `titleAr`: the Arabic title as printed. A group needs `title`, `titleAr` or both;
  - `titleLatin`: optional, the Arabic title in Latin letters (a transliteration, not a
    translation);
  - `provenance`: optional, see below.

## Names: translations, transliterations and where they came from

Books, chapters and sections keep three kinds of name apart:

- `titleAr`: the Arabic, as printed.
- `title`: an **English translation**, only as the source gives it or a person wrote it. Never
  generate one; leave it out instead (`docs/decisions.md`, 2026-11-27). The app then names the
  place by number ("Qisas 1.4"). Translations entered by learners will fill these later.
- `titleLatin`: the Arabic **in Latin letters** ("Qiṣaṣ an-Nabiyyīn"). It is a transliteration,
  not a translation. It is recorded but not shown in the app yet.

A book also has `shortTitle` (its label prefix), `author` (in Latin letters) and `authorAr`.

**`provenance`** says, for any field of the same object, where its value came from and whether
it has been checked: `{ "<field>": { "from": "…", "checked": false, "note": "…" } }`.
- `from` is required.
- `checked` means checked against the source or an edition; it defaults to `false`.
- A provenance entry for a field the object doesn't set is an error.

Sentences have their own `origin` (below).

## Sentences

A sentence is the unit a learner analyses: **one grammatical sentence per entry.** Split a
printed line that holds several.

| field | |
|---|---|
| `text` | The Arabic, NFC, exactly as printed. It must pass core's import check (`checkImportText`): no presentation forms, private-use glyphs, stray marks or known PDF damage. Never take text from a PDF text layer. |
| `kind` | `"heading"` for a title line kept as a sentence (default `"text"`). |
| `page` | Page in the source: `"4"`, `"8–9"`. |
| `quote` | Where a quotation comes from: `"الأنبياء ٥٩"`. |
| `reference` | A free-text locator used as is, instead of one built from `page` and `quote`. |
| `analysis` | A worked analysis to start from: a file in `docs/tarkib-spec/examples`. |
| `origin` | Provenance: where the entry came from (`"transcription 42 (1/2)"`, `"p. 6 line 3"`). |
| `note` | An editorial note; not shown to learners. |

Unknown fields are refused, so a typo can't slip through.

## Positions are identity

Reading order gives every sentence its **position**, 1…N through the whole book. The URL, the
learner's analyses, notes, vocab marks and reading place all point at (book, position).
Therefore:

- **Never change a book's slug** once learners have work in it.
- Adding sentences at the **end** is always safe.
- Changing the text at a position, or inserting or removing sentences before the end (which
  moves every later position), is safe only where no learner has work. The importer checks
  this. It **refuses** (and writes nothing) if any changed or dropped position has an analysis,
  a note or a vocab mark, and names them. To restructure a book people have worked in, give it
  a new slug.
- A book no file names any more is removed by the seed if no one has work in it; otherwise it
  stays, and the seed says so.

## Commands

- `npm run books:check` checks every book in `data/books` without a database and prints each
  outline. `npm run books:check -- <path>` checks one book file or folder. It exits 1 on any
  problem, each listed with its place: `qisas › story 1 › part 4 › sentence 3: …`.
- `npm run db:seed` imports every book in `data/books` (and the private `research/books`), then
  prunes as above.
- `npm run db:import -- <path>` imports one book file or folder into `DATABASE_URL`.
- `npm run book-schema` regenerates the JSON Schemas after a change to `format.ts`.

The old flat shape (`{ slug, title, sentences: [{ position, text, reference, analysis }] }`)
is still read, so old files keep importing. Write new books in this format.
