import type { WordType } from '@tarkeeb/core';
import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { ContentsPanel } from '../library/ContentsPanel.tsx';
import { Button, buttonClass } from '../ui/Button.tsx';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { DUR, usePresence, useReducedMotion } from '../ui/motion.ts';
import { isPlainClick, useGoTo } from './goTo.ts';
import styles from './Toolbar.module.css';

export type Tool = 'select' | 'split' | 'group' | 'relate' | 'implicit' | 'erase';

export const TOOLS: { id: Tool; label: string; key: string; icon: IconName }[] = [
  { id: 'select', label: 'Select', key: 'v', icon: 'select' },
  { id: 'split', label: 'Split', key: 's', icon: 'split' },
  { id: 'group', label: 'Group', key: 'g', icon: 'group' },
  { id: 'relate', label: 'Relate', key: 'r', icon: 'relate' },
  { id: 'implicit', label: 'Implicit', key: 'h', icon: 'implicit' },
  { id: 'erase', label: 'Erase', key: 'e', icon: 'erase' },
];

const WORD_TYPES: { id: WordType; ar: string }[] = [
  { id: 'ism', ar: 'اسم' },
  { id: 'fiil', ar: 'فعل' },
  { id: 'harf', ar: 'حرف' },
];

export interface ToolbarProps {
  tool: Tool;
  onTool: (t: Tool) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  /** Where the sentence is: "Qisas 1.4" over "Sentence 2 of 17". */
  place: { label: string; line: string };
  /** The book in the editor, for the Contents panel; null in previews (no panel). */
  book: { slug: string; position: number } | null;
  prevHref: string | null;
  nextHref: string | null;
  complete: boolean;
  /** Labelling tools act on the selected part; null when nothing is selected. */
  selectedType: WordType | undefined | null;
  onType: (t: WordType) => void;
  roleOpen: boolean;
  onRole: () => void;
  notesOpen: boolean;
  notesEnabled: boolean;
  onNotes: () => void;
  inspectorOpen: boolean;
  inspectorEnabled: boolean;
  onInspector: () => void;
}

export function Toolbar(p: ToolbarProps) {
  const hasSelection = p.selectedType !== null;
  return (
    <header className={styles.bar}>
      <div role="toolbar" aria-label="Analysis tools" className={styles.group}>
        {TOOLS.map((t) => (
          <Button
            key={t.id}
            variant="tool"
            aria-pressed={p.tool === t.id}
            aria-keyshortcuts={t.key.toUpperCase()}
            title={`${t.label} (${t.key.toUpperCase()})`}
            icon={<Icon name={t.icon} />}
            onClick={() => p.onTool(t.id)}
          >
            {t.label}
          </Button>
        ))}
        <span aria-hidden="true" className={styles.divider} />
        <Button
          variant="tool"
          iconOnly
          aria-label="Undo"
          aria-keyshortcuts="Control+Z Meta+Z"
          disabled={!p.canUndo}
          icon={<Icon name="undo" />}
          onClick={p.onUndo}
        />
        <Button
          variant="tool"
          iconOnly
          aria-label="Redo"
          aria-keyshortcuts="Shift+Control+Z Shift+Meta+Z"
          disabled={!p.canRedo}
          icon={<Icon name="redo" />}
          onClick={p.onRedo}
        />
      </div>

      <nav aria-label="Sentences" className={styles.nav}>
        <NavLink href={p.prevHref} label="Previous sentence" icon="prev" primary={false} />
        <Place place={p.place} book={p.book} />
        <NavLink href={p.nextHref} label="Next sentence" icon="next" primary={p.complete} />
      </nav>

      <div
        role="toolbar"
        aria-label="Label the selected word"
        className={`${styles.group} ${styles.labelling}`}
      >
        <fieldset className={styles.segmented}>
          <legend className="visually-hidden">Word type</legend>
          {WORD_TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              lang="ar"
              className={`${styles.segment} m-state m-press`}
              aria-pressed={p.selectedType === t.id}
              disabled={!hasSelection}
              onClick={() => p.onType(t.id)}
            >
              {t.ar}
            </button>
          ))}
        </fieldset>
        <Button
          variant="toolbar"
          aria-expanded={p.roleOpen}
          disabled={!hasSelection}
          onClick={p.onRole}
        >
          Role
          <Icon name="chevronDown" size={16} strokeWidth={2} />
        </Button>
        {/* Notes and Inspector are icon buttons (named for assistive tech) so the bar keeps one row. */}
        <Button
          variant="toolbar"
          iconOnly
          aria-label="Notes"
          aria-pressed={p.notesOpen}
          disabled={!p.notesEnabled}
          title={
            hasSelection && !p.notesEnabled
              ? 'Give the part a type first'
              : 'Notes for the vocab banks'
          }
          icon={<Icon name="notes" />}
          onClick={p.onNotes}
        />
        <Button
          variant="toolbar"
          iconOnly
          aria-label="Inspector"
          aria-pressed={p.inspectorOpen}
          disabled={!p.inspectorEnabled}
          title="Inspector (I): class, attributes, position, relations, advisories, alternatives"
          aria-keyshortcuts="I"
          icon={<Icon name="inspector" />}
          onClick={p.onInspector}
        />
        <Link to="/vocab/isms" className={buttonClass('toolbar', false, styles.vocab)}>
          <Icon name="vocab" />
          Vocab
        </Link>
      </div>
    </header>
  );
}

/** The book and sentence, centred in the bar; with a book it opens the Contents panel. */
function Place({ place, book }: Pick<ToolbarProps, 'place' | 'book'>) {
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  const panel = usePresence(open, reduced ? 0 : DUR.fast);
  const button = useRef<HTMLButtonElement>(null);
  const lines = (
    <>
      <span data-leave="" className={styles.bookTitle}>
        {place.label}
      </span>
      <span data-leave="" className={styles.position}>
        {place.line}
        {book && (
          <Icon
            name="chevronDown"
            size={14}
            strokeWidth={2.25}
            className={styles.chevron}
            style={{ transform: `rotate(${open ? 180 : 0}deg)` }}
          />
        )}
      </span>
    </>
  );
  if (!book) return <div className={styles.navTitle}>{lines}</div>;
  return (
    <>
      <button
        ref={button}
        type="button"
        className={`${styles.navTitle} ${styles.navButton} m-state`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Contents: ${place.label}, ${place.line}`}
        onClick={() => setOpen((o) => !o)}
      >
        {lines}
      </button>
      {panel.mounted && (
        <ContentsPanel
          anchor={button.current}
          slug={book.slug}
          position={book.position}
          state={panel.state}
          onClose={() => {
            setOpen(false);
            button.current?.focus();
          }}
        />
      )}
    </>
  );
}

function NavLink({
  href,
  label,
  icon,
  primary,
}: {
  href: string | null;
  label: string;
  icon: IconName;
  primary: boolean;
}) {
  const go = useGoTo();
  const glyph = <Icon name={icon} size={20} strokeWidth={2} />;
  if (!href) return <Button variant="toolbar" iconOnly aria-label={label} disabled icon={glyph} />;
  return (
    <Link
      to={href}
      aria-label={label}
      data-next-sentence={icon === 'next' ? '' : undefined}
      className={buttonClass(primary ? 'primary' : 'toolbar', true)}
      onClick={(e) => {
        // The old sentence fades out first (Book flow motion, "Go to a sentence").
        if (!isPlainClick(e)) return;
        e.preventDefault();
        go(href);
      }}
    >
      {glyph}
    </Link>
  );
}
