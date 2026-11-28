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
