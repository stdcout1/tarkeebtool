import {
  type Analysis,
  addEdge,
  analysisStatus,
  findSegment,
  type Id,
  nextUnlabelled,
  roleById,
  setRole,
  setType,
  type WordType,
} from '@tarkeeb/core';

/**
 * The labelling flow (docs/HANDOFF-labelling-flow.md §3b): click an unlabelled part → type →
 * role → the next unlabelled part opens by itself. A pure reducer; effects are carried out by
 * `runtime.ts`. Rule numbers below refer to the table in §3b.
 */

export type Step = 'type' | 'role';
export type Phase = 'enter' | 'exit';
export type StepDir = 'none' | 'fwd' | 'back';

export interface LabelPopoverState {
  partId: Id;
  step: Step;
  dir: StepDir;
  phase: Phase;
  /** Role step search (the user chose a search field over an "All roles" toggle). */
  query: string;
}

export interface LabelFlowState {
  selectedId: Id | null;
  popover: LabelPopoverState | null;
  split: { wordId: Id; phase: Phase; made: boolean } | null;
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
  /** The toolbar's type switch, acting on the selected part. */
  | { type: 'TOOLBAR_TYPE'; wordType: WordType }
  | { type: 'BACK' }
  /** `link`: accepting the Suggested row also adds its link, in the same undo step. */
  | { type: 'PICK_ROLE'; roleId: string; link?: { head: Id; relation: string } }
  | { type: 'SET_QUERY'; query: string }
  | { type: 'ADVANCE' }
  | { type: 'CLOSE' }
  | { type: 'SPLIT' }
  | { type: 'OPEN_SPLIT'; wordId: Id }
  | { type: 'SPLIT_MADE' }
  | { type: 'SPLIT_CLOSE' }
  | { type: 'TOOL'; tool: string }
  | { type: 'UNDO' }
  | { type: 'DESELECT' };

export type Effect =
  | { kind: 'commit'; op: (a: Analysis) => Analysis }
  | { kind: 'startAdvance' }
  | { kind: 'cancelAdvance' }
  | { kind: 'focusTile'; id: Id }
  | { kind: 'focusNext' }
  | { kind: 'announce'; text: string };

export interface Result {
  state: LabelFlowState;
  effects: Effect[];
}

const graphemes = new Intl.Segmenter('ar', { granularity: 'grapheme' });
const letterCount = (t: string) => [...graphemes.segment(t)].length;

const wordOfPart = (a: Analysis, id: Id) =>
  a.words.find((w) => w.segments.some((s) => s.id === id));

/** Rules 1 and 2: which step a part's popover opens on. */
const stepFor = (a: Analysis, id: Id): Step => (findSegment(a, id)?.type ? 'role' : 'type');

const open = (a: Analysis, id: Id): LabelPopoverState => ({
  partId: id,
  step: stepFor(a, id),
  dir: 'none',
  phase: 'enter',
  query: '',
});

const isOpen = (s: LabelFlowState) => s.popover !== null && s.popover.phase === 'enter';
const exiting = (p: LabelPopoverState | null) => (p ? { ...p, phase: 'exit' as const } : null);

/** Events that cancel a pending auto-advance (rule 16). */
const CANCELS = new Set<FlowEvent['type']>([
  'CLICK_PART',
  'CLICK_ROLE_CHIP',
  'OPEN_ROLE',
  'CLOSE',
  'TOOL',
  'UNDO',
  'DESELECT',
  'OPEN_SPLIT',
]);

export function reduce(state: LabelFlowState, ev: FlowEvent, a: Analysis): Result {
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
      const p = findSegment(a, ev.id);
      if (!p) return done(s);
      if (p.role) {
        // Rules 3 and 12: a labelled part is only selected.
        return done({ ...s, selectedId: p.id, popover: exiting(s.popover) });
      }
      if (isOpen(s) && s.popover?.partId === p.id) return done(s);
      // Rules 1, 2 and 11 (an open popover glides: same element, new part, no step animation).
      return done({ ...s, selectedId: p.id, popover: open(a, p.id), split: null });
    }

    case 'CLICK_ROLE_CHIP':
    case 'OPEN_ROLE': {
      const p = findSegment(a, ev.id);
      if (!p) return done(s);
      if (!p.type) {
        // Rule 4 needs a type; Role ▾ on an untyped part starts at the type step.
        if (ev.type === 'CLICK_ROLE_CHIP') return done(s);
        return done({ ...s, selectedId: p.id, popover: { ...open(a, p.id), step: 'type' } });
      }
      return done({ ...s, selectedId: p.id, popover: { ...open(a, p.id), step: 'role' } });
    }

    case 'PICK_TYPE': {
      // Rule 5.
      const pop = s.popover;
      if (!pop || pop.step !== 'type') return done(s);
      const id = pop.partId;
      effects.push({ kind: 'commit', op: (x) => setType(x, id, ev.wordType) });
      return done({ ...s, popover: { ...pop, step: 'role', dir: 'fwd', query: '' } });
    }

