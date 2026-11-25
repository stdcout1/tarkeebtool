import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { applyOverlay } from '@tarkeeb/core';
import { type ReactNode, useMemo } from 'react';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';
import { EditorPage } from '../editor/EditorPage.tsx';
import { ExamplePreview, FixturePreview } from '../editor/FixturePreview.tsx';
import { TermsPage } from '../terms/TermsPage.tsx';
import { VocabPage } from '../vocab/VocabPage.tsx';
import { api } from './api.ts';
import { RootRedirect } from './RootRedirect.tsx';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

const router = createBrowserRouter([
  { path: '/', element: <RootRedirect /> },
  { path: '/books/:bookSlug/:position', element: <EditorPage /> },
  { path: '/vocab', element: <Navigate replace to="/vocab/isms" /> },
  { path: '/vocab/:bank', element: <VocabPage /> },
  { path: '/terms', element: <TermsPage /> },
  { path: '/preview/examples/:name', element: <ExamplePreview /> },
  { path: '/preview/blank', element: <FixturePreview key="blank" mode="blank" /> },
  { path: '/preview/split', element: <FixturePreview key="split" mode="split" /> },
]);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <UserTerms>
        <RouterProvider router={router} />
      </UserTerms>
    </QueryClientProvider>
  );
}

/**
 * Loads the learner's custom terms (spec §12 user overlays) into the registry before any screen
 * draws a menu, and again whenever they change. Offline, the app runs on the built-in registry.
 */
function UserTerms({ children }: { children: ReactNode }) {
  const terms = useQuery({ queryKey: ['terms'], queryFn: api.terms, retry: false });
  useMemo(() => applyOverlay(terms.data ?? []), [terms.data]);
  if (terms.isPending) return null;
  return children;
}
