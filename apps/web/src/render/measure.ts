import type { Measure } from '@tarkeeb/core';
import { useEffect, useState } from 'react';

/** Font specs for the diagram text, matching the type-scale tokens. */
const SPECS = {
  sentence: '--ar-sentence',
  typeChip: '--ar-label',
  roleChip: '--ar-chip',
  label: '--ar-label',
} as const;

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
export async function loadMeasure(): Promise<Measure | null> {
  const root = getComputedStyle(document.documentElement);
  const fonts = {
    sentence: fontFor(SPECS.sentence, root),
    typeChip: fontFor(SPECS.typeChip, root),
    roleChip: fontFor(SPECS.roleChip, root),
    label: fontFor(SPECS.label, root, true),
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

/** loadMeasure as a hook: null until the fonts have loaded. */
export function useMeasure(): Measure | null {
  const [measure, setMeasure] = useState<Measure | null>(null);
  useEffect(() => {
    let cancelled = false;
    void loadMeasure().then((m) => {
      if (!cancelled && m) setMeasure(m);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return measure;
}
