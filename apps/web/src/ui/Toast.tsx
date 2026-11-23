import type { ReactNode } from 'react';
import styles from './Toast.module.css';

/**
 * A short message at the bottom of the screen with one optional action (e.g. Undo). The caller
 * decides when it goes away (`state` from usePresence plays the exit). `onHold` reports hover and
 * focus so the caller can pause its timer while the learner is reading or reaching for Undo.
 */
export function Toast({
  children,
  action,
  state = 'enter',
  onHold,
}: {
  children: ReactNode;
  action?: { label: string; onClick: () => void };
  state?: 'enter' | 'exit';
  onHold?: (held: boolean) => void;
}) {
  return (
    <div
      role="status"
      data-motion="toast"
      data-state={state}
      className={styles.toast}
      onPointerEnter={() => onHold?.(true)}
      onPointerLeave={() => onHold?.(false)}
      onFocus={() => onHold?.(true)}
      onBlur={() => onHold?.(false)}
    >
      <span>{children}</span>
      {action && (
        <button type="button" className={`${styles.action} m-press`} onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </div>
  );
}
