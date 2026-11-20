import type { Analysis, AnalysisStatus } from '@tarkeeb/core';

export interface BookSummary {
  id: string;
  slug: string;
  title: string;
  titleAr: string | null;
  sentenceCount: number;
  firstUnfinished: number | null;
}

export interface SentenceResponse {
  book: { id: string; slug: string; title: string; titleAr: string | null };
  sentence: { id: string; position: number; text: string; reference: string | null };
  total: number;
}

export interface AnalysisResponse {
  sentenceId: string;
  status: AnalysisStatus;
  graph: Analysis | null;
  updatedAt: string | null;
}

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`/api${path}`);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new ApiError(res.status, body?.error ?? res.statusText);
  }
  return (await res.json()) as T;
}

export const api = {
  books: () => get<BookSummary[]>('/books'),
  sentence: (slug: string, position: number) =>
    get<SentenceResponse>(`/books/${encodeURIComponent(slug)}/sentences/${position}`),
  analysis: (sentenceId: string) => get<AnalysisResponse>(`/analyses/${sentenceId}`),
};
