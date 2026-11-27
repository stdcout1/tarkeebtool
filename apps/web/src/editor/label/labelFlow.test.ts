import {
  type AnalysisDoc,
  applyOp,
  makeView,
  newDoc,
  type Op,
  partsInOrder,
  setRoleOp,
  setTypeOp,
  splitWordOps,
  type View,
  type WordType,
} from '@tarkeeb/core';
import { describe, expect, it } from 'vitest';
import {
  ALL_LABELLED,
  type Effect,
  type FlowEvent,
  initialFlow,
  type LabelFlowState,
  reduce,
} from './labelFlow.ts';

// The sample sentence split into its six parts, nothing labelled (the e2e fixture, §7).
const idGen = () => {
  let n = 0;
  return () => `id${n++}`;
};
const apply = (d: AnalysisDoc, op: Op | null) => (op ? applyOp(d, op).doc : d);
const v = (d: AnalysisDoc): View => makeView(d);
const blank = (): AnalysisDoc => {
  const newId = idGen();
  const d = newDoc('ذَهَبْتُ مِنَ البَيْتِ إِلَى المَسْجِدِ', newId);
  return apply(d, splitWordOps(v(d), 0, ['ذَهَبْ', 'تُ'], newId));
};
const A = blank();
const ids = partsInOrder(v(A)).map((p) => p.id);
const [dhahab, tu, min] = ids as [string, string, string, string, string, string];
const setType = (d: AnalysisDoc, id: string, t: WordType) => apply(d, setTypeOp(v(d), id, t));
const setRole = (d: AnalysisDoc, id: string, r: string, t: WordType = 'ism') =>
  apply(setType(d, id, t), setRoleOp(v(setType(d, id, t)), id, r));
const partType = (d: AnalysisDoc, id: string) => partsInOrder(v(d)).find((p) => p.id === id)?.type;

const run = (a: AnalysisDoc, events: FlowEvent[], from: LabelFlowState = initialFlow) => {
  let state = from;
  const effects: Effect[] = [];
  for (const ev of events) {
    const r = reduce(state, ev, v(a));
    state = r.state;
    effects.push(...r.effects);
  }
  return { state, effects };
};
const kinds = (effects: { kind: string }[]) => effects.map((e) => e.kind);
const commitAll = (a: AnalysisDoc, effects: Effect[]) =>
  effects.reduce((x, e) => (e.kind === 'commit' ? apply(x, e.op(v(x))) : x), a);

