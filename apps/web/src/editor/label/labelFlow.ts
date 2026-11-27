import {
  type Id,
  nextUnlabelled,
  type Op,
  partOf,
  partsInOrder,
  roleOf,
  setRoleOp,
  setTypeOp,
  type View,
  type WordType,
} from '@tarkeeb/core';

/**
 * The labelling flow (docs/HANDOFF-labelling-flow.md §3b): click an unlabelled part → type →
 * role → the next unlabelled part opens by itself. A pure reducer over the current view; effects
 * (spec ops to commit, timers, focus) are carried out by `runtime.ts`. Rule numbers below refer
 * to the table in §3b. A part is a leaf or implicit node; its "type" is the root of its word
 * class (اسم / فعل / حرف) and its role is the role on the edge that holds it.
 */

export type Step = 'type' | 'role';
export type Phase = 'enter' | 'exit';
export type StepDir = 'none' | 'fwd' | 'back';

export interface LabelPopoverState {
  partId: Id;
  step: Step;
  dir: StepDir;
  phase: Phase;
  /** Role step search. */
  query: string;
}

export interface LabelFlowState {
  selectedId: Id | null;
  popover: LabelPopoverState | null;
  split: { wordIndex: number; phase: Phase; made: boolean } | null;
  /** The part just labelled while the auto-advance timer runs; null when not advancing. */
  advancing: Id | null;
}

export const initialFlow: LabelFlowState = {
  selectedId: null,
  popover: null,
  split: null,
  advancing: null,
};

export type FlowEvent =
  | { type: 'CLICK_PART'; id: Id }
  | { type: 'CLICK_ROLE_CHIP'; id: Id }
  /** Toolbar Role ▾: the same popover, on the role step (type step if the part has no type). */
  | { type: 'OPEN_ROLE'; id: Id }
  | { type: 'PICK_TYPE'; wordType: WordType }
  /** The toolbar's type switch, or keys 1 2 3 on the cursor (`open`: the role step opens even
   * when the type is unchanged). */
  | { type: 'TOOLBAR_TYPE'; wordType: WordType; open?: boolean }
  /** Esc during the auto-advance: only the advance stops (the selection stays). */
  | { type: 'CANCEL_ADVANCE' }
  | { type: 'BACK' }
  | { type: 'PICK_ROLE'; roleId: string }
  | { type: 'SET_QUERY'; query: string }
  | { type: 'ADVANCE' }
  | { type: 'CLOSE' }
  | { type: 'SPLIT' }
  | { type: 'OPEN_SPLIT'; wordIndex: number }
  | { type: 'SPLIT_MADE' }
  | { type: 'SPLIT_CLOSE' }
  | { type: 'TOOL'; tool: string }
  | { type: 'UNDO' }
  | { type: 'DESELECT' };

export type Effect =
  | { kind: 'commit'; op: (v: View) => Op | null }
  | { kind: 'startAdvance' }
  | { kind: 'cancelAdvance' }
  | { kind: 'focusTile'; id: Id }
  | { kind: 'announce'; text: string };

export interface Result {
  state: LabelFlowState;
  effects: Effect[];
}

const graphemes = new Intl.Segmenter('ar', { granularity: 'grapheme' });
const letterCount = (t: string) => [...graphemes.segment(t)].length;

/** Rules 1 and 2: which step a part's popover opens on. */
const stepFor = (v: View, id: Id): Step => (partOf(v, id)?.type ? 'role' : 'type');

const open = (v: View, id: Id): LabelPopoverState => ({
  partId: id,
  step: stepFor(v, id),
  dir: 'none',
  phase: 'enter',
  query: '',
});

const isOpen = (s: LabelFlowState) => s.popover !== null && s.popover.phase === 'enter';
const exiting = (p: LabelPopoverState | null) => (p ? { ...p, phase: 'exit' as const } : null);

