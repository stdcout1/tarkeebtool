import {
  type AnalysisDoc,
  docStatus,
  G,
  type Id,
  moveOp,
  newId,
  partOf,
  progress,
  type Scene,
  splitWordOps,
  surfaceText,
  TARKIB,
  termLabel,
  type View,
  type WordType,
  writtenWords,
} from '@tarkeeb/core';
import { type ReactNode, useCallback, useEffect, useRef } from 'react';
import shell from '../app/Shell.module.css';
import { Diagram } from '../render/Diagram.tsx';
import { exportDiagramSvg } from '../render/exportSvg.ts';
import { exportText } from '../render/exportText.ts';
import { Button } from '../ui/Button.tsx';
import { Collapse } from '../ui/Collapse.tsx';
import { Kbd } from '../ui/Kbd.tsx';
import { DUR, useLinger, usePresence, useReducedMotion } from '../ui/motion.ts';
import { CornerControls } from './CornerControls.tsx';
import { useGoTo } from './goTo.ts';
import { ImplicitPopover } from './ImplicitPopover.tsx';
import { canInspect, Inspector } from './Inspector.tsx';
import { KeySheet } from './KeySheet.tsx';
import { type CursorKind, whichKeys } from './keymap.ts';
import { GroupPopover } from './label/GroupPopover.tsx';
import { LabelPopover } from './label/LabelPopover.tsx';
import { ALL_LABELLED, SENTENCE_NEXT } from './label/labelFlow.ts';
import { PresetPopover } from './label/PresetPopover.tsx';
import { RelationPopover } from './label/RelationPopover.tsx';
import { usePrefetchRoleUsage } from './label/RoleStep.tsx';
import { announce, dispatch, useFlow } from './label/runtime.ts';
import { ModePill } from './ModePill.tsx';
import { bankOf, NotesCard } from './NotesCard.tsx';
import { isTopGroup, nodeNeedsWork } from './nav.ts';
import cardStyles from './SentenceCard.module.css';
import { SentenceCard } from './SentenceCard.tsx';
import { SplitPopover } from './SplitPopover.tsx';
import { currentView, redo, undo, useDoc, useHistory, useUi, useView } from './store.ts';
import { Toolbar } from './Toolbar.tsx';
import { displayMode } from './vim.ts';
import {
  activate,
  cursorFollowsFocus,
  focusHome,
  makeGroup,
  menuOpenedFrom,
  onEditorKey,
  setNavGraph,
  toolbarTool,
  wantNext,
} from './vimRuntime.ts';

export interface EditorViewProps {
  /** Where the sentence is: the toolbar's two lines and the card's title ("Sentence 3"). */
  place: { label: string; line: string; title: string };
  /** The book's slug and the sentence's position in it; null in previews. */
  book: { slug: string; position: number } | null;
  prevHref: string | null;
  nextHref: string | null;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

/** Does the cursor's key still name something in the document? */
function keyExists(doc: AnalysisDoc, key: string): boolean {
  if (key.startsWith('rel:')) return !!doc.relations[key.slice(4)];
  if (key.startsWith('hole:')) {
    const edge = key.slice(5);
    return Object.values(doc.nodes).some(
      (n) => n.kind === 'composition' && n.children.some((c) => c.id === edge && !c.childId),
    );
  }
  return !!doc.nodes[key];
}

/** What the inspector shows for the cursor: a hole's own group (the slot belongs to it). */
function inspectable(doc: AnalysisDoc, key: Id | null): Id | null {
  if (!key?.startsWith('hole:')) return key;
  const edge = key.slice(5);
  const group = Object.values(doc.nodes).find(
    (n) => n.kind === 'composition' && n.children.some((c) => c.id === edge),
  );
  return group?.id ?? null;
}

function cursorKind(view: View, key: Id | null): CursorKind {
  if (!key) return 'none';
  if (key.startsWith('hole:')) return 'hole';
  if (key.startsWith('rel:')) return 'arc';
  const n = view.doc.nodes[key];
  if (n?.kind === 'composition') {
    return isTopGroup(view, key) && nodeNeedsWork(view, key) ? 'sentence' : 'group';
  }
  if (n?.kind === 'implicit') return 'implicit';
  const p = partOf(view, key);
  return p?.type && p.role ? 'labelledPart' : 'part';
}

/**
 * Focus is never lost (labelling flow v2): whenever the editor's state changes and focus has
 * fallen to <body> (a popover closed or went inert, undo removed a node, the advance ended),
 * it goes back to the cursor, or to Next just after the sentence became complete.
 */
function useFocusKeeper() {
  useEffect(() => {
    let raf = 0;
    const check = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const a = document.activeElement;
        if (a && a !== document.body && a.isConnected && !a.closest('[inert]')) return;
        if (document.querySelector('dialog[open]')) return;
        focusHome();
      });
    };
    const subs = [useUi.subscribe(check), useFlow.subscribe(check), useDoc.subscribe(check)];
    return () => {
      cancelAnimationFrame(raf);
      for (const u of subs) u();
    };
  }, []);
}

