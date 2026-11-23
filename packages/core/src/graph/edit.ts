import { nanoid } from 'nanoid';
import { stripMarks } from '../irab/arabic.ts';
import type {
  Analysis,
  Edge,
  Id,
  Phrase,
  PhraseTag,
  Segment,
  WordType,
} from '../schema/analysis.ts';
import { phraseTags, type Role, roleById } from '../tagsets/index.ts';
import { headEdges, nodeKinds, phraseSpan, segmentIndex, segmentsInOrder } from './nodes.ts';
import { validate } from './validate.ts';

/**
 * Pure editing operations. Each returns a new Analysis (or the same object when the edit
 * doesn't apply), so the editor's undo history is just a list of graphs.
 */

const newId = () => nanoid(10);

/** Attached pronouns (bare letters) that make a non-initial ism part a ضمير. */
const PRONOUN_SUFFIXES = new Set([
  'ت',
  'تما',
  'تم',
  'تن',
  'نا',
  'ه',
  'ها',
  'هما',
  'هم',
  'هن',
  'ك',
  'كما',
  'كم',
  'كن',
  'ي',
  'ني',
  'وا',
  'ا',
  'ن',
]);

const HARF_POS: Record<string, string> = {
  harf_jarr: 'P',
  harf_atf: 'CONJ',
  harf_nasb: 'ACC',
  harf_nafy: 'NEG',
};

function mapSegment(
  a: Analysis,
  id: Id,
  fn: (s: Segment, partIndex: number, hidden: boolean) => Segment,
): Analysis {
  let changed = false;
  const words = a.words.map((w) => {
    if (!w.segments.some((s) => s.id === id)) return w;
    changed = true;
    return {
      ...w,
      segments: w.segments.map((s, i) => (s.id === id ? fn(s, i, w.kind === 'hidden') : s)),
    };
  });
  return changed ? { ...a, words } : a;
}

/** The QAC part-of-speech tag implied by a part's type, role and position. */
export function inferPos(s: Segment, partIndex: number, hidden: boolean): string | undefined {
  if (s.type === 'fil') return 'V';
  if (s.type === 'harf') return s.role ? HARF_POS[s.role] : undefined;
  if (s.type === 'ism') {
    if (hidden) return 'PRON';
    if (partIndex > 0 && PRONOUN_SUFFIXES.has(stripMarks(s.text))) return 'PRON';
    return 'N';
  }
  return undefined;
}

const withPos = (s: Segment, i: number, hidden: boolean): Segment => {
  const pos = inferPos(s, i, hidden);
  const { pos: _old, ...rest } = s;
  return pos === undefined ? rest : { ...rest, pos };
};

export function findSegment(a: Analysis, id: Id): Segment | undefined {
  for (const w of a.words) for (const s of w.segments) if (s.id === id) return s;
  return undefined;
}

/** Set a part's type. A role that doesn't allow the new type is cleared. */
export function setType(a: Analysis, segId: Id, type: WordType): Analysis {
  return mapSegment(a, segId, (s, i, hidden) => {
    const next: Segment = { ...s, type };
    // A new type starts its role afresh; the same type keeps it.
    if (s.type !== type) delete next.role;
    return withPos(next, i, hidden);
  });
}

/** Set a part's role (and its type, if unset). Its outgoing link takes the role's relation. */
export function setRole(a: Analysis, segId: Id, roleId: string): Analysis {
  const role = roleById(roleId);
  if (!role) return a;
  const out = mapSegment(a, segId, (s, i, hidden) => {
    const type = s.type && role.types.includes(s.type) ? s.type : role.types[0];
    return withPos({ ...s, type, role: roleId }, i, hidden);
  });
  return role.relation ? relinkFrom(out, segId, role.relation) : out;
}

/** The node's confirmed outgoing link takes this relation. */
function relinkFrom(a: Analysis, depId: Id, relation: string): Analysis {
  return {
    ...a,
    edges: a.edges.map((e) =>
      e.dep === depId && e.status === 'confirmed' ? { ...e, relation } : e,
    ),
  };
}

/** Default relation for a link from this node (Connect tool). */
export function defaultRelation(a: Analysis, depId: Id): string {
  const phrase = a.phrases.find((p) => p.id === depId);
  const roleId = phrase ? phrase.role : findSegment(a, depId)?.role;
  const role: Role | undefined = roleById(roleId);
  return role?.relation ?? 'link';
}

