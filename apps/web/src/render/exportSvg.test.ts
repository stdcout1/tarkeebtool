import { makeView, scene } from '@tarkeeb/core';
import { describe, expect, it } from 'vitest';
import { examples } from '../app/examples.ts';
import { exportText } from './exportText.ts';
import { sceneToSvg } from './exportSvg.ts';

const doc = examples.ex01 as NonNullable<typeof examples.ex01>;
const view = makeView(doc);
const measure = {
  sentence: (t: string) => t.length * 20,
  typeChip: (t: string) => t.length * 8,
  roleChip: (t: string) => t.length * 10,
  label: (t: string) => t.length * 8,
};

describe('diagram export', () => {
  const S = scene(doc, measure, view, { relations: 'all' });
  const svg = sceneToSvg(S, (ref) => (ref.startsWith('var(') ? '#123456' : ref));

  it('is a well-formed standalone SVG of the scene size', () => {
    const parsed = new DOMParser().parseFromString(svg, 'image/svg+xml');
    expect(parsed.querySelector('parsererror')).toBeNull();
    const root = parsed.documentElement;
    expect(root.getAttribute('width')).toBe(String(S.width));
    expect(root.getAttribute('height')).toBe(String(S.height));
  });

  it('holds every tile, label and role, with no CSS variables left', () => {
    for (const t of S.tiles) expect(svg).toContain(`>${t.text}<`);
    for (const b of S.brackets) {
      expect(svg).toContain(`>${b.label.text}<`);
      if (b.role) expect(svg).toContain(`>${b.role.text}<`);
    }
    expect(svg).not.toContain('var(--');
  });
});

describe('text export', () => {
  it("has the sentence, the i'rab lines and the narrative", () => {
    const text = exportText(doc, view);
    expect(text.startsWith(doc.source.text)).toBe(true);
    expect(text).toContain('الإعراب');
    expect(text).toContain('Tarkib');
  });
});
