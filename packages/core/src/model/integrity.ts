/**
 * Integrity invariants I1–I8 (spec §10.3): the only hard rules. They protect the data, never the
 * grammar. A port of the example checks in docs/tarkib-spec/tools/validate.py, run on every view.
 */
import { isUserTerm, termKinds } from '../registry/index.ts';
import { type AnalysisDoc, checkSchema, type Id, type Node } from './doc.ts';
import { allSelections, makeView } from './view.ts';

export type IntegrityCode = 'I1' | 'I2' | 'I3' | 'I4' | 'I5' | 'I6' | 'I7' | 'I8';
export interface IntegrityIssue {
  code: IntegrityCode;
  message: string;
  /** I5's stale segment is a warning until repaired; everything else is an error. */
  severity: 'error' | 'warning';
}

const MARK = /\p{M}/u;

/** Checks every invariant on the document and on every view. */
export function checkIntegrity(doc: AnalysisDoc): IntegrityIssue[] {
  const out: IntegrityIssue[] = [];
  const err = (code: IntegrityCode, message: string) =>
    out.push({ code, message, severity: 'error' });

  // I8 first: the rest assumes the document's shape.
  for (const m of checkSchema(doc)) err('I8', m);
  if (out.length) return out;

  const text = doc.source.text;
  const { segments: segs, nodes, relations } = doc;

  /** A registry reference: known, or a custom `user/` term (I1). */
  const term = (id: string | null | undefined, kinds: string[], where: string) => {
    if (!id || isUserTerm(id)) return;
    const k = termKinds.get(id);
    if (!k) err('I1', `${where}: unknown registry term ${id}`);
    else if (!kinds.includes(k))
      err('I1', `${where}: ${id} is a ${k}, expected ${kinds.join('/')}`);
  };

  // I4 segments: inside the text, quote matches, grapheme-aligned, no overlap unless restored.
  for (const [sid, s] of Object.entries(segs)) {
    if (s.id !== sid) err('I1', `segment key ${sid} ≠ id ${s.id}`);
    if (s.sourceId !== doc.source.id) err('I1', `segment ${sid} points at another source`);
    const { start: a, end: b } = s.span;
    if (!(a >= 0 && a < b && b <= text.length)) {
      err('I4', `segment ${sid} span is outside the text`);
      continue;
    }
    if (text.slice(a, b) !== s.quote.exact) {
      if (s.stale)
        out.push({ code: 'I5', message: `segment ${sid} is stale`, severity: 'warning' });
      else err('I4', `segment ${sid} quote does not match the text`);
    }
    if (MARK.test(text[a] as string)) err('I4', `segment ${sid} starts on a combining mark`);
    if (b < text.length && MARK.test(text[b] as string))
      err('I4', `segment ${sid} ends before a combining mark`);
  }
  const spans = Object.values(segs).sort(
    (x, y) => x.span.start - y.span.start || x.span.end - y.span.end,
  );
  spans.forEach((s, i) => {
    const t = spans[i + 1];
    if (t && t.span.start < s.span.end && !(s.restored || t.restored)) {
      err('I4', `segments ${s.id} and ${t.id} overlap`);
    }
  });

  // I1 references; I5 leaves; I6 choices.
  const edgeIds = new Set<Id>();
  const allIds = new Set<Id>([...Object.keys(segs)]);
  const dup = (id: Id, what: string) => {
    if (allIds.has(id)) err('I1', `duplicate id ${id} (${what})`);
    allIds.add(id);
  };
  for (const [nid, n] of Object.entries(nodes)) {
    if (n.id !== nid) err('I1', `node key ${nid} ≠ id ${n.id}`);
    dup(nid, 'node');
    for (const k of Object.keys(n.attrs ?? {})) term(k, ['attribute'], nid);
    if (n.kind === 'leaf') {
      if (!segs[n.segmentId]) err('I5', `leaf ${nid} points at a missing segment`);
      else if (segs[n.segmentId]?.stale)
        out.push({ code: 'I5', message: `leaf ${nid}: stale segment`, severity: 'warning' });
      term(n.wordClass, ['class'], nid);
    } else if (n.kind === 'implicit') {
      term(n.wordClass, ['class'], nid);
      if (n.anchor && !segs[n.anchor.segmentId]) err('I1', `implicit ${nid} anchor is missing`);
    } else if (n.kind === 'composition') {
      term(n.construction, ['construction'], nid);
      for (const e of n.children) {
        if (edgeIds.has(e.id)) err('I1', `duplicate edge ${e.id}`);
        edgeIds.add(e.id);
        dup(e.id, 'edge');
        if (e.childId !== null && !nodes[e.childId])
          err('I1', `edge ${e.id} points at a missing node`);
        term(e.role, ['role'], e.id);
        for (const q of e.qualifiers ?? []) term(q, ['qualifier'], e.id);
      }
      for (const f of Object.keys(n.facets ?? {})) term(f, ['facet'], nid);
    } else {
      if (!n.alternatives.length) err('I6', `choice ${nid} has no alternative`);
      for (const a of n.alternatives) {
        dup(a.id, 'alternative');
        if (!nodes[a.nodeId]) err('I1', `alternative ${a.id} points at a missing node`);
        term(a.role, ['role'], a.id);
        for (const r of a.relationIds ?? [])
          if (!relations[r]) err('I1', `alternative ${a.id}: missing relation ${r}`);
      }
    }
  }
  for (const r of doc.roots) if (!nodes[r]) err('I1', `root ${r} is missing`);
  for (const [rid, r] of Object.entries(relations)) {
    if (r.id !== rid) err('I1', `relation key ${rid} ≠ id ${r.id}`);
    dup(rid, 'relation');
    term(r.type, ['relation'], rid);
    for (const end of [r.from, r.to]) {
      if ('node' in end && !nodes[end.node])
        err('I7', `relation ${rid} endpoint ${end.node} is missing`);
      if ('edge' in end && !edgeIds.has(end.edge))
        err('I7', `relation ${rid} endpoint edge ${end.edge} is missing`);
      if ('abstract' in end) term(end.abstract, ['abstract'], rid);
    }
  }
  for (const rd of Object.values(doc.readings ?? {})) {
    for (const [c, a] of Object.entries(rd.select)) {
      const ch = nodes[c];
      if (ch?.kind !== 'choice' || !ch.alternatives.some((x) => x.id === a)) {
        err('I6', `reading ${rd.id} selects a missing alternative`);
      }
    }
  }
  if (out.some((i) => i.severity === 'error')) return out;

  // I2: the structural graph (composition → child, choice → alternative) is acyclic.
  const kids = (n: Node): Id[] =>
    n.kind === 'composition'
      ? n.children.flatMap((e) => (e.childId ? [e.childId] : []))
      : n.kind === 'choice'
        ? n.alternatives.map((a) => a.nodeId)
        : [];
  const state = new Map<Id, 1 | 2>();
  const dfs = (u: Id) => {
    state.set(u, 1);
    for (const v of kids(nodes[u] as Node)) {
      if (state.get(v) === 1) err('I2', `cycle through ${u} → ${v}`);
      else if (!state.has(v)) dfs(v);
    }
    state.set(u, 2);
  };
  for (const id of Object.keys(nodes)) if (!state.has(id)) dfs(id);
  if (out.some((i) => i.code === 'I2')) return out;

  // I3 per view: at most one structural parent. I7: both node endpoints of a relation are
  // present together in at least one view.
  const relNodes = Object.values(relations).map((r) => ({
    id: r.id,
    ends: [r.from, r.to].flatMap((e) => ('node' in e ? [e.node] : [])),
  }));
  const satisfied = new Set<Id>();
  for (const select of allSelections(doc)) {
    const v = makeView(doc, { select });
    const parent = new Map<Id, Id>();
    for (const n of v.reached) {
      if (n.kind !== 'composition') continue;
      for (const c of v.children(n)) {
        const p = parent.get(c.node.id);
        if (p !== undefined && p !== n.id)
          err('I3', `node ${c.node.id} has two parents in one view`);
        parent.set(c.node.id, n.id);
      }
    }
    const here = new Set(v.reached.map((n) => n.id));
    // A choice node counts as present when the edge that holds it is reached.
    for (const n of v.reached) {
      if (n.kind === 'composition') for (const e of n.children) if (e.childId) here.add(e.childId);
    }
    for (const r of relNodes) if (r.ends.every((e) => here.has(e))) satisfied.add(r.id);
  }
  for (const r of relNodes) {
    if (!satisfied.has(r.id)) err('I7', `relation ${r.id}: its endpoints are never in one view`);
  }
  return dedupe(out);
}

function dedupe(xs: IntegrityIssue[]) {
  const seen = new Set<string>();
  return xs.filter((x) => {
    const k = `${x.code}|${x.message}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Errors only (warnings such as a stale segment don't block a save). */
export const integrityErrors = (doc: AnalysisDoc) =>
  checkIntegrity(doc).filter((i) => i.severity === 'error');
