import { canFill, focusGraph, graphTermOf, searchGraph } from '@tarkeeb/core';
import { describe, expect, it } from 'vitest';
import {
  askable,
  askedNodes,
  askKinds,
  baseState,
  closedFocus,
  countsLine,
  crumbsOf,
  flipFocus,
  focusOpenKey,
  keptQuestion,
  litPath,
  newlyOpened,
  pickLine,
  resultGroups,
  resultsLine,
  revealed,
  SUGGESTIONS,
  termOfNode,
  trailOf,
  withTrail,
} from './search.ts';

const term = (id: string) => graphTermOf(id) as NonNullable<ReturnType<typeof graphTermOf>>;

describe('results', () => {
  it('only close matches: one group, "Close matches for “majoor”"', () => {
    const groups = resultGroups('majoor', searchGraph('majoor'));
    expect(groups).toHaveLength(1);
    expect(groups[0]?.caption).toBe('Close matches for “majoor”');
    expect(groups[0]?.terms[0]?.id).toBe('role/majrur');
  });

  it('grouped by kind with counts, the group of the best hit first', () => {
    const groups = resultGroups('jumla', searchGraph('jumla'));
    expect(groups[0]?.id).toBe('cat');
    expect(groups[0]?.terms[0]?.id).toBe('cat/jumla');
    for (const g of groups) expect(g.caption).toMatch(new RegExp(` · ${g.terms.length}$`));
    expect(groups.map((g) => g.caption.split(' · ')[0])).toContain('Constructions');
    expect(resultGroups('', [])).toEqual([]);
  });

  it('counts, results and the pick in words', () => {
    expect(countsLine(term('role/majrur'))).toBe('in 1 · takes 4');
    expect(resultsLine(8)).toBe('8 results');
    expect(resultsLine(1)).toBe('1 result');
    expect(resultsLine(0)).toBe('No results');
    expect(pickLine('role/majrur')).toBe(
      'مجرور, object of a preposition: used in 1 construction, filled by 4 kinds of filler.',
    );
    expect(SUGGESTIONS.every((id) => graphTermOf(id))).toBe(true);
  });
});

describe('the question', () => {
  it('lists the other side: fillers for a role, roles for a filler', () => {
    expect(askKinds(term('role/majrur'))).toEqual(['cx', 'cat', 'class']);
    expect(askKinds(term('cat/jumla'))).toEqual(['role']);
    expect(askable(term('role/majrur'))).toBe(true);
  });

  it('a walk keeps it while it still fits, and drops it on the same side', () => {
    // From مجرور to مفعول به: still "Can جملة …?".
    expect(keptQuestion('role/maful_bih', 'cat/jumla')).toBe('cat/jumla');
    // From جملة to جملة فعلية, asked مفعول به: "Can جملة فعلية be a مفعول به?".
    expect(keptQuestion('cx/jumla_fiiliyya', 'role/maful_bih')).toBe('role/maful_bih');
    // From مجرور to جار ومجرور, asked جملة: both fillers, so it drops.
    expect(keptQuestion('cx/jar_majrur', 'cat/jumla')).toBeNull();
    expect(keptQuestion('cat/jumla', 'cat/jumla')).toBeNull();
    expect(keptQuestion('role/fail', null)).toBeNull();
  });
});

describe('the walk trail', () => {
  it('lives in history state beside the page’s own, and a bare address starts at the map', () => {
    expect(trailOf(null)).toEqual({ origin: { kind: 'map' }, trail: [] });
    const s = withTrail(
      { from: 'library' },
      { origin: { kind: 'construction', id: 'cx/idafa' }, trail: ['role/majrur'] },
    );
    expect(trailOf(s)).toEqual({
      origin: { kind: 'construction', id: 'cx/idafa' },
      trail: ['role/majrur'],
    });
    expect(baseState(s)).toEqual({ from: 'library' });
    expect(baseState(withTrail(null, { origin: { kind: 'map' }, trail: [] }))).toBeNull();
    expect(trailOf({ focus: { origin: { kind: 'focus', id: 'x' }, trail: [3] } })).toEqual({
      origin: { kind: 'map' },
      trail: [],
    });
  });

  it('shows the last three crumbs and folds the earlier ones', () => {
    expect(crumbsOf(['a', 'b'])).toEqual({
      folded: false,
      shown: [
        { id: 'a', index: 0 },
        { id: 'b', index: 1 },
      ],
    });
    const long = crumbsOf(['a', 'b', 'c', 'd', 'e']);
    expect(long.folded).toBe(true);
    expect(long.shown.map((c) => c.index)).toEqual([2, 3, 4]);
  });
});

