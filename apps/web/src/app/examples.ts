import { type AnalysisDoc, parseDoc } from '@tarkeeb/core';

/**
 * The spec's eight worked analyses (docs/tarkib-spec/examples), for the /preview routes and the
 * tests. ex06–ex08 quote copyrighted books (gap G33) and ex03–ex04 are Qur'anic text in the spec's
 * spelling, so they are never seeded into a book; ex01, ex02 and ex05 also live in "Spec examples".
 */
const files = import.meta.glob<{ default: unknown }>(
  '../../../../docs/tarkib-spec/examples/*.json',
  {
    eager: true,
  },
);

export const examples: Record<string, AnalysisDoc> = Object.fromEntries(
  Object.entries(files)
    .map(
      ([path, mod]) => [path.replace(/^.*\/(ex\d+)\.json$/, '$1'), parseDoc(mod.default)] as const,
    )
    .sort(([a], [b]) => a.localeCompare(b)),
);
