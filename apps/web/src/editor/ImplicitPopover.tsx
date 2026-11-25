import {
  addImplicitOps,
  attributeOf,
  hiddenPresets,
  type Id,
  type ImplicitKind,
  newId,
  partOf,
  type View,
} from '@tarkeeb/core';
import { useState } from 'react';
import { Button } from '../ui/Button.tsx';
import { Field } from '../ui/Field.tsx';
import { staggerIndex } from '../ui/motion.ts';
import styles from './ImplicitPopover.module.css';
import { Anchored } from './label/Anchored.tsx';
import { anchorOf } from './label/RelationPopover.tsx';
import { useDoc, useUi } from './store.ts';

/** Kinds of implicit node, labelled from the registry (attr/implicit_kind). */
const KINDS: ImplicitKind[] = ['mahdhuf', 'muqaddar', 'mustatir', 'contained'];
const kindLabel = (k: ImplicitKind) =>
  attributeOf('attr/implicit_kind')?.values?.find((v) => v.id === k)?.ar ?? k;

/**
 * Implicit tool (spec §13.2 "Add implicit material"): a hidden pronoun (ضمير مستتر), an elided or
 * estimated word (محذوف، مقدر), or a pronoun "inside the verb" (tarkīb's convention), drawn in
 * brackets after the clicked part and placed in its group. Its text is optional (spec §10.1).
 */
export function ImplicitPopover({
  view,
  id,
  state = 'enter',
}: {
  view: View;
  id: Id;
  state?: 'enter' | 'exit';
}) {
  const apply = useDoc((s) => s.apply);
  const [text, setText] = useState('');
  const [kind, setKind] = useState<ImplicitKind>('mahdhuf');
  const part = partOf(view, id);
  const close = () => useUi.getState().closePopover();
  const add = (spec: Parameters<typeof addImplicitOps>[2]) => {
    apply(addImplicitOps(view, id, spec, newId));
    close();
  };
  if (!part) return null;
  return (
    <Anchored
      anchor={anchorOf(view, id)}
      label={`Add an implicit word after ${part.text}`}
      caption="Implicit word after"
      title={part.text}
      width={432}
      onClose={close}
      state={state}
    >
      <fieldset className={styles.presets}>
        <legend className={styles.caption}>{kindLabel('mustatir')}</legend>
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
              onClick={() =>
                add({ implicitKind: 'mustatir', text: h.ar, wordClass: 'class/damir_mustatir' })
              }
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
          add({ implicitKind: kind, ...(text.trim() ? { text: text.trim() } : {}) });
        }}
      >
        <fieldset className={styles.presets}>
          <legend className={styles.caption}>Another implied word</legend>
          <div dir="rtl" className={styles.kinds}>
            {KINDS.map((k) => (
              <button
                key={k}
                type="button"
                lang="ar"
                aria-pressed={kind === k}
                className={`${styles.kind} m-state m-press`}
                onClick={() => setKind(k)}
              >
                {kindLabel(k)}
              </button>
            ))}
          </div>
        </fieldset>
        <Field
          label="Its text (optional)"
          hint="Shown in brackets, e.g. كائن or أدعو. It has no letters in the text."
          arabic
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="submit" variant="secondary">
          Add
        </Button>
      </form>
    </Anchored>
  );
}
