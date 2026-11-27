import {
  eraseOp,
  fillSlotOp,
  G,
  groupOp,
  type Id,
  moveOp,
  newId,
  partOf,
  type Scene,
  splitWordOps,
  surfaceText,
  TARKIB,
  termLabel,
  type View,
  type WordType,
  writtenWords,
} from '@tarkeeb/core';
import { type ReactNode, useEffect, useRef } from 'react';
import shell from '../app/Shell.module.css';
import { Diagram } from '../render/Diagram.tsx';
import { exportDiagramSvg } from '../render/exportSvg.ts';
import { exportText } from '../render/exportText.ts';
import { Button } from '../ui/Button.tsx';
import { Collapse } from '../ui/Collapse.tsx';
import { Kbd } from '../ui/Kbd.tsx';
import { DUR, useLinger, usePresence, useReducedMotion } from '../ui/motion.ts';
import { CornerControls } from './CornerControls.tsx';
import { ImplicitPopover } from './ImplicitPopover.tsx';
import { canInspect, Inspector } from './Inspector.tsx';
import { GroupPopover } from './label/GroupPopover.tsx';
import { LabelPopover } from './label/LabelPopover.tsx';
import { PresetPopover } from './label/PresetPopover.tsx';
import { RelationPopover } from './label/RelationPopover.tsx';
import { usePrefetchRoleUsage } from './label/RoleStep.tsx';
import { dispatch, useFlow } from './label/runtime.ts';
import { bankOf, NotesCard } from './NotesCard.tsx';
import cardStyles from './SentenceCard.module.css';
import { SentenceCard } from './SentenceCard.tsx';
import { SplitPopover } from './SplitPopover.tsx';
import { currentView, redo, undo, useDoc, useHistory, useUi, useView } from './store.ts';
import { TOOLS, Toolbar } from './Toolbar.tsx';

