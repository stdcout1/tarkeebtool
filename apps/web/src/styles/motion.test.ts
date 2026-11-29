import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ADVANCE_PAUSE, cubicBezier, DUR, EASE, STAGGER } from '../ui/motion.ts';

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
  it.each(Object.entries(EASE))('--ease-%s', (name, points) => {
    const css = root.match(new RegExp(`--ease-${name}:\\s*cubic-bezier\\(([^)]*)\\)`))?.[1];
    expect(css?.split(',').map(Number)).toEqual([...points]);
  });
  it('cubicBezier follows the curve', () => {
    const linear = cubicBezier([0, 0, 1, 1]);
    expect(linear(0.3)).toBeCloseTo(0.3, 4);
    const standard = cubicBezier(EASE.standard);
    expect(standard(0)).toBe(0);
    expect(standard(1)).toBe(1);
    // Decelerating: well past halfway at the midpoint, and never going back.
    expect(standard(1 / 3)).toBeGreaterThan(0.5);
    expect(standard(0.5)).toBeGreaterThan(0.8);
    for (let p = 0.05; p < 1; p += 0.05)
      expect(standard(p)).toBeGreaterThanOrEqual(standard(p - 0.05));
  });
  it('reduced motion zeroes every duration', () => {
    const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    for (const n of [...Object.keys(DUR).map((k) => `dur-${k}`), 'stagger', 'advance-pause']) {
      expect(reduced).toMatch(new RegExp(`--${n}: 0ms`));
    }
  });
});
