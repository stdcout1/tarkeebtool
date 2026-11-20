import type { Analysis, AnalysisStatus, Id } from '../schema/analysis.ts';
import { headEdges, nodeKinds, phraseSpan, segmentIndex, segmentsInOrder } from './nodes.ts';

export type WarningCode =
  | 'segments-mismatch'
  | 'duplicate-id'
  | 'multiple-heads'
  | 'cycle'
  | 'dangling-edge'
  | 'self-edge'
  | 'phrase-span'
  | 'phrase-overlap'
  | 'unlabelled'
  | 'unattached';

export interface Warning {
  code: WarningCode;
  message: string;
  ids: Id[];
}

/** Structural invariants (HANDOFF §5b). Never throws; returns warnings. */
export function validate(a: Analysis): Warning[] {
  const out: Warning[] = [];
  const warn = (code: WarningCode, message: string, ...ids: Id[]) =>
    out.push({ code, message, ids });

  // 1. Segments concatenate to the word.
  for (const w of a.words) {
    if (w.kind !== 'token') continue;
    const joined = w.segments.map((s) => s.text).join('');
    if (joined !== w.text) {
      warn('segments-mismatch', `Parts of "${w.text}" spell "${joined}"`, w.id);
    }
  }

  // Unique ids across words, segments, phrases, edges.
  const seen = new Set<Id>();
  const all = [
    ...a.words.map((w) => w.id),
    ...segmentsInOrder(a).map((s) => s.id),
    ...a.phrases.map((p) => p.id),
    ...a.edges.map((e) => e.id),
  ];
  for (const id of all) {
    if (seen.has(id)) warn('duplicate-id', `Id "${id}" is used more than once`, id);
    seen.add(id);
  }

  // 2/3. Edges reference nodes; one head per node; no cycles.
  const kinds = nodeKinds(a);
  const heads = new Map<Id, Id[]>();
  for (const e of a.edges) {
    if (!kinds.has(e.dep) || !kinds.has(e.head)) {
      warn('dangling-edge', `Link ${e.id} points at a missing part`, e.id);
      continue;
    }
    if (e.dep === e.head) {
      warn('self-edge', `Link ${e.id} points at itself`, e.id);
      continue;
    }
    if (e.status !== 'confirmed') continue;
    heads.set(e.dep, [...(heads.get(e.dep) ?? []), e.head]);
  }
  for (const [dep, hs] of heads) {
    if (hs.length > 1) warn('multiple-heads', `"${dep}" has ${hs.length} heads`, dep, ...hs);
  }
  const headOf = new Map([...heads].map(([dep, hs]) => [dep, hs[0] as Id]));
  const reported = new Set<Id>();
  for (const start of headOf.keys()) {
    const path: Id[] = [];
    const onPath = new Set<Id>();
    let cur: Id | undefined = start;
    while (cur !== undefined && !onPath.has(cur)) {
      onPath.add(cur);
      path.push(cur);
      cur = headOf.get(cur);
    }
    if (cur !== undefined) {
      const cycle = path.slice(path.indexOf(cur));
      const key = [...cycle].sort().join(',');
      if (!reported.has(key)) {
        reported.add(key);
        warn('cycle', `Links form a loop: ${cycle.join(' → ')}`, ...cycle);
      }
    }
  }

  // 3. Phrases: contiguous, no partial overlap.
  const index = segmentIndex(a);
  const spans: { id: Id; span: [number, number] }[] = [];
  for (const p of a.phrases) {
    const span = phraseSpan(p, index);
    if (!span) warn('phrase-span', `Phrase ${p.id} does not span a run of parts`, p.id);
    else spans.push({ id: p.id, span });
  }
  for (let i = 0; i < spans.length; i++) {
    for (let j = i + 1; j < spans.length; j++) {
      const [a1, b1] = (spans[i] as (typeof spans)[number]).span;
      const [a2, b2] = (spans[j] as (typeof spans)[number]).span;
      const disjoint = b1 < a2 || b2 < a1;
      const nested = (a1 <= a2 && b2 <= b1) || (a2 <= a1 && b1 <= b2);
      if (!disjoint && !nested) {
        warn(
          'phrase-overlap',
          'Phrases partly overlap',
          (spans[i] as (typeof spans)[number]).id,
          (spans[j] as (typeof spans)[number]).id,
        );
      }
    }
  }

  return out;
}

/**
 * Roots: nodes with no confirmed head. A headless segment inside a phrase is
 * represented by that phrase (the phrase links on as one unit), so it is not a root.
 */
export function roots(a: Analysis): Id[] {
  const headOf = headEdges(a);
  const index = segmentIndex(a);
  const spans = a.phrases
    .map((p) => phraseSpan(p, index))
    .filter((s): s is [number, number] => s !== null);
  const insidePhrase = (segIdx: number) => spans.some(([f, t]) => f <= segIdx && segIdx <= t);

  const out: Id[] = [];
  for (const s of segmentsInOrder(a)) {
    if (headOf.has(s.id)) continue;
    if (insidePhrase(index.get(s.id) as number)) continue;
    out.push(s.id);
  }
  for (const p of a.phrases) {
    if (headOf.has(p.id)) continue;
    // A phrase nested in a larger phrase is represented by the outer one.
    const span = phraseSpan(p, index);
    const nested =
      span !== null &&
      a.phrases.some((q) => {
        if (q.id === p.id) return false;
        const qs = phraseSpan(q, index);
        return (
          qs !== null &&
          qs[0] <= span[0] &&
          span[1] <= qs[1] &&
          !(qs[0] === span[0] && qs[1] === span[1])
        );
      });
    if (!nested) out.push(p.id);
  }
  return out;
}

/** Resumption particles (POS REM) may start an independent clause with its own root. */
function allowedRoots(a: Analysis): number {
  return 1 + segmentsInOrder(a).filter((s) => s.pos === 'REM').length;
}

/** Completeness warnings: unlabelled parts and extra roots. */
export function completeness(a: Analysis): Warning[] {
  const out: Warning[] = [];
  for (const s of segmentsInOrder(a)) {
    if (!s.type || !s.role) {
      out.push({ code: 'unlabelled', message: `"${s.text}" needs a type and role`, ids: [s.id] });
    }
  }
  const r = roots(a);
  if (r.length > allowedRoots(a)) {
    out.push({
      code: 'unattached',
      message: `${r.length - 1} part(s) are not linked to a head`,
      ids: r,
    });
  }
  return out;
}

export function isComplete(a: Analysis): boolean {
  return validate(a).length === 0 && completeness(a).length === 0;
}

export function analysisStatus(a: Analysis): AnalysisStatus {
  if (isComplete(a)) return 'complete';
  const touched =
    a.edges.length > 0 ||
    a.phrases.length > 0 ||
    a.words.some((w) => w.kind === 'hidden' || w.segments.length > 1) ||
    segmentsInOrder(a).some((s) => s.type || s.role || s.pos);
  return touched ? 'in_progress' : 'not_started';
}

/** Labelled-part progress for the card header ("4 of 6 parts labelled"). */
export function progress(a: Analysis): { labelled: number; total: number } {
  const segs = segmentsInOrder(a);
  return { labelled: segs.filter((s) => s.type && s.role).length, total: segs.length };
}
