import {
  type Analysis,
  addEdge,
  addPhrase,
  analysisStatus,
  clearPart,
  dismissSuggestion,
  findSegment,
  G,
  type Id,
  insertHidden,
  type Layout,
  phraseBetween,
  phraseTags,
  removeEdge,
  removePhrase,
  type Suggestion,
  setRole,
  splitWord,
  suggestions,
  type WordType,
} from '@tarkeeb/core';
import { type ReactNode, useCallback, useEffect, useMemo, useRef } from 'react';
import shell from '../app/Shell.module.css';
import { useSettings } from '../app/settings.ts';
import { Diagram } from '../render/Diagram.tsx';
import { Collapse } from '../ui/Collapse.tsx';
import { Kbd } from '../ui/Kbd.tsx';
import { DUR, usePresence, useReducedMotion } from '../ui/motion.ts';
import { CornerControls } from './CornerControls.tsx';
import { HiddenPopover } from './HiddenPopover.tsx';
import { LabelPopover } from './label/LabelPopover.tsx';
import { PhrasePopover } from './label/PhrasePopover.tsx';
import { dispatch, useFlow } from './label/runtime.ts';
import { NotesCard } from './NotesCard.tsx';
import cardStyles from './SentenceCard.module.css';
import { SentenceCard } from './SentenceCard.tsx';
import { SplitPopover } from './SplitPopover.tsx';
import { redo, undo, useDoc, useHistory, useUi } from './store.ts';
import { TOOLS, Toolbar } from './Toolbar.tsx';

