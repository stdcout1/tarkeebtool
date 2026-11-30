import { useSyncExternalStore } from 'react';

/**
 * The only media queries the app uses (docs/mobile-plan.md). Layout follows the width (`compact`,
 * and `short` for a phone on its side); touch behaviour follows the input (`touch`, `hover`), so
 * an iPad gets the touch rules with the wide layout.
 *
 * CSS can't read a custom property inside a media query, so stylesheets write these out;
 * `breakpoints.test.ts` fails if any `@media` uses a feature that isn't listed here.
 */
export const MEDIA = {
  /** Phones in portrait: the compact layout. */
  compact: '(width < 640px)',
  /** Phones on their side: too short for the wide layout's chrome. */
  short: '(height < 500px)',
  /** A finger: no key hints, search fields focused only on a tap, long-press to drag. */
  touch: '(pointer: coarse)',
  /** A pointer that hovers. Hover styles live only under this (a tap would leave them stuck). */
  hover: '(hover: hover)',
  reducedMotion: '(prefers-reduced-motion: reduce)',
} as const;

const list = (query: string) => (typeof matchMedia === 'function' ? matchMedia(query) : null);

/** Whether `query` matches now; re-renders when it changes. False where there is no matchMedia. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const m = list(query);
      m?.addEventListener('change', onChange);
      return () => m?.removeEventListener('change', onChange);
    },
    () => list(query)?.matches ?? false,
    () => false,
  );
}

export const useCompact = () => useMedia(MEDIA.compact);
export const useShort = () => useMedia(MEDIA.short);
export const useTouch = () => useMedia(MEDIA.touch);

/**
 * The phone chrome (app bar, action bar, ⋯ menu, picking chip): a compact screen, or a short one
 * with a finger. A short desktop window with a mouse keeps the toolbar (docs/decisions.md, "Phones
 * and touch"). Stylesheets write it out as `@media (width < 640px), (height < 500px) and (pointer:
 * coarse)`.
 */
export function usePhone(): boolean {
  const compact = useCompact();
  return useRail() || compact;
}

/** A phone on its side (short, with a finger): the action bar is a rail at the right edge. In CSS:
 * `@media (height < 500px) and (pointer: coarse)`. */
export function useRail(): boolean {
  const short = useShort();
  const touch = useTouch();
  return short && touch;
}
