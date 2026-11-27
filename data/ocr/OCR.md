# OCR of Qiṣaṣ story 1: is a VLM import pipeline worth it?

Everything for this experiment (branch `qisas-ocr`, merged into `master`) lives in `data/ocr/`: this write-up, the scripts (`scripts/`) and
every system's raw output, scores and adjudication (`qisas-1/`).

> **Correction (user, 2026-11-27).** The "hand transcription" used as the ground truth below was
> itself made by an AI assistant from the page images, not typed by a person, and the 14
> "ground-truth errors" were found and fixed the same way. So every score here measures
> agreement with another machine reading, not accuracy. The AI book pipeline that followed
> (`npm run books:ai`, results in `data/ai/qisas/01-ibrahim/`) is measured the same way.

## Verdict

**Yes, as OCR plus a human proofread, but only with a GPU and with guards against silent text
loss.** Qari-OCR v0.3 reads the vowelled prose much better than Tesseract or the PDF's text
layer:

- 89% of sentences come out letter-perfect and 47% fully perfect, harakat included.
- It gets 93% of the printed harakat right.
- The median sentence needs one edit.

Its remaining errors fall into two groups:

- **Cheap to fix.** Harakat noise follows patterns that can be normalised automatically, such as
  an extra fatha after a shadda. There is also dropped punctuation.
- **Dangerous.** On one page it looped on an āyah-number medallion and lost the rest of the page.
  On another it silently skipped a line. Twice it merged lines.

A pipeline therefore needs:

1. **A GPU.** On this laptop's CPU it takes about 13 minutes per page.
2. **A completeness check.** For example, line or word counts against Tesseract, which does not
   drop lines, plus a cap on repeated tokens.
3. **A proofreading UI.** It should show the page image next to the text, with the
   import check (`checkImportText`) run on every line.

Qurʾānic quotations in Uthmani script are not usable from any system. Keep typing them in, or
take them from a Qurʾān text source.

## Results

165 prose sentences, scored against the book after the 14 ground-truth fixes this work found
(`qisas-1/scores-adjudicated.json`):

| | PDF text layer | Tesseract 5.5 | **Qari v0.3** |
|---|---|---|---|
| sentences exact, harakat included | 5 (3%) | 35 (21%) | **78 (47%)** |
| sentences exact, letters only | 29 (18%) | 107 (65%) | **147 (89%)** |
| CER with harakat | 22.0% | 8.5% | **5.4%** |
| CER letters only | 14.0% | 4.0% | **3.1%** |
| WER with harakat | 64.3% | 25.9% | **13.9%** |
| WER letters only | 36.7% | 8.8% | **5.2%** |
| harakat recall (printed harakat it reproduces) | 0% | 49% | **93%** |
| harakat precision (its harakat that are printed) | n/a | 65% | **87%** |
| median edits per sentence | 8 | 2 | **1** |
| sentences needing more than 5 edits | 105 | 32 | **14** |
| total character edits to fix all 165 | 1624 | 630 | **400** |
| output lines rejected by `checkImportText` | 113 / 316 | 14 / 223 | **1 / 178** |
| time per page (this laptop, CPU) | instant | ~1 s | **~13 min** |

**Page level.** Whole page against its sentences, counting titles, Qurʾān and everything else:

| | PDF text layer | Tesseract | Qari v0.3 |
|---|---|---|---|
| CER with harakat | 34.1% | 13.6% | 11.9% |
| CER letters only | 18.1% | 6.5% | 8.1% |

Qari's page-level letters CER is behind Tesseract's because of the looping page and the skipped
line. Tesseract makes many small errors but never loses text.

**Qurʾānic quotations (19 sentences).** No system gets one right. CER with harakat is 21% for
Qari, 44% for Tesseract and 72% for the text layer. This is partly by design: the ground truth is
plain vowelled script while the page prints Uthmani with small signs.

### What Qari v0.3 gets wrong

