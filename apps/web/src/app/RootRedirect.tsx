import { useQuery } from '@tanstack/react-query';
import { Navigate } from 'react-router';
import { api } from './api.ts';
import shell from './Shell.module.css';

/** The sample text (user, 2026-11-25): seeded from research/books when that private copy exists. */
const SAMPLE_BOOK = 'qisas-1-ibrahim';

/** `/` → the sample book's (else the first book's) first unfinished sentence. */
export function RootRedirect() {
  const books = useQuery({ queryKey: ['books'], queryFn: api.books });
  if (books.error)
    return <p className={shell.message}>Could not load books: {books.error.message}</p>;
  if (!books.data) return <p className={shell.message}>Loading…</p>;
  const book = books.data.find((b) => b.slug === SAMPLE_BOOK) ?? books.data[0];
  if (!book) return <p className={shell.message}>No books yet. Run `npm run db:seed`.</p>;
  return <Navigate replace to={`/books/${book.slug}/${book.firstUnfinished ?? 1}`} />;
}
