import { type ReactNode, useEffect, useId, useRef } from 'react';
import { Button } from './Button.tsx';
import { Icon } from './Icon.tsx';
import styles from './Modal.module.css';

/**
 * Modal dialog on the native <dialog>: it traps focus, closes on Escape and returns focus to
 * whatever opened it. A click on the backdrop closes it too.
 */
export function Modal({
  title,
  onClose,
  state = 'enter',
  children,
}: {
  title: string;
  onClose: () => void;
  /** Presence state: the dialog and its scrim play their exit before unmounting. */
  state?: 'enter' | 'exit';
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Open on mount. No close() on cleanup: it would fire onClose (and StrictMode runs cleanups in
  // dev); removing the element takes the dialog out of the top layer anyway.
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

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