export interface EditorViewProps {
  /** Where the sentence is: the toolbar's two lines and the card's title ("Sentence 3"). */
  place: { label: string; line: string; title: string };
  /** The book's slug and the sentence's position in it; null in previews. */
  book: { slug: string; position: number } | null;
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

const isGroup = (v: View | null | undefined, id: Id) => v?.doc.nodes[id]?.kind === 'composition';

/** Group tool: make a group of the picked nodes, then ask what it is (spec §13.2). */
function makeGroup() {
  const ui = useUi.getState();
  const view = currentView();
  if (!view || ui.picked.length === 0) return;
  const op = groupOp(view, ui.picked, null, newId);
  if (op?.op === 'group' && useDoc.getState().apply(op)) {
    ui.clearPicked();
    ui.select(op.nodeId);
    ui.openPopover({ kind: 'groupLabel', id: op.nodeId, step: 'construction', query: '' });
  }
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

  // A selection can vanish (erase, undo, re-split): drop it.
  useEffect(() => {
    if (doc && ui.selected && !doc.nodes[ui.selected]) ui.select(null);
  }, [doc, ui]);

  // Keyboard: tools, undo/redo, Enter makes a group, I opens the inspector, Esc steps back.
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
      const flow = useFlow.getState();
      const tool = TOOLS.find((t) => t.key === e.key.toLowerCase());
      if (tool) {
        st.setTool(tool.id);
        dispatch({ type: 'TOOL', tool: tool.id });
        const v = currentView();
        const part = v && st.selected ? partOf(v, st.selected) : undefined;
        if (tool.id === 'split' && part?.node.kind === 'leaf') {
          dispatch({ type: 'OPEN_SPLIT', wordIndex: part.wordIndex });
        }
      } else if (e.key === 'Enter' && st.tool === 'group' && st.picked.length) {
        e.preventDefault();
        makeGroup();
      } else if (e.key.toLowerCase() === 'i' && canInspect(currentView(), st.selected)) {
        st.toggleInspector();
      } else if (e.key === '-' && st.selected && isGroup(currentView(), st.selected)) {
        st.toggleCollapsed(st.selected);
      } else if (e.key === 'Escape') {
        if (st.filling) st.setFilling(null);
        else if (st.pending) st.setPending(null);
        else if (flow.split) dispatch({ type: 'SPLIT_CLOSE' });
        else if (st.popover) st.closePopover();
        else if (flow.popover?.phase === 'enter') dispatch({ type: 'CLOSE' });
        else if (st.picked.length) st.clearPicked();
        else dispatch({ type: 'DESELECT' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  usePrefetchRoleUsage();
  // The notes and inspector cards grow open under the sentence card (§5d).
  const reduced = useReducedMotion();
  const bank = selectedPart ? bankOf(selectedPart) : undefined;
  const notesOpen = ui.notesOpen && !!selectedPart && !!bank;
  const notes = usePresence(notesOpen, reduced ? 0 : DUR.fast + DUR.normal);
  const notesPart = useRef(selectedPart);
  if (notesOpen) notesPart.current = selectedPart;
  const inspectorOpen = ui.inspectorOpen && canInspect(view, ui.selected);
  const inspector = usePresence(inspectorOpen, reduced ? 0 : DUR.fast + DUR.normal);
  const inspected = useRef(ui.selected);
  if (inspectorOpen) inspected.current = ui.selected;
  // Split and implicit popovers play their exit with their last props (§5d rows 1, 20).
  const splitShown = useLinger(split, reduced ? 0 : DUR.fast);
  const implicitShown = useLinger(
    ui.popover?.kind === 'implicit' ? ui.popover.id : null,
    reduced ? 0 : DUR.fast,
  );

  if (!doc || !view) return null;

  const twoClick = (id: Id) => {
    if (!ui.pending) {
      ui.setPending(id);
      return;
    }
    if (ui.pending !== id) ui.openPopover({ kind: 'relation', from: ui.pending, to: id });
  };

  const onNode = (id: Id, isGroup: boolean) => {
    // A hole is waiting: this click fills it (any tool), then the tool carries on as before.
    if (ui.filling) {
      apply(fillSlotOp(ui.filling, id));
      ui.setFilling(null);
      return;
    }
    switch (ui.tool) {
      case 'select':
        ui.closePopover();
        if (isGroup) {
          if (flowPopover?.phase === 'enter') dispatch({ type: 'CLOSE' });
          ui.select(id);
          ui.openPopover({ kind: 'groupLabel', id, step: 'construction', query: '' });
        } else dispatch({ type: 'CLICK_PART', id });
        break;
      case 'split': {
        const part = partOf(view, id);
        ui.select(id);
        if (part?.node.kind === 'leaf') dispatch({ type: 'OPEN_SPLIT', wordIndex: part.wordIndex });
        break;
      }
      case 'group':
        ui.togglePick(id);
        break;
      case 'relate':
        ui.select(id);
        twoClick(id);
        break;
      case 'implicit':
        if (!isGroup) ui.openPopover({ kind: 'implicit', id });
        break;
      case 'erase':
        apply(eraseOp(view, id));
        break;
    }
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
    const top = S.top + G.tileY + G.tileHeight + G.popoverGap;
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
  const pendingName =
    ui.pending && doc.nodes[ui.pending] ? surfaceText(view, view.resolve(ui.pending)) : null;
  const pickedNames = ui.picked
    .filter((id) => doc.nodes[id])
    .map((id) => ({ id, name: surfaceText(view, view.resolve(id)) }));
  const fresh = !Object.values(doc.nodes).some(
    (n) =>
      (n.kind === 'leaf' && n.wordClass) ||
      (n.kind === 'composition' && n.children.some((c) => c.role)),
  );
  const fillingRole = (() => {
    if (!ui.filling) return null;
    for (const n of Object.values(doc.nodes)) {
      if (n.kind !== 'composition') continue;
      const e = n.children.find((x) => x.id === ui.filling);
      if (e) return e.role ? termLabel(e.role, TARKIB) : '؟';
    }
    return null;
  })();
  const hint = fillingRole ? (
    <span>
      Click the part or group that fills{' '}
      <span lang="ar" className={cardStyles.hintAr}>
        {fillingRole}
      </span>
      . Esc cancels.
    </span>
  ) : (
    toolHint(ui.tool, fresh && !ui.selected, pendingName, pickedNames, ui.refusal)
  );
  const pop = ui.popover;
  const groupOpen = pop?.kind === 'groupLabel' ? pop.id : null;

  return (
    <>
      <Toolbar
        tool={ui.tool}
        onTool={onTool}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={doUndo}
        onRedo={doRedo}
        place={p.place}
        book={p.book}
        prevHref={p.prevHref}
        nextHref={p.nextHref}
        complete={false}
        selectedType={selectedPart ? (selectedPart.type ?? undefined) : null}
        onType={onType}
        roleOpen={flowPopover?.phase === 'enter' && flowPopover.step === 'role'}
        onRole={() =>
          selectedPart &&
          dispatch(
            flowPopover?.phase === 'enter' && flowPopover.step === 'role'
              ? { type: 'CLOSE' }
              : { type: 'OPEN_ROLE', id: selectedPart.id },
          )
        }
        notesOpen={notesOpen}
        notesEnabled={!!selectedPart && !!bank}
        onNotes={() => ui.toggleNotes()}
        inspectorOpen={inspectorOpen}
        inspectorEnabled={canInspect(view, ui.selected)}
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
            onPart={(id) => onNode(id, false)}
            onRoleChip={(id) => {
              ui.closePopover();
              dispatch({ type: 'CLICK_ROLE_CHIP', id });
            }}
            onGroup={(id) => onNode(id, true)}
            onGroupRole={(id) => {
              ui.select(id);
              ui.openPopover({ kind: 'groupLabel', id, step: 'role', query: '' });
            }}
            onArc={(rid) => {
              if (ui.tool === 'erase') apply({ op: 'relation.remove', relationId: rid });
            }}
            onHole={(edgeId) => {
              if (ui.tool === 'erase') apply({ op: 'slot.remove', edgeId });
              else ui.setFilling(ui.filling === edgeId ? null : edgeId);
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
      {pop?.kind === 'groupLabel' && (
        <GroupPopover
          key={`${pop.id}:${pop.step}`}
          view={view}
          id={pop.id}
          step={pop.step}
          query={pop.query}
        />
      )}
      {pop?.kind === 'relation' && <RelationPopover view={view} from={pop.from} to={pop.to} />}
      {pop?.kind === 'preset' && <PresetPopover view={view} picks={ui.picked} />}
      {implicitShown.value && doc.nodes[implicitShown.value] && (
        <ImplicitPopover
          key={implicitShown.value}
          view={view}
          id={implicitShown.value}
          state={implicitShown.state}
        />
      )}
      <div aria-live="polite" className="visually-hidden">
        <span key={announcement.n}>{announcement.text}</span>
      </div>
      <CornerControls />
    </>
  );
}

function toolHint(
  tool: string,
  fresh: boolean,
  pending: string | null,
  picked: { id: Id; name: string }[],
  refusal: string | null,
): ReactNode {
  const ar = (t: string) => (
    <span lang="ar" className={cardStyles.hintAr}>
      {t}
    </span>
  );
  const refused = refusal ? (
    <span role="alert">
      That edit would break the analysis's data ({refusal.replace(/^[a-z.]+: /, '')}), so it was not
      made.
    </span>
  ) : null;
  switch (tool) {
    case 'split':
      return <span>Click a word to cut it into parts.</span>;
    case 'group':
      return picked.length ? (
        <>
          <span>
            Picked{' '}
            {picked.map((n, i) => (
              <span key={n.id}>
                {i > 0 && ' · '}
                {ar(n.name)}
              </span>
            ))}
            . Pick more (gaps are fine), then
          </span>
          <Button variant="primary" onClick={makeGroup}>
            Group them
          </Button>
          <Button
            variant="secondary"
            onClick={() => useUi.getState().openPopover({ kind: 'preset' })}
          >
            Preset…
          </Button>
          <span>
            <Kbd>Enter</Kbd>
          </span>
        </>
      ) : (
        <span>
          Group: click the parts or groups that belong together, in any order, then Enter.
        </span>
      );
    case 'relate':
      return pending ? (
        <span>Now click what {ar(pending)} relates to. Esc cancels.</span>
      ) : (
        <span>Relate: click a part or group, then the one it relates to (رابط، صاحب الحال…).</span>
      );
    case 'implicit':
      return <span>Click a word to add an implied word after it.</span>;
    case 'erase':
      return (
        <span>
          Click a part (clears its labels), an implied word, a group's label (ungroups it) or a
          relation. Undo brings it back.
        </span>
      );
    default:
      return (
        refused ??
        (fresh ? (
          <>
            <span>
              Select a word to begin. Each layer of the analysis appears underneath as you add it.
            </span>
            <span>
              <Kbd>S</Kbd>splits a word into parts
            </span>
          </>
        ) : null)
      );
  }
}
