import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { DUR, useReducedMotion } from '../ui/motion.ts';

const root = () => document.documentElement;

/** The new sentence is on screen: stop fading the old one (EditorPage calls this when ready). */
export function arrived() {
  delete root().dataset.leaving;
}

/**
 * Go to another sentence the way the book flow draws it: the card and the toolbar's place fade
 * out (100ms, exit), then the new sentence fades in. With reduced motion it goes at once.
 */
export function useGoTo() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  return useCallback(
    (href: string) => {
      if (reduced) {
        navigate(href);
        return;
      }
      root().dataset.leaving = '';
      window.setTimeout(() => {
        navigate(href);
        // In case the page that opens is not the editor (it clears the mark itself).
        window.setTimeout(arrived, DUR.moderate);
      }, DUR.fast);
    },
    [navigate, reduced],
  );
}

/** A plain left click (no modifier keys): the ones we may animate instead of following at once. */
export const isPlainClick = (e: {
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
