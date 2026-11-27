import { applyOp, makeView, newDoc, partsInOrder, setRoleOp, setTypeOp } from '@tarkeeb/core';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { examples } from '../app/examples.ts';
import { SentenceCard } from './SentenceCard.tsx';

const card = (doc: Parameters<typeof makeView>[0]) =>
  render(
    <SentenceCard
      view={makeView(doc)}
      title="Sentence 1"
      onExport={async () => {}}
      generated="irab"
      onGenerated={() => {}}
    >
      <div />
    </SentenceCard>,
  );

describe('SentenceCard generated text', () => {
  it('is hidden until something is labelled', () => {
    card(newDoc('ذَهَبْتُ مِنَ البَيْتِ'));
    expect(screen.queryByRole('region', { name: 'Generated text' })).toBeNull();
  });

  it('lists only the parts that say something while the analysis is in progress', () => {
    let doc = newDoc('ذَهَبْتُ مِنَ البَيْتِ');
    const first = partsInOrder(makeView(doc))[0]?.id as string;
    doc = applyOp(doc, setTypeOp(makeView(doc), first, 'fiil') as never).doc;
    doc = applyOp(doc, setRoleOp(makeView(doc), first, 'role/fiil') as never).doc;
    card(doc);
    const text = screen.getByRole('region', { name: 'Generated text' });
    const items = within(text).getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(items[0]?.textContent).toContain('ذَهَبْتُ:');
  });

  it('shows a complete example as Complete', () => {
    card(examples.ex01 as NonNullable<typeof examples.ex01>);
    expect(screen.getByText('Complete')).toBeTruthy();
  });
});
