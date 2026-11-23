import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ADVANCE_PAUSE, DUR, STAGGER } from '../ui/motion.ts';

// Vitest stubs CSS imports, so read the file from disk.
const css = readFileSync(resolve(process.cwd(), 'src/styles/motion.css'), 'utf8');
const root = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')));
const ms = (name: string) => Number(root.match(new RegExp(`--${name}:\\s*(\\d+)ms`))?.[1]);

describe('motion.css mirrors ui/motion.ts', () => {
  it.each(Object.entries(DUR))('--dur-%s', (name, value) => {
    expect(ms(`dur-${name}`)).toBe(value);
  });
  it('stagger and advance pause', () => {
    expect(ms('stagger')).toBe(STAGGER);
    expect(ms('advance-pause')).toBe(ADVANCE_PAUSE);
  });
  it('reduced motion zeroes every duration', () => {
    const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    for (const n of [...Object.keys(DUR).map((k) => `dur-${k}`), 'stagger', 'advance-pause']) {
      expect(reduced).toMatch(new RegExp(`--${n}: 0ms`));
    }
  });
});
