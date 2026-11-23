import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';
import { EditorPage } from '../editor/EditorPage.tsx';
import { FixturePreview } from '../editor/FixturePreview.tsx';
import { VocabPage } from '../vocab/VocabPage.tsx';
import { RootRedirect } from './RootRedirect.tsx';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

const router = createBrowserRouter([
  { path: '/', element: <RootRedirect /> },
  { path: '/books/:bookSlug/:position', element: <EditorPage /> },
  { path: '/vocab', element: <Navigate replace to="/vocab/isms" /> },
  { path: '/vocab/:bank', element: <VocabPage /> },
  { path: '/preview/sample-1', element: <FixturePreview key="complete" mode="complete" /> },
  { path: '/preview/blank', element: <FixturePreview key="blank" mode="blank" /> },
  { path: '/preview/split', element: <FixturePreview key="split" mode="split" /> },
]);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
