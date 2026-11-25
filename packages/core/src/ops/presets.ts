/**
 * Presets (spec §5, registry `presets`): editor macros that build a standard traditional analysis,
 * implied words included, in one step. They add no new types: the expansion is ordinary groups,
 * roles and implicit nodes the learner can edit. `expands_to` is parsed from the registry:
 *
 *   node    := cx '{' entry (',' entry)* '}' | 'host{' … '}' | '$'N ['(' hint ')'] | implicit
 *   entry   := role-slug ':' node | '...'
 *   implicit:= 'implicit(' 'mustatir' | text ('|' text)* | '=' … ')'
 */
import type { Id, TermId } from '../model/doc.ts';
import type { View } from '../model/view.ts';
import { presetOf, registry } from '../registry/index.ts';
import type { Op } from './ops.ts';

export type PresetNode =
  | { t: 'cx'; cx: TermId; host: boolean; entries: { role: TermId; node: PresetNode }[] }
  | { t: 'pick'; n: number; hint?: string }
  | { t: 'implicit'; mustatir: boolean; texts: string[]; from?: string };

export function parsePreset(src: string): PresetNode {
  let i = 0;
  const ws = () => {
    while (i < src.length && /\s/.test(src[i] as string)) i++;
  };
  const expect = (c: string) => {
    ws();
    if (src[i] !== c) throw new Error(`expected ${c} at ${i} in ${src}`);
    i++;
  };
  const until = (stop: string) => {
    const j = src.indexOf(stop, i);
    if (j < 0) throw new Error(`missing ${stop} in ${src}`);
    const s = src.slice(i, j);
    i = j + 1;
    return s.trim();
  };
  const node = (): PresetNode => {
    ws();
    if (src[i] === '$') {
      i++;
      const m = /^\d+/.exec(src.slice(i));
      if (!m) throw new Error(`bad pick at ${i}`);
      i += m[0].length;
      if (src[i] === '(') {
        i++;
        return { t: 'pick', n: Number(m[0]), hint: until(')') };
      }
      return { t: 'pick', n: Number(m[0]) };
    }
    if (src.startsWith('implicit(', i)) {
      i += 'implicit('.length;
      const body = until(')');
      if (body === 'mustatir') return { t: 'implicit', mustatir: true, texts: [] };
      if (body.startsWith('='))
        return { t: 'implicit', mustatir: false, texts: [], from: body.slice(1).trim() };
      return { t: 'implicit', mustatir: false, texts: body.split('|').map((x) => x.trim()) };
    }
    const m = /^[a-z_/]+/.exec(src.slice(i));
    if (!m) throw new Error(`unexpected ${src.slice(i, i + 10)}`);
    i += m[0].length;
    const host = m[0] === 'host';
    expect('{');
    const entries: { role: TermId; node: PresetNode }[] = [];
    for (;;) {
      ws();
      if (src[i] === '}') {
        i++;
        break;
      }
      if (src.startsWith('...', i)) {
        i += 3;
      } else {
        const k = /^[a-z_]+/.exec(src.slice(i));
        if (!k) throw new Error(`bad slot at ${i}`);
        i += k[0].length;
        expect(':');
        entries.push({ role: `role/${k[0]}`, node: node() });
      }
      ws();
      if (src[i] === ',') i++;
    }
    return { t: 'cx', cx: host ? '' : m[0], host, entries };
  };
  const out = node();
  ws();
  if (i < src.length) throw new Error(`trailing ${src.slice(i)}`);
  return out;
}

/** How many picked parts or groups a preset needs ($1…$n), in reading order. */
export function presetArity(id: TermId): number {
  const src = presetOf(id)?.expands_to ?? '';
  return Math.max(0, ...[...src.matchAll(/\$(\d+)/g)].map((m) => Number(m[1])));
}

export const presets = () => registry.presets;

/**
 * Expand a preset over picked nodes ($1 = picks[0] …): implied words are created (the first text
 * offered, e.g. كائن of كائن|مستقر; a hidden pronoun for `mustatir`), groups are built bottom-up
 * with the roles the preset names. A `host{…}` adds its slots to the first pick's group.
 */
export function expandPresetOps(view: View, id: TermId, picks: Id[], newId: () => Id): Op | null {
  const p = presetOf(id);
  if (!p) return null;
  const tree = parsePreset(p.expands_to);
  if (picks.length < presetArity(id)) return null;
  const ops: Op[] = [];
  const firstLeafSegment = (nodeId: Id): Id | undefined => {
    const n = view.resolve(nodeId);
    if (n.kind === 'leaf') return n.segmentId;
    if (n.kind === 'implicit') return n.anchor?.segmentId;
    if (n.kind === 'composition') {
      for (const c of view.children(n)) {
        const s = firstLeafSegment(c.node.id);
        if (s) return s;
      }
    }
    return undefined;
  };
  /** The first pick inside a preset subtree (implied words are drawn before it). */
  const firstPick = (n: PresetNode): number | undefined =>
    n.t === 'pick'
      ? n.n
      : n.t === 'cx'
        ? n.entries.map((e) => firstPick(e.node)).find((x) => x !== undefined)
        : undefined;
  const fallback = picks.map(firstLeafSegment).find(Boolean);

  const build = (n: PresetNode, anchor = fallback): Id => {
    if (n.t === 'pick') return picks[n.n - 1] as Id;
    if (n.t === 'implicit') {
      const nid = newId();
      ops.push({
        op: 'implicit.create',
        nodeId: nid,
        implicitKind: n.mustatir ? 'mustatir' : 'muqaddar',
        ...(n.mustatir ? { wordClass: 'class/damir_mustatir' } : {}),
        ...(n.texts[0] ? { text: n.texts[0] } : {}),
        ...(anchor ? { anchor: { segmentId: anchor, side: 'before' as const } } : {}),
      });
      return nid;
    }
    const local = firstPick(n);
    const here =
      local !== undefined ? (firstLeafSegment(picks[local - 1] as Id) ?? anchor) : anchor;
    const kids = n.entries.map((e) => ({ id: build(e.node, here), role: e.role }));
    if (n.host) {
      // Into the group that holds the first pick, beside it.
      const holder = picks[0] ? view.parentOf.get(picks[0]) : undefined;
      for (const k of kids) {
        if (holder)
          ops.push({
            op: 'reparent',
            nodeId: k.id,
            newParentId: holder.parent.id,
            edgeId: newId(),
            role: k.role,
          });
      }
      return holder?.parent.id ?? (kids[0]?.id as Id);
    }
    const gid = newId();
    ops.push({
      op: 'group',
      nodeId: gid,
      childIds: kids.map((k) => k.id),
      edgeIds: kids.map(() => newId()),
      construction: n.cx,
      roles: kids.map((k) => k.role),
      parentEdgeId: newId(),
    });
    return gid;
  };
  build(tree);
  return { op: 'batch', label: `preset ${id}`, ops };
}
