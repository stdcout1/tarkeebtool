import type { Mode } from './keymap.ts';
import styles from './ModePill.module.css';

/**
 * The cursor's mode, in the card header (A · Vim): NORMAL · VISUAL (2) · RELATE ذَهَبْ → ? · FILL
 * مجرور · HINTS. A status region, so a mode change is announced; colour is never the only signal
 * (the word names the mode).
 */
export function ModePill({
  mode,
  count = 0,
  source,
  slot,
}: {
  mode: Mode;
  /** Visual: how many nodes are selected. */
  count?: number;
  /** Relate: the source's text. */
  source?: string | null;
  /** Fill: the slot's role. */
  slot?: string | null;
}) {
  return (
    <span role="status" className={`${styles.pill} m-state`} data-mode={mode}>
      <span className={styles.name}>{mode.toUpperCase()}</span>
      {mode === 'visual' && <span className={styles.extra}>({count})</span>}
      {mode === 'relate' && (
        <span className={styles.extra}>
          {source && (
            <bdi lang="ar" className={styles.ar}>
              {source}
            </bdi>
          )}{' '}
          → ?
        </span>
      )}
      {mode === 'fill' && slot && (
        <bdi lang="ar" className={styles.ar}>
          {slot}
        </bdi>
      )}
    </span>
  );
}