/** Events that cancel a pending auto-advance (rule 16). */
const CANCELS = new Set<FlowEvent['type']>([
  'CANCEL_ADVANCE',
  'CLICK_PART',
  'CLICK_ROLE_CHIP',
  'OPEN_ROLE',
  'CLOSE',
  'TOOL',
  'UNDO',
  'DESELECT',
  'OPEN_SPLIT',
]);

/** The written word's text, for split (leaves only). */
function wordText(v: View, wordIndex: number): string {
  const segs = Object.values(v.doc.segments)
    .filter((s) => s.wordIndex === wordIndex)
    .sort((a, b) => a.span.start - b.span.start);
  const a = segs[0]?.span.start ?? 0;
  const b = segs.at(-1)?.span.end ?? 0;
  return v.doc.source.text.slice(a, b);
}

/** What the live region and the hint line say once every part has a type and a role. */
export const ALL_LABELLED = 'All parts labelled — v to select a group, then g.';
/** Said when the groups' advance leaves the cursor on the sentence's label (A · Vim). */
export const SENTENCE_NEXT =
  'Grouping done? Enter labels the sentence. More to group? Go to a word, then v.';

export function reduce(state: LabelFlowState, ev: FlowEvent, v: View): Result {
  const effects: Effect[] = [];
  let s = state;

  // Rule 16: anything the learner does while the advance is pending cancels it first.
  if (s.advancing && CANCELS.has(ev.type)) {
    effects.push({ kind: 'cancelAdvance' });
    s = { ...s, advancing: null, popover: exiting(s.popover) };
  }

  const done = (next: LabelFlowState): Result => ({ state: next, effects });

  switch (ev.type) {
    case 'CLICK_PART': {
      const p = partOf(v, ev.id);
      if (!p) return done(s);
      if (p.type && p.role) {
        // Rules 3 and 12: a labelled part is only selected.
        return done({ ...s, selectedId: p.id, popover: exiting(s.popover) });
      }
      if (isOpen(s) && s.popover?.partId === p.id) return done(s);
      // Rules 1, 2 and 11 (an open popover glides: same element, new part, no step animation).
      return done({ ...s, selectedId: p.id, popover: open(v, p.id), split: null });
    }

    case 'CLICK_ROLE_CHIP':
    case 'OPEN_ROLE': {
      const p = partOf(v, ev.id);
      if (!p) return done(s);
      if (!p.type) {
        // Rule 4 needs a type; Role ▾ on an untyped part starts at the type step.
        if (ev.type === 'CLICK_ROLE_CHIP') return done(s);
        return done({ ...s, selectedId: p.id, popover: { ...open(v, p.id), step: 'type' } });
      }
      return done({ ...s, selectedId: p.id, popover: { ...open(v, p.id), step: 'role' } });
    }

    case 'PICK_TYPE': {
      // Rule 5.
      const pop = s.popover;
      if (pop?.step !== 'type') return done(s);
      const id = pop.partId;
      effects.push({ kind: 'commit', op: (x) => setTypeOp(x, id, ev.wordType) });
      return done({ ...s, popover: { ...pop, step: 'role', dir: 'fwd', query: '' } });
    }

    case 'TOOLBAR_TYPE': {
      const id = s.selectedId;
      const p = id ? partOf(v, id) : undefined;
      if (!id || !p) return done(s);
      effects.push({ kind: 'commit', op: (x) => setTypeOp(x, id, ev.wordType) });
      const keepsRole = p.type === ev.wordType && p.role;
      if (keepsRole && !ev.open) return done(s);
      // The part needs a role for its new type: continue on the role step.
      const pop = s.popover?.partId === id && isOpen(s) ? s.popover : null;
      return done({
        ...s,
        popover: pop
          ? { ...pop, step: 'role', dir: pop.step === 'type' ? 'fwd' : 'none', query: '' }
          : { ...open(v, id), step: 'role' },
      });
    }

    case 'BACK': {
      // Rule 6: no data change.
      const pop = s.popover;
      if (pop?.step !== 'role') return done(s);
      return done({ ...s, popover: { ...pop, step: 'type', dir: 'back', query: '' } });
    }

    case 'SET_QUERY':
      return done(s.popover ? { ...s, popover: { ...s.popover, query: ev.query } } : s);

    case 'PICK_ROLE': {
      // Rule 7. Any role may be chosen: fit is advice, never a block (spec §14).
      const pop = s.popover;
      const p = pop ? partOf(v, pop.partId) : undefined;
      const role = roleOf(ev.roleId);
      if (!pop || !p || !role) return done(s);
      const id = p.id;
      effects.push({ kind: 'commit', op: (x) => setRoleOp(x, id, ev.roleId) });
      const next = nextUnlabelled(v, id);
      const nextPart = next ? partOf(v, next) : undefined;
      const then = nextPart
        ? `Next: ${nextPart.text}, choose its ${nextPart.type ? 'role' : 'type'}.`
        : 'All parts labelled.';
      effects.push({ kind: 'announce', text: `${p.text}: ${role.ar}. ${then}` });
      effects.push({ kind: 'startAdvance' });
      return done({ ...s, popover: exiting(pop), advancing: id });
    }

    case 'ADVANCE': {
      // Rules 8 and 9 (the role is already committed: `v` is the view after it).
      const from = s.advancing;
      if (!from) return done(s);
      const next = nextUnlabelled(v, from);
      if (next) {
        return done({ ...s, advancing: null, selectedId: next, popover: open(v, next) });
      }
      // Grouping never opens by itself (A · Vim): the learner picks what to group. A finished
      // sentence is announced by the editor, which moves focus to Next (EditorView).
      effects.push({ kind: 'announce', text: ALL_LABELLED });
      return done({ ...s, advancing: null, popover: null, selectedId: from });
    }

    case 'CANCEL_ADVANCE':
      // Rule 16 already stopped the timer above; nothing else changes.
      return done(s);

    case 'CLOSE': {
      // Rule 10: the selection stays; focus returns to the part.
      const pop = s.popover;
      if (!pop) return done(s);
      if (pop.phase === 'enter') effects.push({ kind: 'focusTile', id: pop.partId });
      return done({ ...s, popover: exiting(pop) });
    }

    case 'SPLIT': {
      // Rule 13.
      const pop = s.popover;
      if (pop?.step !== 'type') return done(s);
      const p = partOf(v, pop.partId);
      if (p?.node.kind !== 'leaf' || letterCount(wordText(v, p.wordIndex)) < 2) return done(s);
      return done({
        ...s,
        popover: exiting(pop),
        split: { wordIndex: p.wordIndex, phase: 'enter', made: false },
      });
    }

    case 'OPEN_SPLIT':
      if (letterCount(wordText(v, ev.wordIndex)) < 1) return done(s);
      return done({
        ...s,
        popover: exiting(s.popover),
        split: { wordIndex: ev.wordIndex, phase: 'enter', made: false },
      });

    case 'SPLIT_MADE':
      return done(s.split ? { ...s, split: { ...s.split, made: true } } : s);

    case 'SPLIT_CLOSE': {
      // Rules 14 and 15: after cuts, the type step opens on the word's first unlabelled part.
      const sp = s.split;
      if (!sp) return done(s);
      const closed = { ...s, split: null };
      const first = partsInOrder(v).find(
        (x) => x.node.kind === 'leaf' && x.wordIndex === sp.wordIndex && !(x.type && x.role),
      );
      if (sp.made && first) {
        return done({ ...closed, selectedId: first.id, popover: open(v, first.id) });
      }
      return done(closed);
    }

    case 'TOOL':
      // Rule 17.
      if (ev.tool === 'select') return done(s);
      return done({ ...s, popover: exiting(s.popover), split: null });

    case 'UNDO': {
      // Rule 18: close at once (no exit animation); keep the selection if the node still exists.
      const keep = s.selectedId && v.doc.nodes[s.selectedId] ? s.selectedId : null;
      return done({ ...s, popover: null, split: null, selectedId: keep });
    }

    case 'DESELECT':
      return done({ ...s, selectedId: null, popover: exiting(s.popover), split: null });
  }
}