Every one of its 127 word-level disagreements with the ground truth was checked against
400 DPI crops of the pages (`qisas-1/adjudication-qari-v0.3.tsv`):

| verdict | count |
|---|---|
| OCR wrong | 108 |
| ground truth wrong, OCR right | 4 |
| both wrong | 9 |
| ambiguous on the page | 1 |
| scorer artifact (window picked up a neighbouring word) | 5 |

Errors by kind (OCR wrong or both wrong):

| kind | count | examples |
|---|---|---|
| harakat only | 75 | `النّاس` → `النَّاس` (fatha added after shadda, 11×), `إلّا` → `إلَّا`, `يعبُد` → `يعْبُد` |
| harakat + punctuation | 9 | `جدّا.` → `جِدّا` |
| punctuation only | 7 | every full stop on printed p. 4 dropped |
| wrong letter or word | 12 | `لله` → `الله` (6×), `وسكتت` → `وسكنت`, `بربّي` → `ربّي`, `جِبْرَئِيْل` → `حِبْرَئِيْل` |
| text lost or garbled | 14 | p. 12: an āyah-number medallion starts a `<u>م</u>` loop up to the 2000-token limit and the rest of the page is lost (9 sentences). p. 13: one of three lines starting `وكانت مكّة ليس فيها` is skipped. p. 7: two lines merged. p. 3: title garbled |

Other quirks of the output:

- It is HTML with random `<b>`, `<i>` and `<u>` tags.
- Page numbers and chapter numbers are sometimes misread (`١٢` → `٢١`).
- It ignores the `يّ` misprint once (`يّفهم` → `يَفْهم`) but keeps it another time (`يّدعُو`).

### Ground-truth errors found

The transcription (AI-made; see the correction at the top) had 14 errors in 13 sentences:

- `جدًّا` for the printed `جدّا` (5×).
- Missing or extra harakat: `تتكَلَّم`, `وهٰكَذا`, `إِذًا`, `سِكِّيْنا`, `جِبْرَئِيْل`, `بالذَّبْح`,
  `يبْنِي`, `كَثيرة`.
- The printed misprint `يّدعُو`.

They are listed in `qisas-1/gt-corrections.json` and have been applied to the transcription
(then `data/books/qisas-1-ibrahim.json`, now `data/sources/qisas-1/transcription.json`). Only places where OCR disagreed were checked. A shared error
where OCR and the transcription agree would not have been found.

## Speed and cost on this machine

- Qari v0.3: model load 7.7 min.
- Per page: 10–18 min, median 12.7 min.
- Throughput: 0.6–1.8 output tokens/s, with ~3200 input tokens per page (the 1300×1890 image).
- 15 pages: 3 h 13 min.
- Peak RSS: 9.5 GB.

The CPU has no bf16 acceleration, so most of the time is the image prefill. These numbers say
nothing about GPU speed, which was not measured. A 2B model should run a page in seconds there.

## Not tested

- **Qari v0.2.2.1**, the paper's headline model (CER 0.061 on their benchmark). It ships only as a
  LoRA adapter on a 4-bit Unsloth base. A CPU run applying it to the bf16 base was started and
  stopped: at ~3 h per run on CPU it was not worth it.
- **Qari 0.4.0 (4B)**. It would not fit comfortably in the RAM available.
- **Lower image resolution** (fewer vision tokens: faster, perhaps less looping) and a repetition
  penalty. Both are cheap follow-ups once a GPU is available.

## Method

- **Source:** `research/Qisas Story 1 Sayyiduna Ibrahim (AS).pdf`. It has 15 pages,
  Word-generated and sparsely vowelled, with Qurʾānic quotations in Uthmani script inside ornate
  brackets. Printed page = PDF page + 2.
