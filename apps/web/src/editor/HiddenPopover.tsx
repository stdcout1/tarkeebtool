import { G, hiddenPresets } from '@tarkeeb/core';
import { useState } from 'react';
import { Button } from '../ui/Button.tsx';
import { Field } from '../ui/Field.tsx';
import { staggerIndex } from '../ui/motion.ts';
import { Popover } from '../ui/Popover.tsx';
import styles from './HiddenPopover.module.css';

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
  const [text, setText] = useState('');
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
      <fieldset className={styles.presets}>
        <legend className={styles.caption}>Implied word</legend>
        <div dir="rtl" className={styles.row} data-stagger="">
          {hiddenPresets.map((h, i) => (
            <button
              key={h.ar}
              type="button"
              lang="ar"
              title={h.en}
              className={`${styles.preset} m-state m-press`}
              style={staggerIndex(i)}
              // biome-ignore lint/a11y/noAutofocus: the popover opens to pick a word; Enter takes هُوَ.
              autoFocus={i === 0}
              onClick={() => p.onAdd(h.ar)}
            >
              {h.ar}
            </button>
          ))}
        </div>
      </fieldset>
      <form
        className={styles.other}
        onSubmit={(e) => {
          e.preventDefault();
          p.onAdd(text);
        }}
      >
        <Field
          label="Another word"
          hint="Shown in brackets. It has no letters in the text."
          arabic
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="submit" variant="secondary" disabled={!text.trim()}>
          Add
        </Button>
      </form>
    </Popover>
  );
}
