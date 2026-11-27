# Qiṣaṣ story 1 (Ibrahim) through the AI pipeline

The first run of `npm run books:ai`, side by side with the existing chapter. **The user then chose
to replace the existing chapter with it** (2026-11-27): `data/books/qisas/01-ibrahim.json` is now
this output (see the end of this file).

```sh
npm run books:ai -- "research/Qisas Story 1 Sayyiduna Ibrahim (AS).pdf" data/books/qisas/01-ibrahim.json --scratch
python3 -I data/ai/scripts/agreement.py data/ai/qisas/01-ibrahim/text \
  data/sources/qisas-1/transcription.json data/ocr/qisas-1/qari-v0.3 data/ai/qisas/01-ibrahim/agreement.md
```

- **When and where:** 2026-11-27, branch `ai-pipeline` from `20aa41f`, Node 24.22.2, poppler
  26.11.
- **Model:** `google/gemini-4-argon` through OpenRouter, served by Google.
- **Prompts** (sha256, first 12 hex characters): transcribe `280d7b720ae9`, adjudicate
  `f4310c198675`, structure `fbd2fba2aaa7`.
- **Output:** first the scratch book `qisas-ai` (`--scratch`), imported into this worktree's
  database only; now `data/books/qisas/01-ibrahim.json`. The scratch book was removed once the
  chapter replaced the old one (it is in commit `4b1d591`).

## There is no ground truth

The existing text (`data/sources/qisas-1/transcription.json`, and `data/books/qisas/` built from
it) was also made by an AI assistant, and no person has checked it. So the numbers below say how
often independent readings agree, not how often any of them is right. The places checked against
the page were checked by the assistant, by eye, on 300–600 DPI renders. A person has not checked
any of them yet.

## Run

- **Cost:** $0.57 for this output: $0.45 to read the 15 pages, $0.13 to structure them. The first
  prompt version was run once in full before the change described below, and reruns from the
  cache cost nothing. In all, about $1.15 was spent.
- **Reading:** 186 paragraphs on 15 pages. The two readings agree on all but 12 lines. Each of
  those 12 was decided with high confidence, and all are listed in `review.md`.
- **Checks:** no errors.
  - **Line counts:** on two pages, one reading had one line more than the other. In both cases a
    colon or a full-width line was read as a wrap in one reading and as a break in the other. The
    third look decided both.
  - **Letter counts:** every page is within 5.4% of the text layer's count. The pages with
    Qurʾānic quotations come out about 5% low, because the text layer has the Uthmani spelling.
- **Structure:** 17 sections and 208 sentences. The first attempt passed the split-only check.
  Three sentences run across a page break, and each is a real continuation.
- **Import:** 208 new sentences. Running it again added nothing, changed nothing and made no API
  calls.

## The prompt change

The first prompt version wrote `جدًّا` on printed page 4 where the page prints `جدّا` (a shadda,
no tanwin), and it did so in **both** readings. So agreement between the two readings does not
catch a mistake the model makes from its own idea of how a word is vowelled. It also wrote
`اللّه` for the font's ligature `الله`.

The transcription prompt now says two things:
- the model's own knowledge of vowelling is the main source of mistakes, with the typical ones
  named;
- `الله` is written plainly.

With that change, page 4 matches the page, and the sentences that match the existing text went up
from 190 to 197.

## Agreement (`agreement.md`; words outside Qurʾānic quotations)

| | letters only | with marks and punctuation |
|---|---|---|
| AI and the existing transcription | 100.0% | 99.3% |
| AI and Qari v0.3 (`data/ocr/`) | 94.7% | 87.2% |
| The existing transcription and Qari | 94.7% | 87.1% |

Where two readings agree against the third, judged against the page:

| Word | AI | Transcription | Qari | The page |
|---|---|---|---|---|
| قال الملِك: (p. 11) | الملِك | الملك | الملك | **الملِك**: the AI is right |
| بائِع الأَصْنام (p. 4) | بائِع | بائعِ | بائِع | **بائِع**: the AI is right |
| يَبيع الأصْنام (p. 4), الأصْنام (p. 11) | الأصْنام | الأَصْنام | الأصْنام | not checked by eye |

Other places checked by eye where the AI and the existing text differ:
- `البئر التّي` (p. 14): the page has the shadda on the ت (a misprint, kept). The AI is right.
- `وتأسّف إبراهيم جدًّا` (p. 12): the page has a tanwin here, and only here. The adjudicator got
  it right, and so does the existing text.

## Against the existing chapter (`review.md`, last section)

197 sentences are the same. The rest:

- **Mark differences in 9 sentences:**
  - The AI matches the page in 3 (بائِع، الملِك، التّي).
  - The rest are not checked yet: الأصْنام ×2, وسكَتتِ, الأَكْبَرَ, سِكِّينا, جِبْرَئِيل.
- **A split:** `…فقال إبراهيم للملك:` and the verse that follows it are two sentences here and one
  in the existing text. The colon line runs to the full width of the page, so the layout does not
  say whether the verse begins a new paragraph. The existing text joined them; the rule in
  CONVERSION.md is not to merge lines that end in a colon.

## Recommendation

On this story, the AI reading is at least as good as the existing text. Wherever the two differ
and the page was checked, the AI matched the page. Before replacing `data/books/qisas/01-ibrahim.json`
with it, a person should:

1. Work through `review.md`: the 12 disagreements, the 6 unchecked differences above, and the
   split.
2. Decide whether the verse after `للملك:` is a sentence of its own. If it is, every position
   after sentence 127 moves by one, and the importer will refuse wherever a learner has work
   there. Joining the two keeps 207 sentences.

Then run the same command without `--scratch`. For a new story: `npm run books:ai -- <pdf>
data/books/qisas/02-<name>.json`.

## Decision: replaced (user, 2026-11-27)

The user chose to replace the existing chapter with this one, review list still open. The same
command without `--scratch` wrote `data/books/qisas/01-ibrahim.json` from the cache (no API calls,
$0) and imported it: 208 sentences, 1 new, 87 changed, 0 removed. The verse after `للملك:` stays a
sentence of its own: sentence 127 is cut in two, and old positions 128–207 moved to 129–208. The
87 changed positions are 3, 7, 47, 64, 112, 121 (readings) and 127–207 (the shift).

- **The old chapter** is in git history: `git show 4b1d591:data/books/qisas/01-ibrahim.json`.
  Its source transcription stays in `data/sources/qisas-1/`.
- **Databases with learner work:** this worktree's database had no accounts. Elsewhere, the
  importer refuses the change wherever a learner has work on a sentence that moved or changed
  (any of the 87 positions above), and rolls back. Seeding such a database
  means deciding about that work first.
- **Still to do:** a person works through `review.md` against the page.