describe('label flow (§3b)', () => {
  it('1 · an untyped part opens on the type step', () => {
    const { state } = run(A, [{ type: 'CLICK_PART', id: dhahab }]);
    expect(state.selectedId).toBe(dhahab);
    expect(state.popover).toMatchObject({
      partId: dhahab,
      step: 'type',
      dir: 'none',
      phase: 'enter',
    });
  });

  it('2 · a typed part without a role opens on the role step', () => {
    const a = setType(A, dhahab, 'fiil');
    expect(run(a, [{ type: 'CLICK_PART', id: dhahab }]).state.popover?.step).toBe('role');
  });

  it('3 · a labelled part is only selected', () => {
    const a = setRole(A, dhahab, 'role/fiil', 'fiil');
    const { state } = run(a, [{ type: 'CLICK_PART', id: dhahab }]);
    expect(state.selectedId).toBe(dhahab);
    expect(state.popover).toBeNull();
  });

  it('4 · the role chip reopens the role step (needs a type)', () => {
    const a = setRole(A, dhahab, 'role/fiil', 'fiil');
    expect(run(a, [{ type: 'CLICK_ROLE_CHIP', id: dhahab }]).state.popover?.step).toBe('role');
    expect(run(A, [{ type: 'CLICK_ROLE_CHIP', id: dhahab }]).state.popover).toBeNull();
  });

  it('5 · picking a type commits it and moves forward to the role step', () => {
    const { state, effects } = run(A, [
      { type: 'CLICK_PART', id: dhahab },
      { type: 'PICK_TYPE', wordType: 'fiil' },
    ]);
    expect(state.popover).toMatchObject({ step: 'role', dir: 'fwd' });
    expect(partType(commitAll(A, effects), dhahab)).toBe('fiil');
  });

  it('6 · Back returns to the type step without changing data', () => {
    const { state, effects } = run(setType(A, dhahab, 'fiil'), [
      { type: 'CLICK_PART', id: dhahab },
      { type: 'BACK' },
    ]);
    expect(state.popover).toMatchObject({ step: 'type', dir: 'back' });
    expect(kinds(effects)).not.toContain('commit');
  });

  it('7 · picking a role commits it, closes and starts the advance', () => {
    const a = setType(A, dhahab, 'fiil');
    const { state, effects } = run(a, [
      { type: 'CLICK_PART', id: dhahab },
      { type: 'PICK_ROLE', roleId: 'role/fiil' },
    ]);
    expect(state.popover?.phase).toBe('exit');
    expect(state.advancing).toBe(dhahab);
    expect(kinds(effects)).toEqual(['commit', 'announce', 'startAdvance']);
    expect(effects[1]).toMatchObject({ text: 'ذَهَبْ: فعل. Next: تُ, choose its type.' });
    // Fit is advice, never a block (spec §14): a role the registry doesn't list for verbs is kept.
    expect(
      kinds(
        run(a, [
          { type: 'CLICK_PART', id: dhahab },
          { type: 'PICK_ROLE', roleId: 'role/fail' },
        ]).effects,
      ),
    ).toEqual(['commit', 'announce', 'startAdvance']);
  });

  it('8 · when the timer fires the next unlabelled part opens', () => {
    const a = setType(A, dhahab, 'fiil');
    const picked = run(a, [
      { type: 'CLICK_PART', id: dhahab },
      { type: 'PICK_ROLE', roleId: 'role/fiil' },
    ]);
    const after = commitAll(a, picked.effects);
    const { state } = run(after, [{ type: 'ADVANCE' }], picked.state);
    expect(state.selectedId).toBe(tu);
    expect(state.popover).toMatchObject({ partId: tu, step: 'type', phase: 'enter' });
    expect(state.advancing).toBeNull();
  });

  it('9 · with nothing left it closes, keeps the part and announces', () => {
    let a = A;
    for (const id of ids.slice(1)) a = setRole(a, id, 'role/harf_jarr', 'harf');
    a = setType(a, dhahab, 'fiil');
    const picked = run(a, [
      { type: 'CLICK_PART', id: dhahab },
      { type: 'PICK_ROLE', roleId: 'role/fiil' },
    ]);
    const { state, effects } = run(
      commitAll(a, picked.effects),
      [{ type: 'ADVANCE' }],
      picked.state,
    );
    expect(state.popover).toBeNull();
    expect(state.selectedId).toBe(dhahab);
    expect(effects).toContainEqual({
      kind: 'announce',
      text: ALL_LABELLED,
    });
  });

  it('10 · Esc closes, keeps the selection and focuses the tile', () => {
    const { state, effects } = run(A, [{ type: 'CLICK_PART', id: min }, { type: 'CLOSE' }]);
    expect(state.popover?.phase).toBe('exit');
    expect(state.selectedId).toBe(min);
    expect(effects).toContainEqual({ kind: 'focusTile', id: min });
  });

  it('11 · clicking another unlabelled part glides the open popover to it', () => {
    const { state } = run(setType(A, min, 'harf'), [
      { type: 'CLICK_PART', id: dhahab },
      { type: 'CLICK_PART', id: min },
    ]);
    expect(state.popover).toMatchObject({ partId: min, step: 'role', dir: 'none', phase: 'enter' });
  });

  it('12 · clicking a labelled part while open closes and selects it', () => {
    const a = setRole(A, min, 'role/harf_jarr', 'harf');
    const { state } = run(a, [
      { type: 'CLICK_PART', id: dhahab },
      { type: 'CLICK_PART', id: min },
    ]);
    expect(state.popover?.phase).toBe('exit');
    expect(state.selectedId).toBe(min);
  });

  it('13 · S on the type step opens the split for a word of two letters or more', () => {
    const { state } = run(A, [{ type: 'CLICK_PART', id: min }, { type: 'SPLIT' }]);
    expect(state.popover?.phase).toBe('exit');
    expect(state.split).toMatchObject({ wordIndex: 1, phase: 'enter' });
  });

  it('14 · closing the split after a cut opens the type step on the first new part', () => {
    const newId = idGen();
    const a = newDoc('ذَهَبْتُ', newId);
    const opened = run(a, [{ type: 'OPEN_SPLIT', wordIndex: 0 }, { type: 'SPLIT_MADE' }]);
    const cut = apply(a, splitWordOps(v(a), 0, ['ذَهَبْ', 'تُ'], newId));
    const { state } = run(cut, [{ type: 'SPLIT_CLOSE' }], opened.state);
    const first = partsInOrder(v(cut))[0]?.id;
    expect(state.split).toBeNull();
    expect(state.popover).toMatchObject({ partId: first, step: 'type' });
  });

  it('15 · Esc in the split without a cut just closes it', () => {
    const { state } = run(A, [
      { type: 'CLICK_PART', id: min },
      { type: 'SPLIT' },
      { type: 'SPLIT_CLOSE' },
    ]);
    expect(state.split).toBeNull();
    expect(state.selectedId).toBe(min);
  });

  it('16 · a click while advancing cancels the timer and goes where clicked', () => {
    const a = setType(A, dhahab, 'fiil');
    const picked = run(a, [
      { type: 'CLICK_PART', id: dhahab },
      { type: 'PICK_ROLE', roleId: 'role/fiil' },
    ]);
    const after = commitAll(a, picked.effects);
    const { state, effects } = run(after, [{ type: 'CLICK_PART', id: min }], picked.state);
    expect(effects[0]).toEqual({ kind: 'cancelAdvance' });
    expect(state.advancing).toBeNull();
    expect(state.popover).toMatchObject({ partId: min, phase: 'enter' });
    // The timer firing late does nothing.
    expect(run(after, [{ type: 'ADVANCE' }], state).state).toEqual(state);
  });

  it('17 · another toolbar tool closes the popover', () => {
    const { state } = run(A, [
      { type: 'CLICK_PART', id: dhahab },
      { type: 'TOOL', tool: 'group' },
    ]);
    expect(state.popover?.phase).toBe('exit');
  });

  it('16b · Esc while advancing only cancels the advance: the part stays selected', () => {
    const a = setType(A, dhahab, 'fiil');
    const picked = run(a, [
      { type: 'CLICK_PART', id: dhahab },
      { type: 'PICK_ROLE', roleId: 'role/fiil' },
    ]);
    const after = commitAll(a, picked.effects);
    const { state, effects } = run(after, [{ type: 'CANCEL_ADVANCE' }], picked.state);
    expect(kinds(effects)).toEqual(['cancelAdvance']);
    expect(state.advancing).toBeNull();
    expect(state.selectedId).toBe(dhahab);
    expect(run(after, [{ type: 'ADVANCE' }], state).state.popover?.phase).not.toBe('enter');
  });

  it('keys 1 2 3 on the cursor set the type and open the role step, even with a role', () => {
    const a = setRole(A, min, 'role/harf_jarr', 'harf');
    const sel = { ...initialFlow, selectedId: min };
    const same = run(a, [{ type: 'TOOLBAR_TYPE', wordType: 'harf', open: true }], sel);
    expect(same.state.popover).toMatchObject({ partId: min, step: 'role', phase: 'enter' });
    expect(kinds(same.effects)).toEqual(['commit']);
    // The toolbar's switch with the same type and a role leaves it alone.
    expect(run(a, [{ type: 'TOOLBAR_TYPE', wordType: 'harf' }], sel).state.popover).toBeNull();
    const changed = run(A, [{ type: 'TOOLBAR_TYPE', wordType: 'ism', open: true }], {
      ...initialFlow,
      selectedId: tu,
    });
    expect(changed.state.popover).toMatchObject({ partId: tu, step: 'role' });
    expect(partType(commitAll(A, changed.effects), tu)).toBe('ism');
  });

  it('18 · undo closes the popover at once and keeps a selection that still exists', () => {
    const { state } = run(A, [{ type: 'CLICK_PART', id: dhahab }, { type: 'UNDO' }]);
    expect(state.popover).toBeNull();
    expect(state.selectedId).toBe(dhahab);
    const gone = run(newDoc('ذَهَبْتُ'), [{ type: 'UNDO' }], state).state;
    expect(gone.selectedId).toBeNull();
  });
});
