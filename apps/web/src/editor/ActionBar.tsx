import { Icon } from '../ui/Icon.tsx';
import styles from './ActionBar.module.css';
import { ariaKeys, type KeyId } from './keymap.ts';
import { TOOLS, type Tool } from './Toolbar.tsx';

/** The toolbar's one-shot verbs, without Select: on a phone, Esc's job is Cancel on the chip. */
const VERBS = TOOLS.filter((t) => t.id !== 'select');

export interface ActionBarProps {
  /** A one-shot tool waiting for its click (Select otherwise). */
  tool: Tool;
  /** A relate source is marked: Relate shows pressed. */
  relating: boolean;
  /** Words are being picked for a group: Group shows pressed. */
  picking: boolean;
  onTool: (t: Tool) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  /** Slid away under a menu (mobile §5 row 49). The rail, on its side, never hides. */
  hidden: boolean;
  /** On its side: a rail at the right edge instead of a bar at the bottom (mobile §3d). */
  rail: boolean;
}

/**
 * The phone's action bar (docs/HANDOFF-mobile.md §3a): the toolbar's verbs in thumb reach, at the
 * bottom of a compact screen or as a rail at the right edge of a phone on its side. Each is the same
 * one-shot verb as on the toolbar; a tool waiting for its tap is pressed.
 */
export function ActionBar(p: ActionBarProps) {
  const hidden = p.hidden && !p.rail;
  const pressed = (t: Tool) =>
    t === 'group'
      ? p.picking || p.tool === 'group'
      : p.tool === t || (t === 'relate' && p.relating);
  return (
    <div
      role="toolbar"
      aria-label="Analysis tools"
      aria-orientation={p.rail ? 'vertical' : 'horizontal'}
      data-hidden={hidden || undefined}
      data-action-bar=""
      inert={hidden}
      className={styles.bar}
    >
      {VERBS.map((t) => (
        <button
          key={t.id}
          type="button"
          className={`${styles.action} m-state m-press`}
          aria-pressed={pressed(t.id)}
          aria-keyshortcuts={t.keys.length === 1 ? ariaKeys(t.keys[0] as KeyId) : undefined}
          onClick={() => p.onTool(t.id)}
        >
          <Icon name={t.icon} size={20} />
          <span className={styles.label}>{t.label}</span>
        </button>
      ))}
      <button
        type="button"
        className={`${styles.action} m-state m-press`}
        aria-keyshortcuts={ariaKeys('undo')}
        disabled={!p.canUndo}
        onClick={p.onUndo}
      >
        <Icon name="undo" size={20} />
        <span className={styles.label}>Undo</span>
      </button>
      <button
        type="button"
        className={`${styles.action} m-state m-press`}
        aria-keyshortcuts={ariaKeys('redo')}
        disabled={!p.canRedo}
        onClick={p.onRedo}
      >
        <Icon name="redo" size={20} />
        <span className={styles.label}>Redo</span>
      </button>
    </div>
  );
}