describe('what the focus view has open', () => {
  it('starts folded; a toggle opens and closes in place', () => {
    const o = flipFocus(closedFocus(), 'cat', 'cat/jumla');
    expect(o.cats.has('cat/jumla')).toBe(true);
    expect(flipFocus(o, 'cat', 'cat/jumla').cats.size).toBe(0);
    expect(focusOpenKey(o)).not.toBe(focusOpenKey(closedFocus()));
  });

  it('opens what a lit path needs first, and says which toggle that was', () => {
    const closed = closedFocus();
    // From جملة, the path's role is folded into its family.
    const path = canFill('cat/jumla', 'role/maful_bih').paths[0] as string[];
    const open = revealed('cat/jumla', path, closed);
    expect([...open.families]).toEqual(['fam/fudla']);
    expect(newlyOpened(closed, open)).toBe('fam/fudla');
    // Nothing to open: the same object back (no new layout).
    const direct = canFill('role/maful_bih', 'cat/jumla').paths[0] as string[];
    expect(revealed('role/maful_bih', direct, closed)).toBe(closed);
    expect(revealed('role/majrur', [], closed)).toBe(closed);
  });
});

describe('nodes', () => {
  it('what a node stands for: its term, a duplicate’s term, a map reference’s construction', () => {
    expect(termOfNode({ key: 'role/majrur' })).toBe('role/majrur');
    expect(termOfNode({ key: 'via:cat/jumla', term: 'cat/jumla' })).toBe('cat/jumla');
    expect(termOfNode({ key: 'ref:cx/jar_majrur' })).toBe('cx/jar_majrur');
    expect(termOfNode({ key: 'fam/umda' })).toBeUndefined();
    expect(termOfNode({ key: 'any' })).toBeUndefined();
    expect(termOfNode({ key: 'empty:used', placeholder: true })).toBeUndefined();
  });

  it('a lit path: the centre, the path’s terms on its side, and the links between them', () => {
    const closed = closedFocus();
    const path = ['role/maful_bih', 'cat/jumla', 'cx/jumla_ismiyya_wasf'];
    const g = focusGraph('role/maful_bih', revealed('role/maful_bih', path, closed));
    const edges = g.edges.map((e) => ({ ...e, id: `${e.source}>${e.target}` }));
    const lit = litPath(g.nodes, edges, 'role/maful_bih', path);
    // The clause it is also used in (on the right) stays dim: the path runs left.
    expect(lit?.nodes).toEqual(
      new Set(['role/maful_bih', 'cat/jumla', 'ref:fills:cx/jumla_ismiyya_wasf']),
    );
    expect(lit?.edges).toEqual(
      new Set(['role/maful_bih>cat/jumla', 'cat/jumla>ref:fills:cx/jumla_ismiyya_wasf']),
    );
    expect(litPath(g.nodes, edges, 'role/maful_bih', [])).toBeNull();
    // The asked term wears the dashed ring where the path is.
    expect(askedNodes(g.nodes, 'role/maful_bih', 'cx/jumla_ismiyya_wasf')).toEqual(
      new Set(['ref:fills:cx/jumla_ismiyya_wasf']),
    );
  });

  it('from a filler, the path lies on the right', () => {
    const path = canFill('cat/jumla', 'role/maful_bih').paths[0] as string[];
    const g = focusGraph('cat/jumla', revealed('cat/jumla', path, closedFocus()));
    const edges = g.edges.map((e) => ({ ...e, id: `${e.source}>${e.target}` }));
    const lit = litPath(g.nodes, edges, 'cat/jumla', path);
    expect(lit?.nodes).toEqual(new Set(['cat/jumla', 'role/maful_bih']));
    expect(lit?.edges).toEqual(new Set(['role/maful_bih>cat/jumla']));
  });
});
