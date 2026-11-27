import { describe, expect, it, vi } from 'vitest';
import type { KeyLike } from '../editor/keymap.ts';
import { gridStep, rovingKey, searchFieldKey } from './roving.ts';

/** Squares in a grid of `cols` columns, 40px apart, as the Contents panel lays them out. */
function grid(n: number, cols: number): HTMLElement[] {
  return Array.from({ length: n }, (_, i) => {
    const el = document.createElement('button');
    const x = (i % cols) * 40;
    const y = Math.floor(i / cols) * 40;
    el.getBoundingClientRect = () =>
      ({ left: x, right: x + 32, top: y, bottom: y + 32, width: 32, height: 32 }) as DOMRect;
    document.body.append(el);
    return el;
  });
}

const key = (code: string, key: string, target: EventTarget | null = null) => ({
  code,
  key,
  shiftKey: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  target,
  preventDefault: vi.fn(),
  stopPropagation: vi.fn(),
});

describe('roving keys', () => {
  it('left and right step through the order; up and down go by rows', () => {
    const sq = grid(10, 4);
    expect(gridStep(sq, sq[1] as HTMLElement, 'right')).toBe(sq[2]);
    expect(gridStep(sq, sq[4] as HTMLElement, 'left')).toBe(sq[3]); // wraps to the row above
    expect(gridStep(sq, sq[1] as HTMLElement, 'down')).toBe(sq[5]);
    expect(gridStep(sq, sq[9] as HTMLElement, 'up')).toBe(sq[5]);
    expect(gridStep(sq, sq[0] as HTMLElement, 'up')).toBeNull();
    expect(gridStep(sq, sq[6] as HTMLElement, 'down')).toBe(sq[9]); // nearest on a short row
    expect(gridStep(sq, sq[5] as HTMLElement, 'last')).toBe(sq[9]);
    // Right to left (the particles grid): left is the next one.
    expect(gridStep(sq, sq[1] as HTMLElement, 'left', true)).toBe(sq[2]);
  });

  it('h j k l and arrows focus the item; in a field only ↑ ↓; modifiers never', () => {
    const sq = grid(8, 4);
    const e = key('KeyJ', 'j', sq[0]);
    expect(rovingKey(e, sq)).toBe(sq[4]);
    expect(document.activeElement).toBe(sq[4]);
    expect(e.preventDefault).toHaveBeenCalled();
    expect(rovingKey({ ...key('KeyL', 'ل', sq[4]) }, sq)).toBe(sq[5]); // Arabic layout
    expect(rovingKey({ ...key('KeyJ', 'j', sq[0]), ctrlKey: true }, sq)).toBeNull();
    expect(rovingKey(key('ArrowDown', 'ArrowDown', sq[0]), sq, { horizontal: true })).toBeNull();
    const input = document.createElement('input');
    expect(rovingKey(key('KeyJ', 'j', input), sq)).toBeNull();
  });

  it('a search field: Esc clears, a second Esc leaves for the list, ↓ goes to the first', () => {
    const clear = vi.fn();
    const toList = vi.fn(() => true);
    const esc = key('Escape', 'Escape') as KeyLike & ReturnType<typeof key>;
    searchFieldKey(esc, 'fa', clear, toList);
    expect(clear).toHaveBeenCalledOnce();
    expect(toList).not.toHaveBeenCalled();
    searchFieldKey(key('Escape', 'Escape'), '', clear, toList);
    expect(toList).toHaveBeenLastCalledWith('current');
    const down = key('ArrowDown', 'ArrowDown');
    searchFieldKey(down, 'fa', clear, toList);
    expect(toList).toHaveBeenLastCalledWith('first');
    expect(down.preventDefault).toHaveBeenCalled();
  });
});
