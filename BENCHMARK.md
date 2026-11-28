# BENCHMARK: better-tarkib-irab

Branch notes for the generated-text work (iʿrāb and tarkeeb narrative). The plan and the
research behind it: `docs/irab-wording-research.md`; decisions: `docs/decisions.md`,
"Generated text".

## Approach

The two projections (`packages/core/src/project/irab.ts`, `narrative.ts`) run in the browser
on every render, so their cost is watched while they grow. The work replaces them with a
style-independent facts layer plus renderers that fill templates held in the registry
(`docs/tarkib-spec/registry/projections.yaml`). Budget: each projection on ex08 stays under
0.5 ms and under three times the baseline below. No cache is added: the harness reuses one
view, so a cache would hide the cost.

## Command

```
npm run bench -- --reporter=json --outputFile=<scratch path>/bench.json
```

The shared harness (`packages/core/bench/core.bench.ts`) is unchanged. The table shows the
latency mean of the two projection tasks per example. The JSON is not committed.

## Results

### Baseline: before any change to the projections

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

### Stage 2: facts layer, wording as templates (text unchanged)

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

### Stage 3: the narrative at Solving Tarkeeb's formulas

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

### Stage 4: the i'rab at the i'rab books' formulas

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

### Stage 5: bināʾ reasons, listed particles, governors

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
