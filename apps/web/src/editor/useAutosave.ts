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
      api
        .saveAnalysis(sentenceId, sending)
        .then((res) => {
          saved = sending;
          useUi.getState().setSaveError(null);
          qc.setQueryData(['analysis', sentenceId], res);
          void qc.invalidateQueries({ queryKey: ['books'] });
        })
        .catch((e: Error) => useUi.getState().setSaveError(e.message));
    };

    const unsubscribe = useDoc.subscribe((s, prev) => {
      if (s.analysis !== prev.analysis) {
        clearTimeout(timer);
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
