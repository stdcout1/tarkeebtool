import { G } from '@tarkeeb/core';
import { useState } from 'react';
import { Button } from '../ui/Button.tsx';
import { Field } from '../ui/Field.tsx';
import { Popover } from '../ui/Popover.tsx';

/** Hidden tool: add an implied word (e.g. the ضمير مستتر هُوَ) after the clicked word. */
export function HiddenPopover(p: {
  afterText: string;
  top: number;
  left: number;
  caretX: number;
  onAdd: (text: string) => void;
  onClose: () => void;
  onBottom: (px: number) => void;
}) {
  const [text, setText] = useState('هُوَ');
  return (
    <Popover
      label={`Add a hidden word after ${p.afterText}`}
      top={p.top}
      left={p.left}
      width={G.hiddenPopover.width}
      caretX={p.caretX}
      onClose={p.onClose}
      onBottom={p.onBottom}
    >
      <form
        style={{ display: 'contents' }}
        onSubmit={(e) => {
          e.preventDefault();
          p.onAdd(text);
        }}
      >
        <Field
          label="Hidden word"
          hint="An implied word, shown in brackets. It has no letters in the text."
          arabic
          value={text}
          autoFocus
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="submit" variant="primary" disabled={!text.trim()}>
          Add hidden word
        </Button>
      </form>
    </Popover>
  );
}
