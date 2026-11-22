import { Analysis, generateIrab } from '@tarkeeb/core';
import sample from '@tarkeeb/core/fixtures/sample-1.json';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IrabList } from './IrabList.tsx';

describe('IrabList', () => {
  it("renders one RTL Arabic line per generated i'rab line", () => {
    const a = Analysis.parse(sample);
    render(<IrabList lines={generateIrab(a)} />);
    const list = screen.getByRole('list');
    expect(list.getAttribute('dir')).toBe('rtl');
    expect(list.getAttribute('lang')).toBe('ar');
    const items = screen.getAllByRole('listitem').map((li) => li.textContent?.trim());
    expect(items).toEqual(generateIrab(a).map((l) => l.text));
  });
});
