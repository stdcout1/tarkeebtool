import {
  expandPresetOps,
  type Id,
  newId,
  presetArity,
  presets,
  surfaceText,
  type View,
} from '@tarkeeb/core';
import { useEffect, useRef } from 'react';
import { staggerIndex } from '../../ui/motion.ts';
import { useDoc, useUi } from '../store.ts';
import { Anchored } from './Anchored.tsx';
import styles from './LabelPopover.module.css';
import { anchorOf } from './RelationPopover.tsx';

/**
 * Presets (spec §5): the registry's editor macros, applied to the picked parts in reading order
 * ($1, $2…). Each builds a standard analysis with its implied words; everything stays editable.
 */
export function PresetPopover({ view, picks }: { view: View; picks: Id[] }) {
  const apply = useDoc((s) => s.apply);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    root.current
      ?.querySelector<HTMLElement>('button:not(:disabled)')
      ?.focus({ preventScroll: true });
  }, []);
  const first = picks[0];
  if (!first || !view.doc.nodes[first]) return null;
  const ui = useUi.getState();
  const names = picks.map((id) => surfaceText(view, view.resolve(id)));
  return (
    <Anchored
      anchor={anchorOf(view, first)}
      label="Apply a preset to the picked parts"
      caption="Preset for"
      title={names.join(' · ')}
      onClose={ui.closePopover}
    >
      <div ref={root} dir="rtl" className={styles.chips} data-stagger="">
        {presets().map((p, i) => {
          const n = presetArity(p.id);
          return (
            <button
              key={p.id}
              type="button"
              lang="ar"
              disabled={n !== picks.length}
              title={`${n} part${n === 1 ? '' : 's'}, in reading order${p.note ? ` · ${p.note}` : ''}`}
              className={`${styles.chip} ${styles.chipNeutral} m-state m-press`}
              style={staggerIndex(i)}
              onClick={() => {
                if (apply(expandPresetOps(view, p.id, picks, newId))) ui.clearPicked();
                ui.closePopover();
              }}
            >
              {p.ar}
            </button>
          );
        })}
      </div>
    </Anchored>
  );
}
