import { useQueryClient } from '@tanstack/react-query';
import type { AnalysisDoc } from '@tarkeeb/core';
import { useEffect } from 'react';
import { api } from '../app/api.ts';
import { useDoc, useUi } from './store.ts';

const DELAY_MS = 600;

/** Save the analysis shortly after each edit, and once more when leaving the sentence. */
export function useAutosave(sentenceId: string | null) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!sentenceId) return;
    let saved: AnalysisDoc | null = useDoc.getState().doc;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const flush = () => {
      clearTimeout(timer);
      const { doc: graph, unsaved } = useDoc.getState();
      if (!graph || (graph === saved && !unsaved.length)) return;
      if (useDoc.getState().sentenceId !== sentenceId) return;
      const sending = graph;
      // The document and the new entries of its edit history (spec §13.1), in one request.
      const log = [...unsaved];
      const { setSave } = useUi.getState();
      setSave({ state: 'saving' });
      api
        .saveAnalysis(sentenceId, sending, log)
        .then((res) => {
          saved = sending;
          const last = log.at(-1);
          if (last) useDoc.getState().markSaved(last.seq);
          // A newer edit is waiting for its own save: leave the state to that one.
          if (useDoc.getState().doc === sending) setSave({ state: 'saved' });
          qc.setQueryData(['analysis', sentenceId], res);
          void qc.invalidateQueries({ queryKey: ['books'] });
          void qc.invalidateQueries({ queryKey: ['role-usage'] });
        })
        .catch((e: Error) => setSave({ state: 'error', error: e.message }));
    };

    const unsubscribe = useDoc.subscribe((s, prev) => {
      if (s.doc !== prev.doc) {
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
