import type { Analysis, Id } from '@tarkeeb/core';
import { temporal } from 'zundo';
import { create, useStore } from 'zustand';
import type { Tool } from './Toolbar.tsx';

/** The document: one sentence's analysis. Every edit is a pure core op, so undo is free. */
interface DocState {
  analysis: Analysis | null;
  /** Server id of the sentence, or null for read-only previews (no autosave, no vocab). */
  sentenceId: string | null;
  apply: (op: (a: Analysis) => Analysis) => void;
}

export const useDoc = create<DocState>()(
  temporal(
    (set) => ({
      analysis: null,
      sentenceId: null,
      apply: (op) => set((s) => (s.analysis ? { analysis: op(s.analysis) } : s)),
    }),
    {
      partialize: (s) => ({ analysis: s.analysis }),
      equality: (a, b) => a.analysis === b.analysis,
      limit: 200,
    },
  ),
);

/** Load a sentence without recording history. */
export function loadDoc(sentenceId: string | null, analysis: Analysis) {
  const t = useDoc.temporal.getState();
  t.pause();
  useDoc.setState({ sentenceId, analysis });
  t.resume();
  t.clear();
}

export const undo = () => useDoc.temporal.getState().undo();
export const redo = () => useDoc.temporal.getState().redo();
export function useHistory() {
  const canUndo = useStore(useDoc.temporal, (s) => s.pastStates.length > 0);
  const canRedo = useStore(useDoc.temporal, (s) => s.futureStates.length > 0);
  return { canUndo, canRedo };
}

/** Popovers outside the label flow (label and split popovers live in label/runtime.ts). */
export type PopoverKind = 'hidden';

/** The phrase popover: pick the phrase's kind, then (for kinds that take one) its role. */
export interface PhrasePopoverState {
  id: Id;
  step: 'kind' | 'role';
  /** 'back' when returning to the kind step (the step animation's direction). */
  dir: 'none' | 'fwd' | 'back';
  query: string;
}

/** Autosave state, shown quietly in the card header. */
export type SaveState =
  | { state: 'idle' }
  | { state: 'saving' }
  | { state: 'saved' }
  | { state: 'error'; error: string };

/** Editor UI state (not part of undo history). */
interface UiState {
  tool: Tool;
  /** Selected part (segment id). */
  selected: Id | null;
  /** First click of a Connect or Phrase (segment or phrase id). */
  pending: Id | null;
  popover: { kind: PopoverKind; id: Id } | null;
  phrase: PhrasePopoverState | null;
  notesOpen: boolean;
  save: SaveState;
  setTool: (t: Tool) => void;
  select: (id: Id | null) => void;
  setPending: (id: Id | null) => void;
  openPopover: (kind: PopoverKind, id: Id) => void;
  closePopover: () => void;
  openPhrase: (id: Id, step?: PhrasePopoverState['step']) => void;
  setPhrase: (patch: Partial<PhrasePopoverState>) => void;
  closePhrase: () => void;
  toggleNotes: (open?: boolean) => void;
  setSave: (s: SaveState) => void;
  reset: () => void;
}

const initialUi = {
  tool: 'select' as Tool,
  selected: null,
  pending: null,
  popover: null,
  phrase: null as PhrasePopoverState | null,
  notesOpen: false,
  save: { state: 'idle' } as SaveState,
};

export const useUi = create<UiState>()((set) => ({
  ...initialUi,
  setTool: (tool) => set({ tool, pending: null, popover: null, phrase: null }),
  select: (selected) => set((s) => ({ selected, notesOpen: selected ? s.notesOpen : false })),
  setPending: (pending) => set({ pending }),
  openPopover: (kind, id) => set({ popover: { kind, id } }),
  closePopover: () => set({ popover: null }),
  openPhrase: (id, step = 'kind') => set({ phrase: { id, step, dir: 'none', query: '' } }),
  setPhrase: (patch) => set((s) => (s.phrase ? { phrase: { ...s.phrase, ...patch } } : {})),
  closePhrase: () => set({ phrase: null }),
  toggleNotes: (open) => set((s) => ({ notesOpen: open ?? !s.notesOpen })),
  setSave: (save) => set({ save }),
  reset: () => set(initialUi),
}));
