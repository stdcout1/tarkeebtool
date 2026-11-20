import { useQuery } from '@tanstack/react-query';
import { newAnalysis } from '@tarkeeb/core';
import { useMemo } from 'react';
import { useParams } from 'react-router';
import { api } from '../app/api.ts';
import shell from '../app/Shell.module.css';
import { EditorView } from './EditorView.tsx';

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
  });

  const text = sentence.data?.sentence.text;
  const graph = useMemo(
    () => analysis.data?.graph ?? (text ? newAnalysis(text) : null),
    [analysis.data, text],
  );

  const error = sentence.error ?? analysis.error;
  if (error) return <p className={shell.message}>Could not load this sentence: {error.message}</p>;
  if (!sentence.data || !graph || analysis.isPending) {
    return <p className={shell.message}>Loading…</p>;
  }

  const { book, total } = sentence.data;
  const href = (n: number) => `/books/${book.slug}/${n}`;
  return (
    <EditorView
      analysis={graph}
      bookTitle={book.title}
      position={position}
      total={total}
      prevHref={position > 1 ? href(position - 1) : null}
      nextHref={position < total ? href(position + 1) : null}
    />
  );
}
