import { useQuery } from '@tanstack/react-query';
import { applyOverlay } from '@tarkeeb/core';
import { type ReactNode, useMemo } from 'react';
import { api } from './api.ts';
import { useAccount } from './auth.ts';

/**
 * Loads the learner's custom terms (spec §12 user overlays) into the registry before any screen
 * draws a menu, and again whenever they change. Offline, the app runs on the built-in registry.
 */
export function UserTerms({ children }: { children: ReactNode }) {
  const terms = useQuery({ queryKey: ['terms'], queryFn: api.terms, retry: false });
  useMemo(() => applyOverlay(terms.data ?? []), [terms.data]);
  if (terms.isPending) return null;
  return children;
}

/**
 * The same on a public page (the Grammar map): a signed-in learner sees their terms too; anyone
 * else, or a server that can't be reached, gets the built-in registry.
 */
export function OptionalTerms({ children }: { children: ReactNode }) {
  const { account, error } = useAccount();
  const terms = useQuery({
    queryKey: ['terms'],
    queryFn: api.terms,
    retry: false,
    enabled: Boolean(account),
  });
  useMemo(() => applyOverlay(account ? (terms.data ?? []) : []), [account, terms.data]);
  if (account === undefined && !error) return null;
  if (account && terms.isPending) return null;
  return children;
}
