import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type BankSlug } from '../app/api.ts';

const UNDO_MS = 6000;

/**
 * Remove with Undo: the entry disappears at once, but the DELETE is only sent when the Undo
 * message runs out, another entry is removed, or the page is left. The server delete also clears
 * notes from saved analyses, so holding it back means Undo never has to restore anything.
 */
export function useDeferredRemove(bank: BankSlug) {
  const qc = useQueryClient();
  const [pending, setPending] = useState<{ id: string; title: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const waiting = useRef<string | null>(null);

  const commit = useCallback(() => {
    clearTimeout(timer.current);
    const id = waiting.current;
    waiting.current = null;
    setPending(null);
    if (!id) return;
    api
      .deleteVocab(bank, id)
      .catch((e: Error) => setError(`Could not remove the entry: ${e.message}`))
      .finally(() => {
        void qc.invalidateQueries({ queryKey: ['vocab'] });
        void qc.invalidateQueries({ queryKey: ['analysis'] });
      });
  }, [bank, qc]);

  const remove = useCallback(
    (id: string, title: string) => {
      commit();
      setError(null);
      waiting.current = id;
      setPending({ id, title });
      timer.current = setTimeout(commit, UNDO_MS);
    },
    [commit],
  );

  const undo = useCallback(() => {
    clearTimeout(timer.current);
    waiting.current = null;
    setPending(null);
  }, []);

  // Leaving the bank (tab switch, back to the editor, closing the tab) sends the delete.
  useEffect(() => {
    window.addEventListener('pagehide', commit);
    return () => {
      window.removeEventListener('pagehide', commit);
      commit();
    };
  }, [commit]);

  return { pending, error, remove, undo, dismissError: () => setError(null) };
}