- **Ground truth:** `data/sources/qisas-1/transcription.json` (until 2026-11-27
  `data/books/qisas-1-ibrahim.json`), 184 lines transcribed from the page images by an AI assistant (165 prose,
  19 with a Qurʾānic quotation). The seeded chapter was its structured form until 2026-11-27,
  and is now the AI pipeline's reading (`data/ai/qisas/01-ibrahim/`); OCR is still scored per
  line against the transcription.
- **Systems:**
  - `pdftext`: `pdftotext -layout` per page.
  - `tesseract`: Tesseract 5.5.2, `-l ara --psm 6`, 200 DPI images.
  - `qari-v0.3`: `NAMAA-Space/Qari-OCR-v0.3-VL-2B-Instruct` (Qwen2-VL-2B fine-tune), bf16 on
    CPU, the model card's prompt, greedy, `max_new_tokens=2000`, 200 DPI images.
- **Scoring (`scripts/score.py`):**
  - OCR output is normalised: NFC, HTML tags dropped (block tags end a line), tatweel and bidi
    marks dropped, page-number lines dropped.
  - Each ground-truth sentence is located in its page's OCR text by fuzzy alignment on the letters
    and widened to whole words, then compared.
  - Levels: **full** (harakat and punctuation count) and **letters** (Arabic letters and spaces
    only).
  - Harakat precision and recall are counted per letter, on sentences whose letters match exactly.
- **Adjudication:** `scripts/worddiff.py` lists word-level disagreements. Each was judged against
  400 DPI crops (`pdftoppm -r 400`).
- **Import check:** `scripts/importcheck.ts` runs core's `checkImportText` on every output line.

### Commands

```sh
# one-off Python env, outside devenv: python3.12 from nixpkgs + CPU wheels
# (nixpkgs' own torch builds from source)
UV=$(nix eval --raw nixpkgs#uv)/bin/uv
$UV venv -p $(nix eval --raw nixpkgs#python312)/bin/python3 $VENV
$UV pip install -p $VENV/bin/python --index-url https://download.pytorch.org/whl/cpu \
  --extra-index-url https://pypi.org/simple torch torchvision
$UV pip install -p $VENV/bin/python transformers accelerate pillow rapidfuzz peft psutil
export LD_LIBRARY_PATH=$(nix eval --raw nixpkgs#stdenv.cc.cc.lib)/lib:$(nix eval --raw nixpkgs#zlib)/lib

PDF="research/Qisas Story 1 Sayyiduna Ibrahim (AS).pdf"; D=data/ocr/qisas-1
pdftoppm -r 200 -png "$PDF" $PAGES/p
for p in $(seq 1 15); do pdftotext -layout -f $p -l $p "$PDF" - > $D/pdftext/page-$(printf %02d $p).txt; done
for p in $(seq -w 1 15); do tesseract $PAGES/p-$p.png $D/tesseract/page-$p -l ara --psm 6; done
$VENV/bin/python -I data/ocr/scripts/qari.py NAMAA-Space/Qari-OCR-v0.3-VL-2B-Instruct $PAGES $D/qari-v0.3
$VENV/bin/python -I data/ocr/scripts/score.py data/sources/qisas-1/transcription.json $D/scores-adjudicated.json \
  $D/pdftext $D/tesseract $D/qari-v0.3
$VENV/bin/python -I data/ocr/scripts/worddiff.py $D/scores-adjudicated.json qari-v0.3
npx tsx data/ocr/scripts/importcheck.ts $D/pdftext $D/tesseract $D/qari-v0.3
```

`qisas-1/scores.json` is the same scoring against the book before the ground-truth fixes. It
differs by at most 0.002 CER.

### Environment

- Branch `qisas-ocr` from `c8e38ea`, 2026-11-25.
- i7-1260P laptop, 16 threads, no GPU, 15 GB RAM.
- Python 3.12.13, torch 2.15.0 (12 threads), transformers 5.24.1, rapidfuzz, Tesseract 5.5.2,
  poppler 25.10.0, Node 24.22.2.
- Each Qari run ran alone, with light interactive use only.