/** The editor for one sentence: toolbar, sentence card, popovers, inspector and notes. */
export function EditorView(p: EditorViewProps) {
  const doc = useDoc((s) => s.doc);
  const view = useView();
  const apply = useDoc((s) => s.apply);
  const sentenceId = useDoc((s) => s.sentenceId);
  const vocab = useDoc((s) => s.vocab);
  const diagramNotes = useDoc((s) => s.notes);
  const readingId = useDoc((s) => s.readingId);
  const { canUndo, canRedo } = useHistory();
  const ui = useUi();
  const flowPopover = useFlow((s) => s.popover);
  const split = useFlow((s) => s.split);
  const announcement = useFlow((s) => s.announcement);

  const selectedPart = view && ui.selected ? partOf(view, ui.selected) : undefined;
  const status = doc ? docStatus(doc) : 'not_started';

  // A cursor can vanish (erase, undo, re-split): drop it.
  useEffect(() => {
    if (doc && ui.selected && !keyExists(doc, ui.selected)) ui.select(null);
  }, [doc, ui]);

  // Keyboard: one handler, driven by the keymap table (keymap.ts, vimRuntime.ts).
  const go = useGoTo();
  const ctx = useRef({ goPrev: null as (() => void) | null, goNext: null as (() => void) | null });
  ctx.current = {
    goPrev: p.prevHref ? () => go(p.prevHref as string) : null,
    goNext: p.nextHref ? () => go(p.nextHref as string) : null,
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => onEditorKey(e, ctx.current);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useFocusKeeper();

  // Completion: Next becomes the filled button, focus moves to it and it is announced (§3d).
  const lastStatus = useRef<{ docId: string; status: string } | null>(null);
  useEffect(() => {
    if (!doc) return;
    const prev = lastStatus.current;
    lastStatus.current = { docId: doc.id, status };
    if (prev?.docId === doc.id && prev.status !== 'complete' && status === 'complete') {
      announce('Sentence complete.');
      wantNext();
      requestAnimationFrame(() => {
        if (!document.querySelector('[role="dialog"][data-state="enter"]')) focusHome();
      });
    }
  }, [doc, status]);

  const onNav = useCallback(setNavGraph, []);
  useEffect(() => () => setNavGraph(null), []);

  usePrefetchRoleUsage();
  // The notes and inspector cards grow open under the sentence card (§5d).
  const reduced = useReducedMotion();
  const bank = selectedPart ? bankOf(selectedPart) : undefined;
  const notesOpen = ui.notesOpen && !!selectedPart && !!bank;
  const notes = usePresence(notesOpen, reduced ? 0 : DUR.fast + DUR.normal);
  const notesPart = useRef(selectedPart);
  if (notesOpen) notesPart.current = selectedPart;
  const inspectId = doc ? inspectable(doc, ui.selected) : null;
  const inspectorOpen = ui.inspectorOpen && canInspect(view, inspectId);
  const inspector = usePresence(inspectorOpen, reduced ? 0 : DUR.fast + DUR.normal);
  const inspected = useRef(inspectId);
  if (inspectorOpen) inspected.current = inspectId;
  // Every popover plays its exit with its last props (§5d rows 1, 20, 21, 33–35).
  const exitMs = reduced ? 0 : DUR.fast;
  const splitShown = useLinger(split, exitMs);
  const implicitShown = useLinger(ui.popover?.kind === 'implicit' ? ui.popover.id : null, exitMs);
  const groupShown = useLinger(ui.popover?.kind === 'groupLabel' ? ui.popover : null, exitMs);
  const relationShown = useLinger(ui.popover?.kind === 'relation' ? ui.popover : null, exitMs);
  const presetShown = useLinger(
    ui.popover?.kind === 'preset' ? { picks: ui.picked } : null,
    exitMs,
  );
  const sheet = usePresence(ui.keySheet, reduced ? 0 : DUR.normal);
  // The page is inert while a modal plays its exit: focus goes back once it is gone.
  const sheetWasOpen = useRef(false);
  useEffect(() => {
    if (sheet.mounted) sheetWasOpen.current = true;
    else if (sheetWasOpen.current) {
      sheetWasOpen.current = false;
      focusHome();
    }
  }, [sheet.mounted]);

  if (!doc || !view) return null;

  const onType = (t: WordType) => dispatch({ type: 'TOOLBAR_TYPE', wordType: t });
  const doUndo = () => {
    undo();
    dispatch({ type: 'UNDO' });
  };
  const doRedo = () => {
    redo();
    dispatch({ type: 'UNDO' });
  };

  const words = writtenWords(doc);
  const overlay = (S: Scene, reportBottom: (px: number) => void): ReactNode => {
    const shown = splitShown.value;
    if (!shown) return null;
    const word = words.find((w) => w.wordIndex === shown.wordIndex);
    const boxes = S.tiles.filter((t) => t.kind === 'leaf' && t.wordIndex === shown.wordIndex);
    if (!word || boxes.length === 0) return null;
    const centre =
      (Math.min(...boxes.map((b) => b.x)) + Math.max(...boxes.map((b) => b.x + b.width))) / 2;
    const geo = G.splitPopover;
    const left = clamp(centre - geo.caret, 0, S.width - geo.width);
    const top = S.top + S.geo.tileY + S.geo.tileHeight + G.popoverGap;
    return (
      <SplitPopover
        key={word.wordIndex}
        word={{ text: word.text, segments: word.segments.map((s) => ({ text: s.quote.exact })) }}
        top={top}
        left={left}
        caretX={centre - left}
        onSplit={(parts) => {
          const v = currentView();
          if (v) apply(splitWordOps(v, word.wordIndex, parts, newId));
          dispatch({ type: 'SPLIT_MADE' });
        }}
        onClose={() => dispatch({ type: 'SPLIT_CLOSE' })}
        onBottom={reportBottom}
        state={splitShown.state}
      />
    );
  };

  const splittingWord = split ? words.find((w) => w.wordIndex === split.wordIndex) : undefined;
  const nameOf = (id: Id | null) =>
    id && doc.nodes[id] ? surfaceText(view, view.resolve(id)) : null;
  const pickedNames = ui.picked
    .filter((id) => doc.nodes[id])
    .map((id) => ({ id, name: surfaceText(view, view.resolve(id)) }));
  const fillingRole = (() => {
    if (!ui.filling) return null;
    for (const n of Object.values(doc.nodes)) {
      if (n.kind !== 'composition') continue;
      const e = n.children.find((x) => x.id === ui.filling);
      if (e) return e.role ? termLabel(e.role, TARKIB) : '؟';
    }
    return null;
  })();
  const mode = displayMode(ui);
  const { parts, labelled } = progress(doc);
  const hint = (
    <HintLine
      mode={mode}
      cursor={cursorKind(view, ui.selected)}
      tool={ui.tool}
      picked={pickedNames}
      pending={nameOf(ui.pending)}
      fillingRole={fillingRole}
      refusal={ui.refusal}
      allLabelled={parts > 0 && labelled === parts && status !== 'complete'}
    />
  );
  const groupOpen = ui.popover?.kind === 'groupLabel' ? ui.popover.id : null;

  return (
    <>
      <Toolbar
        tool={ui.tool}
        relating={!!ui.pending}
        onTool={toolbarTool}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={doUndo}
        onRedo={doRedo}
        place={p.place}
        book={p.book}
        prevHref={p.prevHref}
        nextHref={p.nextHref}
        complete={status === 'complete'}
        selectedType={selectedPart ? (selectedPart.type ?? undefined) : null}
        onType={onType}
        roleOpen={flowPopover?.phase === 'enter' && flowPopover.step === 'role'}
        onRole={() => {
          if (!selectedPart) return;
          const closing = flowPopover?.phase === 'enter' && flowPopover.step === 'role';
          // Opened from the toolbar: Esc (or a pick) gives focus back to Role ▾.
          if (!closing) menuOpenedFrom(document.activeElement);
          dispatch(closing ? { type: 'CLOSE' } : { type: 'OPEN_ROLE', id: selectedPart.id });
        }}
        notesOpen={notesOpen}
        notesEnabled={!!selectedPart && !!bank}
        onNotes={() => ui.toggleNotes()}
        inspectorOpen={inspectorOpen}
        inspectorEnabled={canInspect(view, inspectId)}
        onInspector={() => ui.toggleInspector()}
      />
      <main className={`${shell.workspace} m-fade`}>
        <SentenceCard
          key={p.book?.position ?? 0}
          view={view}
          title={p.place.title}
          splitting={splittingWord?.text}
          save={sentenceId ? ui.save : undefined}
          readingId={readingId}
          onReading={(id) => useDoc.getState().setReading(id)}
          relationsShown={ui.relations === 'all'}
          onRelations={ui.toggleAllRelations}
          generated={ui.generated}
          onGenerated={ui.setGenerated}
          mode={
            <ModePill
              mode={mode}
              count={ui.picked.length}
              source={nameOf(ui.pending)}
              slot={fillingRole}
            />
          }
          onExport={async (kind) => {
            const name = `sentence-${p.book?.position ?? 1}`;
            if (kind === 'json')
              download(`${name}.json`, `${JSON.stringify(doc, null, 2)}\n`, 'application/json');
            else if (kind === 'svg')
              download(
                `${name}.svg`,
                await exportDiagramSvg(doc, view, {
                  relations: ui.relations,
                  collapsed: ui.collapsed,
                }),
                'image/svg+xml',
              );
            else if (kind === 'text')
              download(
                `${name}.txt`,
                exportText(doc, view, diagramNotes),
                'text/plain;charset=utf-8',
              );
            else await navigator.clipboard.writeText(exportText(doc, view, diagramNotes));
          }}
          hint={hint}
        >
          <Diagram
            doc={doc}
            view={view}
            relations={ui.relations}
            collapsed={ui.collapsed}
            onCollapse={ui.toggleCollapsed}
            notes={diagramNotes}
            onMove={
              ui.tool === 'select'
                ? (nodeId, groupId, index) => {
                    const v = currentView();
                    if (v) apply(moveOp(v, nodeId, groupId, index));
                  }
                : undefined
            }
            selected={ui.selected}
            picked={ui.picked}
            pending={ui.pending}
            inBank={new Set(Object.keys(vocab))}
            onNode={activate}
            onNavFocus={cursorFollowsFocus}
            onNav={onNav}
            hints={ui.hints}
            hintTyped={ui.hintTyped}
            onRoleChip={(id) => {
              ui.closePopover();
              dispatch({ type: 'CLICK_ROLE_CHIP', id });
            }}
            onGroupRole={(id) => {
              ui.select(id);
              ui.openPopover({ kind: 'groupLabel', id, step: 'role', query: '' });
            }}
            filling={ui.filling}
            onChoice={(choiceId) => {
              const target = view.resolve(choiceId);
              ui.select(target.id);
              ui.toggleInspector(true);
            }}
            openPart={flowPopover?.phase === 'enter' ? flowPopover.partId : null}
            openGroup={groupOpen}
            onBackground={() => {
              ui.setPending(null);
              ui.closePopover();
              useUi.setState({ mode: 'normal', picked: [], hints: null });
              dispatch({ type: 'DESELECT' });
            }}
            overlay={overlay}
          />
        </SentenceCard>
        {inspector.mounted && inspected.current && (
          <Collapse state={inspector.state}>
            <Inspector view={view} id={inspected.current} />
          </Collapse>
        )}
        {notes.mounted && notesPart.current && bankOf(notesPart.current) && (
          <Collapse state={notes.state}>
            <NotesCard
              key={notesPart.current.id}
              part={notesPart.current}
              bank={bankOf(notesPart.current) as NonNullable<ReturnType<typeof bankOf>>}
            />
          </Collapse>
        )}
      </main>
      <LabelPopover view={view} />
      {groupShown.value && doc.nodes[groupShown.value.id] && (
        <GroupPopover
          key={groupShown.value.id}
          view={view}
          id={groupShown.value.id}
          step={groupShown.value.step}
          query={groupShown.value.query}
          state={groupShown.state}
        />
      )}
      {relationShown.value && (
        <RelationPopover
          view={view}
          from={relationShown.value.from}
          to={relationShown.value.to}
          state={relationShown.state}
        />
      )}
      {presetShown.value && (
        <PresetPopover view={view} picks={presetShown.value.picks} state={presetShown.state} />
      )}
      {implicitShown.value && doc.nodes[implicitShown.value] && (
        <ImplicitPopover
          key={implicitShown.value}
          view={view}
          id={implicitShown.value}
          state={implicitShown.state}
        />
      )}
      {sheet.mounted && (
        <KeySheet state={sheet.state} onClose={() => ui.setVim({ keySheet: false })} />
      )}
      <div aria-live="polite" className="visually-hidden">
        <span key={announcement.n}>{announcement.text}</span>
      </div>
      <CornerControls />
    </>
  );
}

/**
 * The hint line under the card, which-key style: the keys that apply right now, from the keymap
 * table. Waiting states (a hole to fill, a relate source, picks to group) say what comes next.
 */
function HintLine({
  mode,
  cursor,
  tool,
  picked,
  pending,
  fillingRole,
  refusal,
  allLabelled,
}: {
  mode: ReturnType<typeof displayMode>;
  cursor: CursorKind;
  tool: string;
  picked: { id: Id; name: string }[];
  pending: string | null;
  fillingRole: string | null;
  refusal: string | null;
  allLabelled: boolean;
}) {
  const ar = (t: string) => (
    <span lang="ar" className={cardStyles.hintAr}>
      {t}
    </span>
  );
  const keys = (
    <>
      {whichKeys(mode, cursor).map((k) => (
        <span key={k.label}>
          {k.keys.map((x) => (
            <Kbd key={x}>{x}</Kbd>
          ))}
          {k.label}
        </span>
      ))}
    </>
  );
  if (refusal) {
    return (
      <span role="alert">
        That edit would break the analysis's data ({refusal.replace(/^[a-z.]+: /, '')}), so it was
        not made.
      </span>
    );
  }
  if (fillingRole) {
    return (
      <>
        <span>Move to the part or group that fills {ar(fillingRole)}, or click it.</span>
        {keys}
      </>
    );
  }
  if (pending) {
    return (
      <>
        <span>Relate {ar(pending)} to… move to the target (or click it).</span>
        {keys}
      </>
    );
  }
  if (picked.length) {
    return (
      <>
        <span>
          Selected{' '}
          {picked.map((n, i) => (
            <span key={n.id}>
              {i > 0 && ' · '}
              {ar(n.name)}
            </span>
          ))}
        </span>
        <Button variant="primary" onClick={() => makeGroup()}>
          Group them
        </Button>
        <Button
          variant="secondary"
          onClick={() => useUi.getState().openPopover({ kind: 'preset' })}
        >
          Preset…
        </Button>
        {keys}
      </>
    );
  }
  switch (tool) {
    case 'split':
      return <span>Split: click a word to cut it into parts. Esc cancels.</span>;
    case 'group':
      return (
        <span>
          Group: click the parts or groups that belong together, in any order (gaps are fine). Or
          from the keys: <Kbd>v</Kbd> select, then <Kbd>g</Kbd>.
        </span>
      );
    case 'relate':
      return <span>Relate: click a part or group, then the one it relates to. Esc cancels.</span>;
    case 'implicit':
      return <span>Click a word to add an implied word after it. Esc cancels.</span>;
    case 'erase':
      return (
        <span>
          Erase: click a part (clears its labels), an implied word, a group's label (ungroups it), a
          slot or a relation. Undo brings it back.
        </span>
      );
  }
  const sentence = mode === 'normal' && cursor === 'sentence';
  return (
    <>
      {sentence && <span>{SENTENCE_NEXT}</span>}
      {allLabelled && mode === 'normal' && !sentence && <span>{ALL_LABELLED}</span>}
      {keys}
    </>
  );
}
