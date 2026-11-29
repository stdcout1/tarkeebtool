import { type ElkEngine, type ElkNodeJson, layoutGraph, viewGraph } from '@tarkeeb/core';
import ELK, { type ElkNode } from 'elkjs/lib/elk.bundled.js';
import { expect, it } from 'vitest';
import { graphSvgFile, svgFileName } from './downloadGraphSvg.ts';

const elk = new ELK();
const engine: ElkEngine = {
  layout: (g) => elk.layout(g as ElkNode) as unknown as Promise<ElkNodeJson>,
};

it('the download is the full view as a standalone SVG, linking back to the page', async () => {
  const view = { kind: 'map' } as const;
  const g = viewGraph(view);
  const svg = graphSvgFile(
    view,
    await layoutGraph(g, engine),
    'https://tarkeeb.test',
    '@font-face{}',
  );
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  expect(doc.querySelector('parsererror')).toBeNull();
  expect(doc.documentElement.getAttribute('width')).toMatch(/^\d+$/);
  // Every node drawn (the map on screen may be folded; the file never is).
  const titles = new Set([...doc.querySelectorAll('g.node > title')].map((t) => t.textContent));
  for (const n of g.nodes) expect(titles).toContain(n.title);
  expect(svg).toContain('href="https://tarkeeb.test/grammar/cx/jumla_ismiyya"');
  expect(svg).toContain('@font-face{}');
  expect(svg).not.toContain('var(--');
});

it('names the file as npm run graph does', () => {
  expect(svgFileName({ kind: 'map' })).toBe('grammar.svg');
  expect(svgFileName({ kind: 'overview' })).toBe('overview.svg');
  expect(svgFileName({ kind: 'construction', id: 'cx/idafa' })).toBe('idafa.svg');
});
