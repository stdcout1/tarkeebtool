import { type CSSProperties, useEffect, useState } from 'react';

// Mirrors styles/motion.css (docs/HANDOFF-labelling-flow.md §5c). motion.test.ts parses
// motion.css and fails if these drift. Never write a duration anywhere else.
export const DUR = { instant: 50, fast: 100, normal: 200, moderate: 300 } as const;
export const STAGGER = 30;
export const STAGGER_CAP = 4;
export const ADVANCE_PAUSE = 80;
export const TOAST_HOLD = 5000;

const QUERY = '(prefers-reduced-motion: reduce)';
const media = () => (typeof matchMedia === 'function' ? matchMedia(QUERY) : null);

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => media()?.matches ?? false);
  useEffect(() => {
    const m = media();
    if (!m) return;
    const on = () => setReduced(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return reduced;
}

/** Reduced motion right now, for code outside React (timers in the label flow). */
export const prefersReducedMotion = () => media()?.matches ?? false;

/** Keeps an element mounted through its exit animation. Interruptible: reopening during the exit
 * cancels the unmount and goes back to "enter". `exitMs` 0 unmounts at once. */
export function usePresence(open: boolean, exitMs: number) {
  const [mounted, setMounted] = useState(open);
  const [state, setState] = useState<'enter' | 'exit'>('enter');
  useEffect(() => {
    if (open) {
      setMounted(true);
      setState('enter');
      return;
    }
    if (exitMs <= 0) {
      setMounted(false);
      return;
    }
    setState('exit');
    const t = window.setTimeout(() => setMounted(false), exitMs);
    return () => window.clearTimeout(t);
  }, [open, exitMs]);
  return { mounted, state };
}

/** `--i` for a staggered child (motion.css caps the delay at STAGGER_CAP steps). */
export const staggerIndex = (i: number) => ({ '--i': i }) as CSSProperties;
