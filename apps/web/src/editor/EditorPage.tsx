import { useQuery } from '@tanstack/react-query';
import { checkSchema, newDoc } from '@tarkeeb/core';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { api } from '../app/api.ts';
import { rememberSentence } from '../app/lastSentence.ts';
import shell from '../app/Shell.module.css';
import { EditorView } from './EditorView.tsx';
import { resetFlow } from './label/runtime.ts';
import { loadDoc, useDoc, useUi } from './store.ts';
import { useAutosave } from './useAutosave.ts';

export function EditorPage() {
  const { bookSlug = '', position: raw = '1' } = useParams();
  const position = Number(raw);

  const sentence = useQuery({
    queryKey: ['sentence', bookSlug, position],
    queryFn: () => api.sentence(bookSlug, position),
  });
  const sentenceId = sentence.data?.sentence.id;
  const analysis = useQuery({
    queryKey: ['analysis', sentenceId],
    queryFn: () => api.analysis(sentenceId as string),
    enabled: sentenceId !== undefined,
    staleTime: Number.POSITIVE_INFINITY,
  });

  // Load the sentence into the editor once per sentence.
  const [loaded, setLoaded] = useState<string | null>(null);
  const text = sentence.data?.sentence.text;
  useEffect(() => {
    if (!sentenceId || !text || !analysis.data || loaded === sentenceId) return;
    const stored = analysis.data.doc;
    loadDoc(
      sentenceId,
      stored && checkSchema(stored).length === 0 ? stored : newDoc(text),
      analysis.data.vocab ?? {},
      // A fresh document starts a fresh history.
      stored && checkSchema(stored).length === 0
        ? { history: analysis.data.history, lastSeq: analysis.data.lastSeq }
        : { lastSeq: analysis.data.lastSeq },
      analysis.data.notes ?? {},
    );
    useUi.getState().reset();
    resetFlow();
    setLoaded(sentenceId);
  }, [sentenceId, text, analysis.data, loaded]);

  useAutosave(loaded);
  const ready =
    loaded !== null && loaded === sentenceId && useDoc.getState().sentenceId === sentenceId;

  const book = sentence.data?.book;
  useEffect(() => {
    if (book && ready)
      rememberSentence({
        href: `/books/${book.slug}/${position}`,
        position,
        bookTitle: book.title,
      });
  }, [book, position, ready]);

  const error = sentence.error ?? analysis.error;
  if (error) return <p className={shell.message}>Could not load this sentence: {error.message}</p>;
  if (!sentence.data || !ready || !book) return <p className={shell.message}>Loading…</p>;

  const href = (n: number) => `/books/${book.slug}/${n}`;
  return (
    <EditorView
      bookTitle={book.title}
      position={position}
      total={sentence.data.total}
      prevHref={position > 1 ? href(position - 1) : null}
      nextHref={position < sentence.data.total ? href(position + 1) : null}
    />
  );
}
