import { Analysis, newAnalysis } from '@tarkeeb/core';
import sample from '@tarkeeb/core/fixtures/sample-1.json';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SentenceCard } from './SentenceCard.tsx';

const card = (a: Analysis) =>
  render(
    <SentenceCard analysis={a} position={1} onExport={() => {}}>
      <div />
    </SentenceCard>,
  );

describe("SentenceCard i'rab", () => {
  it('is hidden until the first role is set', () => {
    card(newAnalysis(Analysis.parse(sample).sentence));
    expect(screen.queryByRole('region', { name: "Generated i'rab" })).toBeNull();
  });

  it('lists only the parts that have a role while the analysis is in progress', () => {
    const a = Analysis.parse(sample);
    const words = a.words.map((w) => ({
      ...w,
      segments: w.segments.map((s) => (s.text === 'ذَهَبْ' ? s : { ...s, role: undefined })),
    }));
    card({ ...a, words, phrases: [], edges: [] });
    const irab = screen.getByRole('region', { name: "Generated i'rab" });
    const items = within(irab).getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(items[0]?.textContent).toContain('ذَهَبْ:');
  });
});
