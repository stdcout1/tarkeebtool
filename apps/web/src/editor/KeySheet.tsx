import { useTouch } from '../ui/breakpoints.ts';
import { Modal } from '../ui/Modal.tsx';
import styles from './InfoModal.module.css';
import { KeyList, TapList } from './KeyList.tsx';

/**
 * `?`: every key, from the keymap table (A · Vim). On touch (an iPad, a phone with a keyboard)
 * what a finger does comes first, and the keys under "With a keyboard" (mobile §2b.3, phase 5c).
 * On a phone it is a full-height sheet (`ui/Modal`).
 */
export function KeySheet({ onClose, state }: { onClose: () => void; state?: 'enter' | 'exit' }) {
  const touch = useTouch();
  if (!touch) {
    return (
      <Modal title="Keys" onClose={onClose} state={state}>
        <KeyList />
      </Modal>
    );
  }
  return (
    <Modal kicker="Help" title="Taps and keys" onClose={onClose} state={state}>
      <section aria-labelledby="keys-taps">
        <h3 id="keys-taps" className={styles.caption}>
          Taps
        </h3>
        <TapList />
      </section>
      <section aria-labelledby="keys-keyboard">
        <h3 id="keys-keyboard" className={styles.caption}>
          With a keyboard
        </h3>
        <KeyList />
      </section>
    </Modal>
  );
}
