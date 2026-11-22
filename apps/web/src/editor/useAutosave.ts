import { useQueryClient } from '@tanstack/react-query';
import type { Analysis } from '@tarkeeb/core';
import { useEffect } from 'react';
import { api } from '../app/api.ts';
import { useDoc, useUi } from './store.ts';

const DELAY_MS = 600;

/** Save the analysis shortly after each edit, and once more when leaving the sentence. */
export function useAutosave(sentenceId: string | null) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!sentenceId) return;
    let saved: Analysis | null = useDoc.getState().analysis;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const flush = () => {
      clearTimeout(timer);
      const graph = useDoc.getState().analysis;
      if (!graph || graph === saved || useDoc.getState().sentenceId !== sentenceId) return;
      const sending = graph;
      const { setSave } = useUi.getState();
      setSave({ state: 'saving' });
      api
        .saveAnalysis(sentenceId, sending)
        .then((res) => {
          saved = sending;
          // A newer edit is waiting for its own save: leave the state to that one.
          if (useDoc.getState().analysis === sending) setSave({ state: 'saved' });
          qc.setQueryData(['analysis', sentenceId], res);
          void qc.invalidateQueries({ queryKey: ['books'] });
        })
        .catch((e: Error) => setSave({ state: 'error', error: e.message }));
    };

    const unsubscribe = useDoc.subscribe((s, prev) => {
      if (s.analysis !== prev.analysis) {
        clearTimeout(timer);
        if (useUi.getState().save.state === 'saved') useUi.getState().setSave({ state: 'idle' });
        timer = setTimeout(flush, DELAY_MS);
      }
    });
    window.addEventListener('beforeunload', flush);
    return () => {
      unsubscribe();
      window.removeEventListener('beforeunload', flush);
      flush();
    };
  }, [sentenceId, qc]);
}
