import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MEDIA, useMedia } from '../ui/breakpoints.ts';

// Vitest stubs CSS imports, so read the stylesheets from disk.
const src = resolve(process.cwd(), 'src');
const sheets = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? sheets(join(dir, e.name))
      : e.name.endsWith('.css')
        ? [join(dir, e.name)]
        : [],
  );
const squash = (s: string) => s.replace(/\s+/g, ' ').trim();
const allowed = new Set(Object.values(MEDIA).map(squash));

/** Every `@media` prelude in the app's stylesheets, with where it is. */
const queries = sheets(src).flatMap((file) =>
  [...readFileSync(file, 'utf8').matchAll(/@media([^{]+)\{/g)].map((m) => ({
    at: relative(src, file),
    query: squash(m[1] ?? ''),
  })),
);

describe('media queries come from ui/breakpoints.ts', () => {
  it('each MEDIA entry is one feature', () => {
    for (const q of Object.values(MEDIA)) expect(q).toMatch(/^\([^()]+\)$/);
  });

  it('the stylesheets have media queries to check', () => {
    expect(queries.length).toBeGreaterThan(0);
  });

  it.each(queries)('$at: @media $query', ({ query }) => {
    // Features must be listed ones; between them, only `and`, `not`, `only` and commas.
    const features = query.match(/\([^()]*\)/g) ?? [];
    expect(features.length).toBeGreaterThan(0);
    for (const f of features) expect(allowed, `${f} is not in MEDIA`).toContain(squash(f));
    const rest = query.replace(/\([^()]*\)/g, ' ').replace(/\b(and|not|only)\b|,/g, ' ');
    expect(rest.trim()).toBe('');
  });
});

describe('useMedia', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('is false without matchMedia', () => {
    const { result } = renderHook(() => useMedia(MEDIA.compact));
    expect(result.current).toBe(false);
  });

  it('follows the query as it changes', () => {
    let matches = false;
    const listeners = new Set<() => void>();
    vi.stubGlobal('matchMedia', (query: string) => ({
      get matches() {
        return query === MEDIA.compact && matches;
      },
      addEventListener: (_: string, l: () => void) => listeners.add(l),
      removeEventListener: (_: string, l: () => void) => listeners.delete(l),
    }));
    const { result } = renderHook(() => useMedia(MEDIA.compact));
    expect(result.current).toBe(false);
    act(() => {
      matches = true;
      for (const l of listeners) l();
    });
    expect(result.current).toBe(true);
  });
});
