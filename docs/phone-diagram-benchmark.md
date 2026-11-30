# Benchmark: phones, phase 3 (branch `mobile-diagram`)

(The branch's `BENCHMARK.md`; it moved here so the merged branch doesn't carry a per-branch file.)

**Approach.** Phase 3 changes one hot path, `scene()` (`packages/core/src/diagram/scene.ts`): the
geometry comes from an option (`GEOMETRY.standard` or `.compact`) instead of the module constant,
the minimum width from `minWidth`, and the scene returns its geometry. The question is only
whether the layout got slower.

**Command.** `npm run bench -- --reporter=json --outputFile=<file>` (the shared harness,
unchanged), run twice back to back on the same machine state: first with `scene.ts` from the base
commit (`git show HEAD:packages/core/src/diagram/scene.ts`), then with this branch's. Nothing
else in core's source differs.

**Environment.** Base commit `3f826be` (+ this branch's working tree), Node 24.22.2, Intel
i7-1260P (16 threads), Linux 6.18. On battery, `powersave` governor: absolute numbers are about
twice a mains-powered run's. Each run started with the 1-minute load under 1.0 (0.97 and 0.92);
no other benchmark ran meanwhile.

**Results** (mean latency in µs; rme 2–4 %).

| Example | `scene` base | `scene` branch | change | `makeView` (untouched) change |
|---|---|---|---|---|
| ex01 | 71.3 | 75.0 | +5.2 % | +1.4 % |
| ex02 | 66.3 | 67.2 | +1.4 % | +0.7 % |
| ex03 | 708.2 | 706.6 | −0.2 % | −3.2 % |
| ex04 | 330.5 | 344.5 | +4.2 % | −6.7 % |
| ex05 | 61.8 | 61.5 | −0.4 % | −0.3 % |
| ex06 | 166.8 | 160.6 | −3.7 % | −2.7 % |
| ex07 | 192.5 | 111.1 | −42 % | −47 % |
| ex08 | 1137.4 | 622.8 | −45 % | −47 % |

**Reading.** No measurable slowdown: ex01–ex06 move within ±5 %, as much as `makeView`, which
this branch doesn't touch. ex07 and ex08 got faster in every task alike, `makeView` included: the
CPU's clock rose during the second run (battery power), not the code.

An earlier pair (base on an idle machine plugged in, branch later on battery) showed everything
twice as slow, `makeView` and the narrative included; it measured the power state and is not
used.