export interface EditorViewProps {
  bookTitle: string;
  position: number;
  total: number;
  prevHref: string | null;
  nextHref: string | null;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement &&
  (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

/** The editor for one sentence: toolbar, sentence card, popovers and notes. */
export function EditorView(p: EditorViewProps) {
  const analysis = useDoc((s) => s.analysis) as Analysis;
  const apply = useDoc((s) => s.apply);
  const sentenceId = useDoc((s) => s.sentenceId);
  const { canUndo, canRedo } = useHistory();
  const ui = useUi();
  const flowPopover = useFlow((s) => s.popover);
  const split = useFlow((s) => s.split);
  const announcement = useFlow((s) => s.announcement);

  const suggestOn = useSettings((st) => st.suggestions);
  // With suggestions off there are none: no dashed links, no Suggested row, Enter does nothing.
  const sugg = useMemo(() => (suggestOn ? suggestions(analysis) : []), [analysis, suggestOn]);
  const selected = ui.selected ? findSegment(analysis, ui.selected) : undefined;
  const selectedSuggestion = sugg.find((s) => s.edge.dep === ui.selected);
  const wordOf = useCallback(
    (segId: Id) => analysis.words.find((w) => w.segments.some((s) => s.id === segId)),
    [analysis],
  );

  // A selection can vanish (erase, undo, re-split): drop it.
  useEffect(() => {
    if (ui.selected && !selected) ui.select(null);
  }, [ui, selected]);

  const accept = useCallback(
    (s: Suggestion) => {
      apply((a) => {
        const withRole = findSegment(a, s.edge.dep)?.role ? a : setRole(a, s.edge.dep, s.role);
        return addEdge(withRole, s.edge.dep, s.edge.head, s.edge.relation);
      });
      ui.closePopover();
      dispatch({ type: 'CLOSE' });
    },
    [apply, ui],
  );

  /** Two-click tools: Connect (dependent → head) and Phrase (first → last part). */
  const twoClick = (id: Id) => {
    if (!ui.pending) {
      ui.setPending(id);
      return;
    }
    if (ui.pending !== id) {
      const first = ui.pending;
      if (ui.tool === 'connect') apply((a) => addEdge(a, first, id));
      else {
        apply((a) => addPhrase(a, first, id));
        // Unclassified: pick its kind. Guessed as a kind that takes a role: pick the role.
        // Guessed جار ومجرور / ظرفية: nothing to ask (click its label to change it).
        const doc = useDoc.getState().analysis;
        const made = doc ? phraseBetween(doc, first, id) : undefined;
        if (made && !made.tag) ui.openPhrase(made.id);
        else if (made?.tag && !phraseTags[made.tag].attaches) ui.openPhrase(made.id, 'role');
      }
    }
    ui.setPending(null);
  };

  const onPart = (id: Id) => {
    const word = wordOf(id);
    switch (ui.tool) {
      case 'select':
        // The labelling flow (docs/HANDOFF-labelling-flow.md §3b).
        ui.closePopover();
        ui.closePhrase();
        dispatch({ type: 'CLICK_PART', id });
        break;
      case 'split':
        ui.select(id);
        if (word?.kind === 'token') dispatch({ type: 'OPEN_SPLIT', wordId: word.id });
        break;
      case 'connect':
      case 'phrase':
        ui.select(id);
        twoClick(id);
        break;
      case 'hidden':
        if (word) ui.openPopover('hidden', word.id);
        break;
      case 'erase':
        apply((a) => clearPart(a, id));
        break;
    }
  };

  const onPhrase = (id: Id) => {
    if (ui.tool === 'erase') apply((a) => removePhrase(a, id));
    else if (ui.tool === 'connect') twoClick(id);
    else {
      // Any other tool: open its kind / role popover (or close it on a second click).
      ui.closePopover();
      if (flowPopover?.phase === 'enter') dispatch({ type: 'CLOSE' });
      if (ui.phrase?.id === id) ui.closePhrase();
      else ui.openPhrase(id);
    }
  };

  const onLink = (edgeId: Id, suggested: boolean) => {
    const s = sugg.find((x) => x.edge.id === edgeId);
    if (suggested && s) {
      if (ui.tool === 'erase') apply((a) => dismissSuggestion(a, s.key));
      else accept(s);
    } else if (ui.tool === 'erase') apply((a) => removeEdge(a, edgeId));
  };

  const onType = (t: WordType) => dispatch({ type: 'TOOLBAR_TYPE', wordType: t });
  const onTool = (t: Parameters<typeof ui.setTool>[0]) => {
    ui.setTool(t);
    dispatch({ type: 'TOOL', tool: t });
  };
  const doUndo = () => {
    undo();
    dispatch({ type: 'UNDO' });
  };
  const doRedo = () => {
    redo();
    dispatch({ type: 'UNDO' });
  };

  // Keyboard: tools, undo/redo, Enter accepts a suggestion, Esc steps back.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && (e.key.toLowerCase() === 'z' || e.key.toLowerCase() === 'y')) {
        if (isTyping(e.target)) return;
        e.preventDefault();
        if (e.shiftKey || e.key.toLowerCase() === 'y') redo();
        else undo();
        dispatch({ type: 'UNDO' });
        return;
      }
      if (mod || e.altKey || isTyping(e.target)) return;
      if (e.target instanceof Element && e.target.closest('[role="dialog"]')) return;
      const st = useUi.getState();
      const tool = TOOLS.find((t) => t.key === e.key.toLowerCase());
      const flow = useFlow.getState();
      if (tool) {
        st.setTool(tool.id);
        dispatch({ type: 'TOOL', tool: tool.id });
        const word = st.selected ? wordOf(st.selected) : undefined;
        if (tool.id === 'split' && word?.kind === 'token') {
          dispatch({ type: 'OPEN_SPLIT', wordId: word.id });
        }
      } else if (e.key === 'Enter' && selectedSuggestion && !st.popover && !flow.popover) {
        e.preventDefault();
        accept(selectedSuggestion);
      } else if (e.key === 'Escape') {
        if (st.pending) st.setPending(null);
        else if (flow.split) dispatch({ type: 'SPLIT_CLOSE' });
        else if (st.popover) st.closePopover();
        else if (st.phrase) st.closePhrase();
        else if (flow.popover?.phase === 'enter') dispatch({ type: 'CLOSE' });
        else if (selectedSuggestion) {
          const { key } = selectedSuggestion;
          useDoc.getState().apply((a) => dismissSuggestion(a, key));
        } else dispatch({ type: 'DESELECT' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [accept, selectedSuggestion, wordOf]);

  const overlay = (L: Layout, reportBottom: (px: number) => void): ReactNode => {
    const pop = split ? { kind: 'split' as const, id: split.wordId } : ui.popover;
    if (!pop) return null;
    const word = analysis.words.find((w) => w.id === pop.id);
    const boxes = L.parts.filter((x) => x.wordId === pop.id);
    if (!word || boxes.length === 0) return null;
    const centre =
      (Math.min(...boxes.map((b) => b.x)) + Math.max(...boxes.map((b) => b.x + b.width))) / 2;
    const geo = pop.kind === 'split' ? G.splitPopover : G.hiddenPopover;
    const left = clamp(centre - geo.caret, 0, L.width - geo.width);
    const top = G.tileY + G.tileHeight + G.popoverGap;
    return pop.kind === 'split' ? (
      <SplitPopover
        key={word.id}
        word={word}
        top={top}
        left={left}
        caretX={centre - left}
        onSplit={(parts) => {
          apply((a) => splitWord(a, word.id, parts));
          dispatch({ type: 'SPLIT_MADE' });
        }}
        onClose={() => dispatch({ type: 'SPLIT_CLOSE' })}
        onBottom={reportBottom}
      />
    ) : (
      <HiddenPopover
        key={word.id}
        afterText={word.text}
        top={top}
        left={left}
        caretX={centre - left}
        onAdd={(text) => {
          apply((a) => insertHidden(a, word.id, text));
          ui.closePopover();
        }}
        onClose={ui.closePopover}
        onBottom={reportBottom}
      />
    );
  };

  // The notes card grows open under the sentence card and collapses after its content fades.
  const reduced = useReducedMotion();
  const notesOpen = ui.notesOpen && !!selected?.type;
  const notes = usePresence(notesOpen, reduced ? 0 : DUR.fast + DUR.normal);
  const notesPart = useRef(selected);
  if (notesOpen) notesPart.current = selected;

  const status = analysisStatus(analysis);
  const splittingWord = split ? analysis.words.find((w) => w.id === split.wordId) : undefined;
  const pendingName = ui.pending ? (findSegment(analysis, ui.pending)?.text ?? 'the phrase') : null;
  const hint = toolHint(ui.tool, status === 'not_started' && !ui.selected, pendingName);

  return (
    <>
      <Toolbar
        tool={ui.tool}
        onTool={onTool}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={doUndo}
        onRedo={doRedo}
        bookTitle={p.bookTitle}
        position={p.position}
        total={p.total}
        prevHref={p.prevHref}
        nextHref={p.nextHref}
        complete={status === 'complete'}
        selectedType={selected ? selected.type : null}
        onType={onType}
        roleOpen={flowPopover?.phase === 'enter' && flowPopover.step === 'role'}
        onRole={() =>
          selected &&
          dispatch(
            flowPopover?.phase === 'enter' && flowPopover.step === 'role'
              ? { type: 'CLOSE' }
              : { type: 'OPEN_ROLE', id: selected.id },
          )
        }
        notesOpen={ui.notesOpen && !!selected?.type}
        notesEnabled={!!selected?.type}
        onNotes={() => ui.toggleNotes()}
      />
      <main className={`${shell.workspace} m-fade`}>
        <SentenceCard
          key={p.position}
          analysis={analysis}
          position={p.position}
          splitting={splittingWord?.text}
          save={sentenceId ? ui.save : undefined}
          onExport={() =>
            download(
              `sentence-${p.position}.json`,
              `${JSON.stringify(analysis, null, 2)}\n`,
              'application/json',
            )
          }
          hint={hint}
        >
          <Diagram
            analysis={analysis}
            suggestions={sugg}
            selected={ui.selected}
            pending={ui.pending}
            onPart={onPart}
            onRoleChip={(id) => {
              ui.closePopover();
              dispatch({ type: 'CLICK_ROLE_CHIP', id });
            }}
            openPart={flowPopover?.phase === 'enter' ? flowPopover.partId : null}
            onLink={onLink}
            onPhrase={onPhrase}
            openPhrase={ui.phrase?.id ?? null}
            onBackground={() => {
              ui.setPending(null);
              ui.closePopover();
              ui.closePhrase();
              dispatch({ type: 'DESELECT' });
            }}
            overlay={overlay}
          />
        </SentenceCard>
        {notes.mounted && notesPart.current && (
          <Collapse state={notes.state}>
            <NotesCard
              key={notesPart.current.id}
              segment={{ ...notesPart.current, type: notesPart.current.type as WordType }}
            />
          </Collapse>
        )}
      </main>
      <PhrasePopover analysis={analysis} />
      <LabelPopover
        analysis={analysis}
        suggestionFor={(id) => sugg.find((x) => x.edge.dep === id)}
      />
      <div aria-live="polite" className="visually-hidden">
        <span key={announcement.n}>{announcement.text}</span>
      </div>
      <CornerControls />
    </>
  );
}

function toolHint(tool: string, fresh: boolean, pending: string | null): ReactNode {
  const ar = (t: string) => (
    <span lang="ar" className={cardStyles.hintAr}>
      {t}
    </span>
  );
  switch (tool) {
    case 'split':
      return <span>Click a word to cut it into parts.</span>;
    case 'connect':
      return pending ? (
        <span>Now click the head of {ar(pending)}. Esc cancels.</span>
      ) : (
        <span>Connect: click the dependent, then its head.</span>
      );
    case 'phrase':
      return pending ? (
        <span>Now click the last part of the phrase. Esc cancels.</span>
      ) : (
        <span>Phrase: click the first part, then the last, then pick its kind.</span>
      );
    case 'hidden':
      return <span>Click a word to add an implied word after it.</span>;
    case 'erase':
      return <span>Click a part, link or phrase to erase it. Undo brings it back.</span>;
    default:
      return fresh ? (
        <>
          <span>
            Select a word to begin. Each layer of the analysis appears underneath as you add it.
          </span>
          <span>
            <Kbd>S</Kbd>splits a word into parts
          </span>
        </>
      ) : null;
  }
}
