import type { ReactNode } from 'react';
import styles from './Toast.module.css';

/**
 * A short message at the bottom of the screen with one optional action (e.g. Undo).
 * The caller decides when it goes away; it stays in a polite live region so it is announced.
 */
export function Toast({
  children,
  action,
}: {
  children: ReactNode;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div role="status" className={styles.toast}>
      <span>{children}</span>
      {action && (
        <button type="button" className={styles.action} onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </div>
  );
}