function wouldCycle(a: Analysis, dep: Id, head: Id): boolean {
  const heads = headEdges(a);
  const seen = new Set<Id>();
  let cur: Id | undefined = head;
  while (cur !== undefined && !seen.has(cur)) {
    if (cur === dep) return true;
    seen.add(cur);
    cur = heads.get(cur)?.head;
  }
  return false;
}

/**
 * Link dependent → head. Replaces the dependent's previous head (one head per node).
 * Refuses self-links, unknown nodes and links that would close a loop.
 */
export function addEdge(
  a: Analysis,
  dep: Id,
  head: Id,
  relation = defaultRelation(a, dep),
): Analysis {
  const kinds = nodeKinds(a);
  if (dep === head || !kinds.has(dep) || !kinds.has(head)) return a;
  const without = { ...a, edges: a.edges.filter((e) => e.dep !== dep) };
  if (wouldCycle(without, dep, head)) return a;
  const edge: Edge = { id: newId(), dep, head, relation, status: 'confirmed' };
  return { ...without, edges: [...without.edges, edge] };
}

export function removeEdge(a: Analysis, edgeId: Id): Analysis {
  const edges = a.edges.filter((e) => e.id !== edgeId);
  return edges.length === a.edges.length ? a : { ...a, edges };
}

/** Drop edges, phrases and notes that point at ids no longer in the graph. */
function prune(a: Analysis): Analysis {
  const segIds = new Set(segmentsInOrder(a).map((s) => s.id));
  const index = segmentIndex(a);
  const phrases = a.phrases.filter(
    (p) => segIds.has(p.from) && segIds.has(p.to) && phraseSpan(p, index),
  );
  const nodes = new Set([
    ...segIds,
    ...phrases.map((p) => p.id),
    ...a.words.filter((w) => w.kind === 'hidden').map((w) => w.id),
  ]);
  const edges = a.edges.filter((e) => nodes.has(e.dep) && nodes.has(e.head));
  const notes = Object.fromEntries(Object.entries(a.notes).filter(([id]) => segIds.has(id)));
  return { ...a, phrases, edges, notes };
}

/**
 * Split a word into parts (texts must concatenate to the word). A part that keeps the same
 * text at the same position keeps its id, labels, links and notes.
 */
export function splitWord(a: Analysis, wordId: Id, parts: string[]): Analysis {
  const word = a.words.find((w) => w.id === wordId);
  if (word?.kind !== 'token' || parts.join('') !== word.text || parts.some((p) => !p)) return a;
  const old = new Map<string, Segment>();
  let offset = 0;
  for (const s of word.segments) {
    old.set(`${offset}:${s.text}`, s);
    offset += s.text.length;
  }
  offset = 0;
  const segments = parts.map((text) => {
    const kept = old.get(`${offset}:${text}`);
    offset += text.length;
    return kept ?? { id: newId(), text };
  });
  const words = a.words.map((w) => (w.id === wordId ? { ...w, segments } : w));
  return prune({ ...a, words });
}

/** Insert an implied word (e.g. ضمير مستتر هُوَ) after `afterWordId`. */
export function insertHidden(a: Analysis, afterWordId: Id, text: string): Analysis {
  const i = a.words.findIndex((w) => w.id === afterWordId);
  if (i < 0 || !text.trim()) return a;
  const seg: Segment = { id: newId(), text: text.trim(), type: 'ism', pos: 'PRON' };
  const words = [...a.words];
  words.splice(i + 1, 0, { id: newId(), kind: 'hidden', text: seg.text, segments: [seg] });
  return { ...a, words };
}

/**
 * Best guess at a new phrase's kind from the roles already given, or undefined: PP when it opens
 * with a حرف جر, ADV with a ظرف, POSS when its second part is a مضاف إليه, DESC when a نعت.
 * The learner confirms or changes it in the phrase popover.
 */
export function guessPhraseTag(a: Analysis, fromSeg: Id, toSeg: Id): PhraseTag | undefined {
  const index = segmentIndex(a);
  const order = segmentsInOrder(a);
  const fi = index.get(fromSeg);
  const ti = index.get(toSeg);
  if (fi === undefined || ti === undefined) return undefined;
  const run = order.slice(Math.min(fi, ti), Math.max(fi, ti) + 1);
  const first = run[0]?.role;
  if (first === 'harf_jarr') return 'PP';
  if (first === 'zarf') return 'ADV';
  const rest = run.slice(1).map((s) => s.role);
  if (rest.includes('mudaf_ilayh')) return 'POSS';
  if (rest.includes('naat')) return 'DESC';
  return undefined;
}

