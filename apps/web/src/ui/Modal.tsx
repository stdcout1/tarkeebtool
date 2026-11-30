import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Button } from './Button.tsx';
import { usePhone, useRail } from './breakpoints.ts';
import { Icon } from './Icon.tsx';
import styles from './Modal.module.css';
import { Sheet, SheetHead, SheetScroll, sheetPanel } from './Sheet.tsx';

export interface ModalProps {
  title: string;
  /** A caption over the title in a phone's sheet ("Help"). */
  kicker?: string;
  onClose: () => void;
  /** Presence state: the dialog and its scrim play their exit before unmounting. */
  state?: 'enter' | 'exit';
  children: ReactNode;
}

/**
 * Modal dialog on the native <dialog>: it traps focus, closes on Escape and returns focus to
 * whatever opened it (once its exit has played). A click on the backdrop closes it too.
 * `aria-modal`: the editor's single-key shortcuts never fire while one is open.
 *
 * On a phone it is a full-height modal sheet instead (docs/HANDOFF-mobile.md §2b.1, phase 5c), as
 * Contents, the inspector and notes are: one column, closed by ×, a drag down, the phone's Back
 * (a <dialog> would let Back leave the page), Esc or the scrim; docked beside the rail on its side.
 */
export function Modal(p: ModalProps) {
  return usePhone() ? <SheetModal {...p} /> : <DialogModal {...p} />;
}

/** Whatever had focus before it opened gets it back once it is gone, unless something took it. */
function useGiveBack() {
  const [opener] = useState(() => document.activeElement);
  useEffect(
    () => () => {
      requestAnimationFrame(() => {
        const a = document.activeElement;
        if ((!a || a === document.body) && opener instanceof HTMLElement && opener.isConnected) {
          opener.focus();
        }
      });
    },
    [opener],
  );
}

function DialogModal({ title, onClose, state = 'enter', children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Open on mount. No close() on cleanup: it would fire onClose (and StrictMode runs cleanups in
  // dev); removing the element takes the dialog out of the top layer anyway.
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  // The page is inert until the dialog (playing its exit) is gone: focus returns to the opener
  // then, unless something else has taken it meanwhile. (The opener is read while rendering,
  // before showModal moves focus.)
  useGiveBack();

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: a backdrop click is a mouse extra; Escape closes the native dialog.
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-modal="true"
      data-motion="modal"
      data-state={state}
      className={styles.modal}
      onClose={onClose}
      // Escape: let the exit play instead of the browser closing the dialog at once.
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <Button
          variant="ghost"
          iconOnly
          aria-label="Close"
          icon={<Icon name="close" />}
          onClick={onClose}
        />
      </div>
      <div className={styles.body}>{children}</div>
    </dialog>
  );
}

function SheetModal({ title, kicker, onClose, state = 'enter', children }: ModalProps) {
  const rail = useRail();
  useGiveBack();
  return (
    <Sheet modal full side={rail} state={state} label={title} onDismiss={onClose}>
      <div className={sheetPanel}>
        <SheetHead kicker={kicker} heading={title} onClose={onClose} />
        <SheetScroll label={title}>{children}</SheetScroll>
      </div>
    </Sheet>
  );
}
