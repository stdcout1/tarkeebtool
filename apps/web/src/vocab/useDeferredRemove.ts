import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, type BankSlug } from '../app/api.ts';
import { TOAST_HOLD } from '../ui/motion.ts';

/**
 * Remove with Undo: the entry disappears at once, but the DELETE is only sent when the Undo
 * message runs out (5 s, paused while it is hovered or focused), another entry is removed, or the
 * page is left. The server delete also clears
 * notes from saved analyses, so holding it back means Undo never has to restore anything.
 */
export function useDeferredRemove(bank: BankSlug) {
  const qc = useQueryClient();
  const [pending, setPending] = useState<{ id: string; title: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const waiting = useRef<string | null>(null);
  const left = useRef(TOAST_HOLD);
  const since = useRef(0);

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
      left.current = TOAST_HOLD;
      since.current = Date.now();
      timer.current = setTimeout(commit, TOAST_HOLD);
    },
    [commit],
  );

  const undo = useCallback(() => {
    clearTimeout(timer.current);
    waiting.current = null;
    setPending(null);
  }, []);

  /** Hover or focus on the message pauses the countdown; leaving it resumes what was left. */
  const hold = useCallback(
    (held: boolean) => {
      if (!waiting.current) return;
      clearTimeout(timer.current);
      if (held) left.current -= Date.now() - since.current;
      else {
        since.current = Date.now();
        timer.current = setTimeout(commit, Math.max(0, left.current));
      }
    },
    [commit],
  );

  // Leaving the bank (tab switch, back to the editor, closing the tab) sends the delete.
  useEffect(() => {
    window.addEventListener('pagehide', commit);
    return () => {
      window.removeEventListener('pagehide', commit);
      commit();
    };
  }, [commit]);

  return { pending, error, remove, undo, hold, dismissError: () => setError(null) };
}
