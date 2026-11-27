import { describe, expect, it } from 'vitest';
import { DEPLOYS } from './deploys.ts';

// The entries are hand-written (docs/deployment.md, "Day to day"); these catch the slips.
describe('DEPLOYS', () => {
  it('has at least one entry', () => {
    expect(DEPLOYS.length).toBeGreaterThan(0);
  });

  it('ids are unique: the date, plus -n for a later deploy the same day', () => {
    const ids = DEPLOYS.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const d of DEPLOYS) {
      expect(d.id).toMatch(/^\d{4}-\d{2}-\d{2}(-\d+)?$/);
      expect(d.id.slice(0, 10)).toBe(d.date);
    }
  });

  it('dates are real calendar days', () => {
    for (const d of DEPLOYS) {
      const parsed = new Date(`${d.date}T00:00:00Z`);
      expect(Number.isNaN(parsed.getTime())).toBe(false);
      expect(parsed.toISOString().slice(0, 10)).toBe(d.date);
    }
  });

  it('is newest first', () => {
    const order = (id: string) => {
      const [, n] = /^\d{4}-\d{2}-\d{2}(?:-(\d+))?$/.exec(id) ?? [];
      return [id.slice(0, 10), Number(n ?? 1)] as const;
    };
    for (let i = 1; i < DEPLOYS.length; i++) {
      const [newerDay, newerN] = order(DEPLOYS[i - 1]?.id ?? '');
      const [olderDay, olderN] = order(DEPLOYS[i]?.id ?? '');
      expect(newerDay > olderDay || (newerDay === olderDay && newerN > olderN)).toBe(true);
    }
  });

  it('every entry has a title and at least one change, none of them blank', () => {
    for (const d of DEPLOYS) {
      expect(d.title.trim()).not.toBe('');
      expect(d.changes.length).toBeGreaterThan(0);
      for (const c of d.changes) expect(c.text.trim()).not.toBe('');
    }
  });
});
