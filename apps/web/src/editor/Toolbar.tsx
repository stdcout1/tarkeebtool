import { useEffect } from 'react';
import { Link } from 'react-router';
import { Button, buttonClass } from '../ui/Button.tsx';
import { Icon, type IconName } from '../ui/Icon.tsx';
import styles from './Toolbar.module.css';

export type Tool = 'select' | 'split' | 'connect' | 'hidden' | 'phrase' | 'erase';

const TOOLS: { id: Tool; label: string; key: string; icon: IconName }[] = [
  { id: 'select', label: 'Select', key: 'v', icon: 'select' },
  { id: 'split', label: 'Split', key: 's', icon: 'split' },
  { id: 'connect', label: 'Connect', key: 'c', icon: 'connect' },
  { id: 'hidden', label: 'Hidden', key: 'h', icon: 'hidden' },
  { id: 'phrase', label: 'Phrase', key: 'p', icon: 'phrase' },
  { id: 'erase', label: 'Erase', key: 'e', icon: 'erase' },
];

const WORD_TYPES = ['اسم', 'فعل', 'حرف'] as const;

export interface ToolbarProps {
  tool: Tool;
  onTool: (t: Tool) => void;
  bookTitle: string;
  position: number;
  total: number;
  prevHref: string | null;
  nextHref: string | null;
  complete: boolean;
  /** Nothing is selected in read-only mode, so the labelling tools are disabled. */
  hasSelection: boolean;
}

export function Toolbar(p: ToolbarProps) {
  const { onTool } = p;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const t = TOOLS.find((x) => x.key === e.key.toLowerCase());
      if (t) onTool(t.id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onTool]);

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
            onClick={() => onTool(t.id)}
          >
            {t.label}
          </Button>
        ))}
        <span aria-hidden="true" className={styles.divider} />
        <Button variant="tool" iconOnly aria-label="Undo" disabled icon={<Icon name="undo" />} />
        <Button variant="tool" iconOnly aria-label="Redo" disabled icon={<Icon name="redo" />} />
      </div>

      <nav aria-label="Sentences" className={styles.nav}>
        <NavLink href={p.prevHref} label="Previous sentence" icon="prev" primary={false} />
        <div className={styles.navTitle}>
          <span className={styles.bookTitle}>{p.bookTitle}</span>
          <span className={styles.position}>
            Sentence {p.position} of {p.total}
          </span>
        </div>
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
              key={t}
              type="button"
              lang="ar"
              className={styles.segment}
              aria-pressed={false}
              disabled={!p.hasSelection}
            >
              {t}
            </button>
          ))}
        </fieldset>
        <Button variant="toolbar" aria-expanded={false} disabled={!p.hasSelection} icon={null}>
          Role
          <Icon name="chevronDown" size={16} strokeWidth={2} />
        </Button>
        <Button
          variant="toolbar"
          aria-pressed={false}
          disabled={!p.hasSelection}
          icon={<Icon name="notes" />}
        >
          Notes
        </Button>
        <Link to="/vocab/isms" className={buttonClass('toolbar', false, styles.vocab)}>
          <Icon name="vocab" />
          Vocab
        </Link>
      </div>
    </header>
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
  const cls = buttonClass(primary ? 'primary' : 'toolbar', true);
  const glyph = <Icon name={icon} size={20} strokeWidth={2} />;
  if (!href) {
    return <Button variant="toolbar" iconOnly aria-label={label} disabled icon={glyph} />;
  }
  return (
    <Link to={href} aria-label={label} className={cls}>
      {glyph}
    </Link>
  );
}