    case 'TOOLBAR_TYPE': {
      const id = s.selectedId;
      const p = id ? findSegment(a, id) : undefined;
      if (!id || !p) return done(s);
      effects.push({ kind: 'commit', op: (x) => setType(x, id, ev.wordType) });
      const keepsRole = p.type === ev.wordType && p.role;
      if (keepsRole) return done(s);
      // The part needs a role for its new type: continue on the role step.
      const pop = s.popover?.partId === id && isOpen(s) ? s.popover : null;
      return done({
        ...s,
        popover: pop
          ? { ...pop, step: 'role', dir: pop.step === 'type' ? 'fwd' : 'none', query: '' }
          : { ...open(a, id), step: 'role' },
      });
    }

    case 'BACK': {
      // Rule 6: no data change.
      const pop = s.popover;
      if (!pop || pop.step !== 'role') return done(s);
      return done({ ...s, popover: { ...pop, step: 'type', dir: 'back', query: '' } });
    }

    case 'SET_QUERY':
      return done(s.popover ? { ...s, popover: { ...s.popover, query: ev.query } } : s);

    case 'PICK_ROLE': {
      // Rule 7.
      const pop = s.popover;
      const p = pop ? findSegment(a, pop.partId) : undefined;
      const role = roleById(ev.roleId);
      if (!pop || !p || !role || !p.type || !role.types.includes(p.type)) return done(s);
      const id = p.id;
      const link = ev.link;
      const op = (x: Analysis) => {
        const withRole = setRole(x, id, ev.roleId);
        return link ? addEdge(withRole, id, link.head, link.relation) : withRole;
      };
      effects.push({ kind: 'commit', op });
      const after = op(a);
      const next = nextUnlabelled(after, id);
      const nextPart = next ? findSegment(after, next) : undefined;
      const then = nextPart
        ? `Next: ${nextPart.text}, choose its ${nextPart.type ? 'role' : 'type'}.`
        : 'All parts labelled.';
      effects.push({ kind: 'announce', text: `${p.text}: ${role.ar}. ${then}` });
      effects.push({ kind: 'startAdvance' });
      return done({ ...s, popover: exiting(pop), advancing: id });
    }

    case 'ADVANCE': {
      // Rules 8 and 9 (the role is already committed: `a` is the analysis after it).
      const from = s.advancing;
      if (!from) return done(s);
      const next = nextUnlabelled(a, from);
      if (next) {
        return done({ ...s, advancing: null, selectedId: next, popover: open(a, next) });
      }
      if (analysisStatus(a) === 'complete') {
        effects.push({ kind: 'announce', text: 'Sentence complete.' });
        effects.push({ kind: 'focusNext' });
      } else {
        effects.push({ kind: 'announce', text: 'All parts labelled. Next: connect them (C).' });
      }
      return done({ ...s, advancing: null, popover: null, selectedId: from });
    }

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
      if (!pop || pop.step !== 'type') return done(s);
      const word = wordOfPart(a, pop.partId);
      if (!word || word.kind !== 'token' || letterCount(word.text) < 2) return done(s);
      return done({
        ...s,
        popover: exiting(pop),
        split: { wordId: word.id, phase: 'enter', made: false },
      });
    }

    case 'OPEN_SPLIT': {
      const word = a.words.find((w) => w.id === ev.wordId);
      if (!word || word.kind !== 'token') return done(s);
      return done({
        ...s,
        popover: exiting(s.popover),
        split: { wordId: word.id, phase: 'enter', made: false },
      });
    }

    case 'SPLIT_MADE':
      return done(s.split ? { ...s, split: { ...s.split, made: true } } : s);

    case 'SPLIT_CLOSE': {
      // Rules 14 and 15: after cuts, the type step opens on the word's first unlabelled part.
      const sp = s.split;
      if (!sp) return done(s);
      const closed = { ...s, split: null };
      const word = a.words.find((w) => w.id === sp.wordId);
      const first = word?.segments.find((x) => !x.role);
      if (sp.made && first) {
        return done({ ...closed, selectedId: first.id, popover: open(a, first.id) });
      }
      return done(closed);
    }

    case 'TOOL':
      // Rule 17.
      if (ev.tool === 'select') return done(s);
      return done({ ...s, popover: exiting(s.popover), split: null });

    case 'UNDO': {
      // Rule 18: close at once (no exit animation); keep the selection if the part still exists.
      const keep = s.selectedId && findSegment(a, s.selectedId) ? s.selectedId : null;
      return done({ ...s, popover: null, split: null, selectedId: keep });
    }

    case 'DESELECT':
      return done({ ...s, selectedId: null, popover: exiting(s.popover), split: null });
  }
}
