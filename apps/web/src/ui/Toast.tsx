import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import styles from './Toast.module.css';

/**
 * A short message at the bottom of the screen with one optional action (e.g. Undo). The caller
 * decides when it goes away (`state` from usePresence plays the exit). `onHold` reports hover and
 * focus so the caller can pause its timer while the learner is reading or reaching for Undo. It
 * stays above the phone's keyboard (§4j). `place`: the phone editor's toast (mobile §3a), 8 px
 * above the action bar (`bar`) or the picking chip (`chip`), under the app bar while a sheet is up.
 * Portalled to the body: a modal sheet makes the app behind it inert, and the toast must still be
 * read out and reachable over it.
 */
export function Toast({
  children,
  action,
  state = 'enter',
  place,
  onHold,
}: {
  children: ReactNode;
  action?: { label: string; onClick: () => void };
  state?: 'enter' | 'exit';
  place?: 'bar' | 'chip';
  onHold?: (held: boolean) => void;
}) {
  return createPortal(
    <div
      role="status"
      data-motion="toast"
      data-state={state}
      data-place={place}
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
    </div>,
    document.body,
  );
}
