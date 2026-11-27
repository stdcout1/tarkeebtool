import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { type SearchGroup, SearchMenu } from './SearchMenu.tsx';

const ALL: SearchGroup[] = [
  {
    id: 'a',
    name: 'Common',
    options: [
      { id: 'fail', label: 'فاعل', name: 'فاعل' },
      { id: 'mubtada', label: 'مبتدأ', name: 'مبتدأ', disabled: true },
      { id: 'khabar', label: 'خبر', name: 'خبر' },
    ],
  },
  { id: 'b', name: 'More', options: [{ id: 'hal', label: 'حال', name: 'حال', current: true }] },
];

function Harness({ onPick, onBack }: { onPick: (id: string) => void; onBack?: () => void }) {
  const [q, setQ] = useState('');
  const groups = q
    ? [{ id: 'm', name: 'Matches', options: ALL.flatMap((g) => g.options).slice(2) }]
    : ALL;
  return (
    <SearchMenu
      groups={groups}
      query={q}
      onQuery={setQ}
      onPick={onPick}
      onBack={onBack}
      label="Search roles"
      placeholder="Search"
    />
  );
}

const field = () => screen.getByRole('combobox', { name: 'Search roles' });
const active = () =>
  document.getElementById(field().getAttribute('aria-activedescendant') ?? '')?.textContent;
const key = (k: string, code = k, mods: object = {}) =>
  fireEvent.keyDown(field(), { key: k, code, ...mods });

describe('SearchMenu (search first)', () => {
  it('focuses its field on open; options sit in labelled groups', () => {
    render(<Harness onPick={() => {}} />);
    expect(document.activeElement).toBe(field());
    expect(screen.getByRole('group', { name: 'Common' })).toBeTruthy();
    expect(screen.getAllByRole('option')).toHaveLength(4);
    expect(screen.getByRole('option', { name: 'حال, current' })).toBeTruthy();
  });

  it('moves a highlight with ↑ ↓, Ctrl+J/K and Ctrl+N/P, skipping disabled options', () => {
    render(<Harness onPick={() => {}} />);
    expect(active()).toBe('1فاعل');
    key('ArrowDown');
    expect(active()).toBe('3خبر');
    key('j', 'KeyJ', { ctrlKey: true });
    expect(active()).toBe('4حال');
    key('p', 'KeyP', { ctrlKey: true });
    expect(active()).toBe('3خبر');
    key('ArrowUp');
    expect(active()).toBe('1فاعل');
    // Empty field: ← is the next option (right to left).
    key('ArrowLeft');
    expect(active()).toBe('3خبر');
    expect(document.activeElement).toBe(field());
  });

  it('Enter picks the highlight; a new query starts again at the top result', () => {
    const onPick = vi.fn();
    render(<Harness onPick={onPick} />);
    key('ArrowDown');
    fireEvent.change(field(), { target: { value: 'x' } });
    expect(active()).toBe('1خبر');
    key('Enter');
    expect(onPick).toHaveBeenLastCalledWith('khabar');
  });

  it('1–9 pick the first nine options and never reach the field', () => {
    const onPick = vi.fn();
    render(<Harness onPick={onPick} />);
    const e = key('4', 'Digit4');
    expect(onPick).toHaveBeenLastCalledWith('hal');
    expect(e).toBe(false); // default prevented: no digit typed
    key('2', 'Digit2'); // disabled: nothing
    expect(onPick).toHaveBeenCalledTimes(1);
    key('1', 'Numpad1');
    expect(onPick).toHaveBeenLastCalledWith('fail');
  });

  it('Backspace in an empty field steps back', () => {
    const onBack = vi.fn();
    render(<Harness onPick={() => {}} onBack={onBack} />);
    key('Backspace');
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('a click picks without taking focus from the field', () => {
    const onPick = vi.fn();
    render(<Harness onPick={onPick} />);
    fireEvent.click(screen.getByRole('option', { name: 'خبر' }));
    expect(onPick).toHaveBeenLastCalledWith('khabar');
    fireEvent.click(screen.getByRole('option', { name: 'مبتدأ' }));
    expect(onPick).toHaveBeenCalledTimes(1);
  });
});
