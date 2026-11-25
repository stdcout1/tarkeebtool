import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { caseColours, gold, highlight, ink } from '@tarkeeb/core';
import { describe, expect, it } from 'vitest';

// Vitest stubs CSS imports, so read the file itself (tests run from apps/web).
const css = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8');
const value = (name: string) =>
  new RegExp(`--${name}:\\s*([^;]+);`).exec(css)?.[1]?.trim().toUpperCase();

describe('tokens.css mirrors core/colour/tokens.ts', () => {
  it('gold ramp and ink', () => {
    for (const [step, hex] of Object.entries(gold)) expect(value(`gold-${step}`)).toBe(hex);
    expect(value('ink')).toBe(ink);
    expect(value('highlight')).toBe(highlight);
  });

  it('case colours', () => {
    for (const [c, v] of Object.entries(caseColours)) {
      expect(value(`case-${c}-text`)).toBe(v.text);
      expect(value(`case-${c}-fill`)).toBe(v.fill);
      expect(value(`case-${c}-edge`)).toBe(v.edge);
    }
  });
});
