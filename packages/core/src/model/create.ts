/**
 * A fresh analysis of a sentence: the text, one segment per written word (punctuation left out),
 * one leaf per segment,
 * all in an untyped sentence group under a text root (cx/nass). Nothing is classified or labelled:
 * the app never analyses (spec §1). The learner splits, labels and groups from here.
 */
import { nanoid } from 'nanoid';
import { REGISTRY_NAME, REGISTRY_VERSION } from '../registry/index.ts';
import { type AnalysisDoc, DOC_SCHEMA, type Id } from './doc.ts';

export const newId = (): Id => nanoid(10);

export function newDoc(text: string, makeId: () => Id = newId): AnalysisDoc {
  const t = text.normalize('NFC');
  const id = makeId();
  const sourceId = makeId();
  const segments: AnalysisDoc['segments'] = {};
  const nodes: AnalysisDoc['nodes'] = {};
  const sentenceId = makeId();
  const children: { id: Id; childId: Id; role: null }[] = [];
  let wordIndex = 0;
  for (const m of t.matchAll(/\S+/gu)) {
    // Punctuation is text, not a word: segments are stand-off spans and leave it out (§10.1).
    const lead = (/^[\p{P}\p{S}]+/u.exec(m[0])?.[0] ?? '').length;
    const trail = (/[\p{P}\p{S}]+$/u.exec(m[0])?.[0] ?? '').length;
    if (lead >= m[0].length) continue;
    const sid = makeId();
    const start = (m.index as number) + lead;
    const end = (m.index as number) + m[0].length - trail;
    segments[sid] = {
      id: sid,
      sourceId,
      span: { start, end },
      quote: { exact: t.slice(start, end) },
      wordIndex,
    };
    const nid = makeId();
    nodes[nid] = { id: nid, kind: 'leaf', segmentId: sid };
    children.push({ id: makeId(), childId: nid, role: null });
    wordIndex++;
  }
  nodes[sentenceId] = { id: sentenceId, kind: 'composition', construction: null, children };
  const rootId = makeId();
  nodes[rootId] = {
    id: rootId,
    kind: 'composition',
    construction: 'cx/nass',
    children: [{ id: makeId(), childId: sentenceId, role: null }],
  };
  return {
    schema: DOC_SCHEMA,
    id,
    registry: { name: REGISTRY_NAME as 'tarkib-registry', version: REGISTRY_VERSION },
    source: { id: sourceId, text: t, revision: 1 },
    segments,
    nodes,
    roots: [rootId],
    relations: {},
  };
}
