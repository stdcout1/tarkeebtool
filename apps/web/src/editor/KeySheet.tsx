import { Modal } from '../ui/Modal.tsx';
import { KeyList } from './KeyList.tsx';

/** `?`: every key, from the keymap table (A · Vim). */
export function KeySheet({ onClose, state }: { onClose: () => void; state?: 'enter' | 'exit' }) {
  return (
    <Modal title="Keys" onClose={onClose} state={state}>
      <KeyList />
    </Modal>
  );
}
