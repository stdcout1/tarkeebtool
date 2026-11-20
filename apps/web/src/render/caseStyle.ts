import type { Case } from '@tarkeeb/core';

/** Colour references (CSS variables only) for drawing a node or link of a given case. */
export const caseStyle = (c: Case) => ({
  /** Tile border, role-chip edge. */
  edge: `var(--case-${c}-edge)`,
  fill: `var(--case-${c}-fill)`,
  /** Tile text and i'rab label: ink when the part has no case of its own. */
  text: c === 'none' ? 'var(--text-ink)' : `var(--case-${c}-text)`,
  /** Bars, links, link labels and i'rab dots. */
  stroke: c === 'none' ? 'var(--link-neutral)' : `var(--case-${c}-text)`,
});
