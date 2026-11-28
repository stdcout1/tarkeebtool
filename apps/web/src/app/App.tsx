import { QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useEffect } from 'react';
import {
  createBrowserRouter,
  Navigate,
  Outlet,
  RouterProvider,
  ScrollRestoration,
} from 'react-router';
import { EditorPage } from '../editor/EditorPage.tsx';
import { ExamplePreview, FixturePreview } from '../editor/FixturePreview.tsx';
import { LibraryPage } from '../library/LibraryPage.tsx';
import { TermsPage } from '../terms/TermsPage.tsx';
import { Button } from '../ui/Button.tsx';
import { VocabPage } from '../vocab/VocabPage.tsx';
import { WhatsNewPage } from '../whats-new/WhatsNewPage.tsx';
import { whenSignedOut } from './api.ts';
import { signedOut, useAccount } from './auth.ts';
import { queryClient } from './queryClient.ts';
import shell from './Shell.module.css';
import { SignInPage } from './SignInPage.tsx';
import { UserTerms } from './terms.tsx';

const router = createBrowserRouter([
  {
    // A new page opens at its top (the Library is long); Back restores where you were.
    element: (
      <>
        <ScrollRestoration />
        <Outlet />
      </>
    ),
    children: [
      // Public: the grammar is the same for everyone (a signed-in learner's terms join it).
      {
        path: '/grammar/*',
        // Nothing to show while its code loads on a first visit straight to /grammar.
        HydrateFallback: () => null,
        lazy: async () => ({
          Component: (await import('../grammar/GrammarRoute.tsx')).GrammarRoute,
        }),
      },
      {
        element: (
          <SignedIn>
            <UserTerms>
              <Outlet />
            </UserTerms>
          </SignedIn>
        ),
        children: [
          { path: '/', element: <LibraryPage /> },
          { path: '/books/:bookSlug/:position', element: <EditorPage /> },
          { path: '/vocab', element: <Navigate replace to="/vocab/isms" /> },
          { path: '/vocab/:bank', element: <VocabPage /> },
          { path: '/terms', element: <TermsPage /> },
          { path: '/whats-new', element: <WhatsNewPage /> },
          { path: '/preview/examples/:name', element: <ExamplePreview /> },
          { path: '/preview/blank', element: <FixturePreview key="blank" mode="blank" /> },
          { path: '/preview/split', element: <FixturePreview key="split" mode="split" /> },
        ],
      },
    ],
  },
]);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}

/**
 * Every screen shows one learner's work, so nothing renders until we know who is signed in; with
 * no one, any address shows the sign-in form and opens once they sign in. A 401 later (the
 * session ran out, or they signed out in another tab) brings the form back.
 */
function SignedIn({ children }: { children: ReactNode }) {
  const { account, error, retry } = useAccount();
  useEffect(() => whenSignedOut(signedOut), []);
  if (error)
    return (
      <p className={shell.message}>
        Could not reach the server: {error.message}{' '}
        <Button variant="text" onClick={() => void retry()}>
          Try again
        </Button>
      </p>
    );
  if (account === undefined) return null;
  if (account === null) return <SignInPage />;
  return children;
}
