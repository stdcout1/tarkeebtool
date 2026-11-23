import {
  type Analysis,
  findSegment,
  newAnalysis,
  setRole,
  setType,
  splitWord,
} from '@tarkeeb/core';
import { describe, expect, it } from 'vitest';
import { type FlowEvent, initialFlow, type LabelFlowState, reduce } from './labelFlow.ts';

// The sample sentence split into its six parts, nothing labelled (the e2e fixture, §7).
let n = 0;
const blank = (): Analysis => {
  n = 0;
  const a = newAnalysis('ذَهَبْتُ مِنَ البَيْتِ إِلَى المَسْجِدِ', () => `id${n++}`);
  return splitWord(a, a.words[0]?.id as string, ['ذَهَبْ', 'تُ']);
};
const A = blank();
const ids = A.words.flatMap((w) => w.segments.map((s) => s.id));
const [dhahab, tu, min] = ids as [string, string, string, string, string, string];

const run = (a: Analysis, events: FlowEvent[], from: LabelFlowState = initialFlow) => {
  let state = from;
  const effects = [];
  for (const ev of events) {
    const r = reduce(state, ev, a);
    state = r.state;
    effects.push(...r.effects);
  }
  return { state, effects };
};
const kinds = (effects: { kind: string }[]) => effects.map((e) => e.kind);
const commitAll = (a: Analysis, effects: { kind: string; op?: (x: Analysis) => Analysis }[]) =>
  effects.reduce((x, e) => (e.kind === 'commit' && e.op ? e.op(x) : x), a);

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
    const a = setType(A, dhahab, 'fil');
    expect(run(a, [{ type: 'CLICK_PART', id: dhahab }]).state.popover?.step).toBe('role');
  });

  it('3 · a labelled part is only selected', () => {
    const a = setRole(A, dhahab, 'fil_madi');
    const { state } = run(a, [{ type: 'CLICK_PART', id: dhahab }]);
    expect(state.selectedId).toBe(dhahab);
    expect(state.popover).toBeNull();
  });

  it('4 · the role chip reopens the role step (needs a type)', () => {
    const a = setRole(A, dhahab, 'fil_madi');
    expect(run(a, [{ type: 'CLICK_ROLE_CHIP', id: dhahab }]).state.popover?.step).toBe('role');
    expect(run(A, [{ type: 'CLICK_ROLE_CHIP', id: dhahab }]).state.popover).toBeNull();
  });

  it('5 · picking a type commits it and moves forward to the role step', () => {
    const { state, effects } = run(A, [
      { type: 'CLICK_PART', id: dhahab },
      { type: 'PICK_TYPE', wordType: 'fil' },
    ]);
    expect(state.popover).toMatchObject({ step: 'role', dir: 'fwd' });
    expect(findSegment(commitAll(A, effects), dhahab)?.type).toBe('fil');
  });

  it('6 · Back returns to the type step without changing data', () => {
    const { state, effects } = run(setType(A, dhahab, 'fil'), [
      { type: 'CLICK_PART', id: dhahab },
      { type: 'BACK' },
    ]);
    expect(state.popover).toMatchObject({ step: 'type', dir: 'back' });
    expect(kinds(effects)).not.toContain('commit');
  });

  it('7 · picking a role commits it, closes and starts the advance', () => {
    const a = setType(A, dhahab, 'fil');
    const { state, effects } = run(a, [
      { type: 'CLICK_PART', id: dhahab },
      { type: 'PICK_ROLE', roleId: 'fil_madi' },
    ]);
    expect(state.popover?.phase).toBe('exit');
    expect(state.advancing).toBe(dhahab);
    expect(kinds(effects)).toEqual(['commit', 'announce', 'startAdvance']);
    expect(effects[1]).toMatchObject({ text: 'ذَهَبْ: فعل ماضٍ. Next: تُ, choose its type.' });
    // A role that doesn't fit the type is refused.
    expect(
      run(a, [
        { type: 'CLICK_PART', id: dhahab },
        { type: 'PICK_ROLE', roleId: 'fail' },
      ]).effects,
    ).toEqual([]);
  });

  it('8 · when the timer fires the next unlabelled part opens', () => {
    const a = setType(A, dhahab, 'fil');
    const picked = run(a, [
      { type: 'CLICK_PART', id: dhahab },
      { type: 'PICK_ROLE', roleId: 'fil_madi' },
    ]);
    const after = commitAll(a, picked.effects);
    const { state } = run(after, [{ type: 'ADVANCE' }], picked.state);
    expect(state.selectedId).toBe(tu);
    expect(state.popover).toMatchObject({ partId: tu, step: 'type', phase: 'enter' });
    expect(state.advancing).toBeNull();
  });

  it('9 · with nothing left it closes, keeps the part and announces', () => {
    let a = A;
    for (const id of ids.slice(1)) a = setRole(a, id, 'harf_jarr');
    a = setType(a, dhahab, 'fil');
    const picked = run(a, [
      { type: 'CLICK_PART', id: dhahab },
      { type: 'PICK_ROLE', roleId: 'fil_madi' },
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
      text: 'All parts labelled. Next: connect them (C).',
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
    const a = setRole(A, min, 'harf_jarr');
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
    expect(state.split).toMatchObject({ wordId: A.words[1]?.id, phase: 'enter' });
  });

  it('14 · closing the split after a cut opens the type step on the first new part', () => {
    const a = newAnalysis('ذَهَبْتُ');
    const wordId = a.words[0]?.id as string;
    const opened = run(a, [{ type: 'OPEN_SPLIT', wordId }, { type: 'SPLIT_MADE' }]);
    const cut = splitWord(a, wordId, ['ذَهَبْ', 'تُ']);
    const { state } = run(cut, [{ type: 'SPLIT_CLOSE' }], opened.state);
    const first = cut.words[0]?.segments[0]?.id;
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
    const a = setType(A, dhahab, 'fil');
    const picked = run(a, [
      { type: 'CLICK_PART', id: dhahab },
      { type: 'PICK_ROLE', roleId: 'fil_madi' },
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
      { type: 'TOOL', tool: 'connect' },
    ]);
    expect(state.popover?.phase).toBe('exit');
  });

  it('18 · undo closes the popover at once and keeps a selection that still exists', () => {
    const { state } = run(A, [{ type: 'CLICK_PART', id: dhahab }, { type: 'UNDO' }]);
    expect(state.popover).toBeNull();
    expect(state.selectedId).toBe(dhahab);
    const gone = run(newAnalysis('ذَهَبْتُ'), [{ type: 'UNDO' }], state).state;
    expect(gone.selectedId).toBeNull();
  });
});
