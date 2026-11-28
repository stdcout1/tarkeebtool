import type { Geometry, Measure } from '@tarkeeb/core';
import { useEffect, useMemo, useState } from 'react';

type Size = Geometry['name'];

/** Font specs for the diagram text, matching the type-scale tokens, per geometry set. Class chips
 * and group labels stay at 16 px (the Arabic minimum) in both. */
const SPECS: Record<Size, Record<keyof Measure, string>> = {
  standard: {
    sentence: '--ar-sentence',
    typeChip: '--ar-label',
    roleChip: '--ar-chip',
    label: '--ar-label',
  },
  compact: {
    sentence: '--ar-sentence-compact',
    typeChip: '--ar-label',
    roleChip: '--ar-chip-compact',
    label: '--ar-label',
  },
};

function fontFor(token: string, root: CSSStyleDeclaration, bold = false): string {
  // Token is a CSS `font` shorthand ("400 40px/56px var(--font-ar)"); canvas needs it resolved.
  const family = root.getPropertyValue('--font-ar').trim();
  const shorthand = root
    .getPropertyValue(token)
    .trim()
    .replace(/var\(--font-ar\)/, family);
  const [weight, sizeLine] = shorthand.split(/\s+/);
  const size = sizeLine?.split('/')[0];
  return `${bold ? 700 : weight} ${size} ${family}`;
}

/** Canvas-based text measurement, once the Arabic fonts have loaded (null without a canvas). */
export async function loadMeasure(size: Size = 'standard'): Promise<Measure | null> {
  const root = getComputedStyle(document.documentElement);
  const spec = SPECS[size];
  const fonts = {
    sentence: fontFor(spec.sentence, root),
    typeChip: fontFor(spec.typeChip, root),
    roleChip: fontFor(spec.roleChip, root),
    label: fontFor(spec.label, root, true),
  };
  const sample = 'ذَهَبْتُ مِنَ';
  await Promise.all(Object.values(fonts).map((f) => document.fonts.load(f, sample)));
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return null;
  const cache = new Map<string, number>();
  const m = (font: string) => (text: string) => {
    const key = `${font}|${text}`;
    let w = cache.get(key);
    if (w === undefined) {
      ctx.font = font;
      ctx.direction = 'rtl';
      w = ctx.measureText(text).width;
      cache.set(key, w);
    }
    return w;
  };
  return {
    sentence: m(fonts.sentence),
    typeChip: m(fonts.typeChip),
    roleChip: m(fonts.roleChip),
    label: m(fonts.label),
  };
}

const SIZES: readonly Size[] = ['standard', 'compact'];
const loading: Partial<Record<Size, Promise<Measure | null>>> = {};
const loaded: Partial<Record<Size, Measure>> = {};
/** One measurer per size for the page's life: the tokens and fonts don't change. */
const cached = (size: Size) => {
  loading[size] ??= loadMeasure(size).then((m) => {
    if (m) loaded[size] = m;
    return m;
  });
  return loading[size];
};

/**
 * loadMeasure as a hook: null until the fonts for `size` have loaded. Both sizes load at once, so
 * when the screen crosses a breakpoint the other size is ready in the same render: the drawing
 * never sits a moment in the wrong geometry.
 */
export function useMeasure(size: Size = 'standard'): { measure: Measure; size: Size } | null {
  // The next sentence's diagram draws at once with the measurers the last one loaded.
  const [ready, setReady] = useState<Partial<Record<Size, Measure>>>(() => ({ ...loaded }));
  useEffect(() => {
    let cancelled = false;
    for (const s of SIZES)
      void cached(s).then((m) => {
        if (!cancelled && m) setReady((r) => (r[s] === m ? r : { ...r, [s]: m }));
      });
    return () => {
      cancelled = true;
    };
  }, []);
  const measure = ready[size];
  return useMemo(() => (measure ? { measure, size } : null), [measure, size]);
}
