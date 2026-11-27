import { afterEach, describe, expect, it } from 'vitest';
import type { Deploy } from './deploys.ts';
import { hasUnseen, markSeen, newSince, seenId } from './seen.ts';

const deploy = (id: string): Deploy => ({
  id,
  date: id.slice(0, 10),
  title: id,
  changes: [{ kind: 'added', text: id }],
});
// Newest first, as in deploys.ts.
const list = ['2026-12-03', '2026-12-01-2', '2026-12-01', '2026-11-27'].map(deploy);

afterEach(() => localStorage.clear());

describe('seen marker', () => {
  it('stores the newest id shown', () => {
    expect(seenId()).toBeNull();
    markSeen('2026-12-03');
    expect(seenId()).toBe('2026-12-03');
  });
});

describe('hasUnseen', () => {
  it('is true with nothing stored', () => {
    expect(hasUnseen(list, null)).toBe(true);
  });
  it('is false once the newest has been shown', () => {
    expect(hasUnseen(list, '2026-12-03')).toBe(false);
  });
  it('is true when only an older one has been shown', () => {
    expect(hasUnseen(list, '2026-12-01')).toBe(true);
  });
  it('is true for an id no longer listed', () => {
    expect(hasUnseen(list, '2025-01-01')).toBe(true);
  });
  it('is false with no entries at all', () => {
    expect(hasUnseen([], null)).toBe(false);
  });
});

describe('newSince', () => {
  it('marks only the newest on a first visit', () => {
    expect([...newSince(list, null)]).toEqual(['2026-12-03']);
  });
  it('marks nothing once the newest has been shown', () => {
    expect(newSince(list, '2026-12-03').size).toBe(0);
  });
  it('marks everything newer than the one last shown', () => {
    expect([...newSince(list, '2026-12-01')]).toEqual(['2026-12-03', '2026-12-01-2']);
  });
  it('marks only the newest for an id no longer listed', () => {
    expect([...newSince(list, '2025-01-01')]).toEqual(['2026-12-03']);
  });
  it('is empty with no entries', () => {
    expect(newSince([], null).size).toBe(0);
  });
});
