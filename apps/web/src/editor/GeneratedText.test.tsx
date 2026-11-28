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
      'The فعل (Verb) along with its فاعل (Doer) and مفعول به (Object) join up to become a جملة فعلية خبرية ابتدائية (Verbal Clause).',
    );
    expect(items).toHaveLength(narrative(doc, view).length);
  });
});

describe('GeneratedText motion (§5d row 13)', () => {
  const lines = irab(doc, view);
  const at = (ls: typeof lines) => (
    <GeneratedText irab={ls} narrative={[]} tab="irab" onTab={() => {}} />
  );

  it('keeps a removed line in place, marked to exit, then drops it', async () => {
    const { vi } = await import('vitest');
    const { act } = await import('@testing-library/react');
    vi.useFakeTimers();
    const { rerender, container } = render(at(lines));
    rerender(at(lines.slice(1)));
    const exiting = container.querySelectorAll('li[data-exit]');
    expect(exiting).toHaveLength(1);
    expect(exiting[0]?.textContent?.trim()).toBe(lines[0]?.text);
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(container.querySelectorAll('li[data-exit]')).toHaveLength(0);
    expect(container.querySelectorAll('li')).toHaveLength(lines.length - 1);
    vi.useRealTimers();
  });

  it('crossfades a changed line in the same list item', () => {
    const { rerender, container } = render(at(lines));
    const first = lines[0] as (typeof lines)[number];
    rerender(at([{ ...first, body: 'تغيّر', text: `${first.label}: تغيّر` }, ...lines.slice(1)]));
    expect(container.querySelectorAll('li')).toHaveLength(lines.length);
    const li = container.querySelector('li') as HTMLElement;
    expect(li.querySelector('[data-xfade-old]')?.textContent).toContain(first.body);
    expect(li.querySelector('[data-xfade-new]')?.textContent).toContain('تغيّر');
  });
});
