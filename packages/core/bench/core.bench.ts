/**
 * The canonical benchmark (`npm run bench`): core's hot paths on the spec's eight examples.
 * DB-free and deterministic. Shared harness: change it only when asked (CLAUDE.md, "Parallel
 * benchmarking rules"); prototypes record their results in a branch-local BENCHMARK.md.
 */
import { test } from 'vitest';
import { advisories } from '../src/advise/advisories.ts';
import { type Measure, scene } from '../src/diagram/scene.ts';
import type { AnalysisDoc, CompositionNode } from '../src/model/doc.ts';
import { checkIntegrity } from '../src/model/integrity.ts';
import { makeView } from '../src/model/view.ts';
import { applyOp, type Op } from '../src/ops/ops.ts';
import { irab } from '../src/project/irab.ts';
import { narrative } from '../src/project/narrative.ts';
import { exampleNames, loadExample } from '../test/examples.ts';

const docs: [string, AnalysisDoc][] = exampleNames.map((n) => [n, loadExample(n)]);
/** Text widths without a browser: proportional to length (the layout work is the same). */
const measure: Measure = {
  sentence: (t) => 12 * t.length,
  typeChip: (t) => 7 * t.length,
  roleChip: (t) => 8 * t.length,
  label: (t) => 7 * t.length,
};

/** A fixed edit: every edge's role cleared then restored (2 ops per edge), applied in turn. */
function editOps(doc: AnalysisDoc): Op[] {
  const edges = Object.values(doc.nodes)
    .filter((n): n is CompositionNode => n.kind === 'composition')
    .flatMap((n) => n.children);
  return edges.flatMap((e) => [
    { op: 'role.set', edgeId: e.id, role: null } as Op,
    { op: 'role.set', edgeId: e.id, role: e.role } as Op,
  ]);
}

// Vitest 5 benchmarks: each example is a test that compares its hot paths in one table.
for (const [name, doc] of docs) {
  test(name, async ({ bench }) => {
    const view = makeView(doc);
    const ops = editOps(doc);
    await bench.compare(
      bench('makeView', () => {
        makeView(doc);
      }),
      bench('checkIntegrity (all views)', () => {
        checkIntegrity(doc);
      }),
      bench('scene (diagram layout)', () => {
        scene(doc, measure, view, { relations: 'all' });
      }),
      bench('advisories', () => {
        advisories(doc, view);
      }),
      bench("irab (word-by-word i'rab)", () => {
        irab(doc, view);
      }),
      bench('narrative (tarkib)', () => {
        narrative(doc, view);
      }),
      bench(`applyOp x${ops.length} (with integrity check)`, () => {
        let d = doc;
        for (const op of ops) d = applyOp(d, op).doc;
      }),
    );
  });
}
