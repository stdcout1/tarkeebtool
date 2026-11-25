import { irab, makeView, narrative } from '@tarkeeb/core';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { examples } from '../app/examples.ts';
import { GeneratedText } from './GeneratedText.tsx';

const doc = examples.ex01 as NonNullable<typeof examples.ex01>;
const view = makeView(doc);

describe('GeneratedText', () => {
  it("renders one RTL Arabic line per i'rab line", () => {
    render(
      <GeneratedText
        irab={irab(doc, view)}
        narrative={narrative(doc, view)}
        tab="irab"
        onTab={() => {}}
      />,
    );
    const list = screen.getByRole('list', { name: "I'rab, word by word" });
    expect(list.getAttribute('dir')).toBe('rtl');
    expect(list.getAttribute('lang')).toBe('ar');
    const items = screen.getAllByRole('listitem').map((li) => li.textContent?.trim());
    expect(items).toEqual(irab(doc, view).map((l) => l.text));
  });

  it('renders the tarkīb narrative, line for line', () => {
    render(
      <GeneratedText
        irab={irab(doc, view)}
        narrative={narrative(doc, view)}
        tab="tarkib"
        onTab={() => {}}
      />,
    );
    const list = screen.getByRole('list', { name: 'Tarkib, bottom-up' });
    const items = within(list)
      .getAllByRole('listitem')
      .map((li) => li.textContent?.trim());
    expect(items.at(-1)).toBe(
      'The فعل along with its فاعل and مفعول به join up to become a جملة فعلية خبرية.',
    );
    expect(items).toHaveLength(narrative(doc, view).length);
  });
});
