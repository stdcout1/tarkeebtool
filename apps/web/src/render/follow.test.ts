import { describe, expect, it } from 'vitest';
import { centredLeft, keepIn, type LabelBlock, nearestLeft } from './follow.ts';

describe('following the cursor (§4h)', () => {
  it('puts the node in the middle of the view', () => {
    // a 100 px node at 500 in a 300 px view of a 1000 px drawing
    expect(centredLeft(500, 100, 300, 1000)).toBe(400);
  });

  it('clamps to the ends', () => {
    expect(centredLeft(10, 60, 300, 1000)).toBe(0);
    expect(centredLeft(940, 60, 300, 1000)).toBe(700);
    // nothing to scroll
    expect(centredLeft(100, 60, 300, 280)).toBe(0);
  });

  it('nearest: scrolls only as far as it must, keeping the padding', () => {
    expect(nearestLeft(150, 50, 100, 300, 1000)).toBe(100); // already whole
    expect(nearestLeft(80, 50, 100, 300, 1000, 8)).toBe(72); // off the left edge
    expect(nearestLeft(380, 50, 100, 300, 1000, 8)).toBe(138); // off the right edge
  });
});

describe('bracket labels stay on screen (3d)', () => {
  // A bracket from 100 to 1000, its labels centred at 550.
  const b: LabelBlock = { lo: 500, hi: 600, x1: 100, x2: 1000 };

  it('stays put while it shows', () => {
    expect(keepIn(b, 400, 700)).toBe(0);
  });

  it('slides into the part of its bracket that shows', () => {
    // view 0–300: the block's right edge comes to 300
    expect(keepIn(b, 0, 300)).toBe(-300);
    // view 800–1100: its left edge comes to 800
    expect(keepIn(b, 800, 1100)).toBe(300);
  });

  it('never leaves its bracket', () => {
    // view 0–150: as far left as the bracket allows (its left end at 100)
    expect(keepIn(b, 0, 150)).toBe(-400);
    expect(keepIn(b, 2000, 2300)).toBe(400);
  });

  it('a block wider than its bracket does not move', () => {
    expect(keepIn({ lo: 90, hi: 210, x1: 100, x2: 200 }, 150, 400)).toBe(0);
  });

  it('a block wider than the view keeps its left edge in view', () => {
    expect(keepIn({ lo: 500, hi: 800, x1: 0, x2: 2000 }, 400, 600)).toBe(-100);
  });
});
