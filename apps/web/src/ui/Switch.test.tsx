import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Switch } from './Switch.tsx';

function Harness() {
  const [on, setOn] = useState(true);
  return <Switch aria-label="Suggestions" checked={on} onChange={setOn} />;
}

describe('Switch', () => {
  it('is a labelled switch that toggles aria-checked', () => {
    render(<Harness />);
    const sw = screen.getByRole('switch', { name: 'Suggestions' });
    expect(sw.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(sw);
    expect(sw.getAttribute('aria-checked')).toBe('false');
  });
});