/** Group a contiguous run of parts into a phrase, with `tag` or the guessed kind. */
export function addPhrase(a: Analysis, fromSeg: Id, toSeg: Id, tag?: PhraseTag): Analysis {
  const index = segmentIndex(a);
  const fi = index.get(fromSeg);
  const ti = index.get(toSeg);
  if (fi === undefined || ti === undefined) return a;
  const [from, to] = fi <= ti ? [fromSeg, toSeg] : [toSeg, fromSeg];
  if (a.phrases.some((p) => p.from === from && p.to === to)) return a;
  const resolved = tag ?? guessPhraseTag(a, from, to);
  const phrase = { id: newId(), from, to, ...(resolved ? { tag: resolved } : {}) };
  const next = { ...a, phrases: [...a.phrases, phrase] };
  return validate(next).some((w) => w.code === 'phrase-overlap') ? a : next;
}

/** The phrase that spans exactly these parts (either order), if any. */
export function phraseBetween(a: Analysis, s1: Id, s2: Id): Phrase | undefined {
  return a.phrases.find((p) => (p.from === s1 && p.to === s2) || (p.from === s2 && p.to === s1));
}

/**
 * Classify a phrase. A شبه جملة kind (PP, ADV) takes no role: its role is dropped and its link
 * becomes متعلق.
 */
export function setPhraseTag(a: Analysis, phraseId: Id, tag: PhraseTag): Analysis {
  const p = a.phrases.find((x) => x.id === phraseId);
  if (!p || p.tag === tag) return a;
  const attaches = phraseTags[tag].attaches;
  const phrases = a.phrases.map((x) => {
    if (x.id !== phraseId) return x;
    const { role: _drop, ...rest } = x;
    return attaches ? { ...rest, tag } : { ...x, tag };
  });
  const out = { ...a, phrases };
  return attaches && p.role ? relinkFrom(out, phraseId, 'link') : out;
}

/** Give a phrase a role (an اسم role); its outgoing link takes the role's relation. */
export function setPhraseRole(a: Analysis, phraseId: Id, roleId: string): Analysis {
  const role = roleById(roleId);
  const p = a.phrases.find((x) => x.id === phraseId);
  if (!role || !p || (p.tag && phraseTags[p.tag].attaches)) return a;
  const out = {
    ...a,
    phrases: a.phrases.map((x) => (x.id === phraseId ? { ...x, role: roleId } : x)),
  };
  return role.relation ? relinkFrom(out, phraseId, role.relation) : out;
}

export function removePhrase(a: Analysis, phraseId: Id): Analysis {
  if (!a.phrases.some((p) => p.id === phraseId)) return a;
  return prune({ ...a, phrases: a.phrases.filter((p) => p.id !== phraseId) });
}

/** Erase a part's analysis: its labels and links. A hidden word is removed entirely. */
export function clearPart(a: Analysis, segId: Id): Analysis {
  const hidden = a.words.find((w) => w.kind === 'hidden' && w.segments.some((s) => s.id === segId));
  if (hidden) return prune({ ...a, words: a.words.filter((w) => w !== hidden) });
  const cleared = mapSegment(a, segId, (s) => ({ id: s.id, text: s.text }));
  return { ...cleared, edges: cleared.edges.filter((e) => e.dep !== segId && e.head !== segId) };
}

export function setNote(a: Analysis, segId: Id, note: Analysis['notes'][string] | null): Analysis {
  const notes = { ...a.notes };
  if (note) notes[segId] = note;
  else delete notes[segId];
  return { ...a, notes };
}

/** Turn down a suggestion (by its key); it stays hidden, saved with the analysis. */
export function dismissSuggestion(a: Analysis, key: string): Analysis {
  return a.dismissed.includes(key) ? a : { ...a, dismissed: [...a.dismissed, key] };
}

export function setIrabOverride(a: Analysis, segId: Id, irab: string | null): Analysis {
  return mapSegment(a, segId, (s) => {
    const { irab: _old, ...rest } = s;
    return irab ? { ...rest, irab } : rest;
  });
}
