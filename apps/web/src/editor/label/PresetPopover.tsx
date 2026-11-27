import {
  expandPresetOps,
  type Id,
  newId,
  presetArity,
  presets,
  searchTerms,
  surfaceText,
  type View,
} from '@tarkeeb/core';
import { useState } from 'react';
import { SearchMenu } from '../../ui/SearchMenu.tsx';
import { useDoc, useUi } from '../store.ts';
import { Anchored } from './Anchored.tsx';
import styles from './LabelPopover.module.css';
import { anchorOf } from './RelationPopover.tsx';

/**
 * Presets (spec §5): the registry's editor macros, applied to the picked parts in reading order
 * ($1, $2…). Each builds a standard analysis with its implied words; everything stays editable.
 * Search first; presets for another number of parts are shown but can't be picked.
 */
export function PresetPopover({
  view,
  picks,
  state = 'enter',
}: {
  view: View;
  picks: Id[];
  state?: 'enter' | 'exit';
}) {
  const apply = useDoc((s) => s.apply);
  const [query, setQuery] = useState('');
  const first = picks[0];
  if (!first || !view.doc.nodes[first]) return null;
  const ui = useUi.getState();
  const names = picks.map((id) => surfaceText(view, view.resolve(id)));
  // Those that fit the number of picks first (a stable sort keeps the registry's order).
  const all = [...presets()].sort(
    (a, b) =>
      Number(presetArity(a.id) !== picks.length) - Number(presetArity(b.id) !== picks.length),
  );
  const shown = searchTerms(all, query);
  return (
    <Anchored
      anchor={anchorOf(view, first)}
      label="Apply a preset to the picked parts"
      caption="Preset for"
      title={names.join(' · ')}
      onClose={ui.closePopover}
      state={state}
    >
      <SearchMenu
        groups={[
          {
            id: 'presets',
            name: 'Presets',
            options: shown.map((p) => {
              const n = presetArity(p.id);
              return {
                id: p.id,
                label: p.ar,
                name: p.ar,
                lang: 'ar',
                disabled: n !== picks.length,
                title: `${n} part${n === 1 ? '' : 's'}, in reading order${p.note ? ` · ${p.note}` : ''}`,
                className: `${styles.chip} ${styles.chipNeutral}`,
              };
            }),
          },
        ]}
        query={query}
        onQuery={setQuery}
        onPick={(id) => {
          if (apply(expandPresetOps(view, id, picks, newId))) {
            useUi.setState({ picked: [], mode: 'normal' });
          }
          ui.closePopover();
        }}
        label="Search presets"
        placeholder="Search presets"
        focusKey={state === 'enter' ? 'open' : null}
        empty={<p className={styles.empty}>No preset matches “{query}”.</p>}
      />
    </Anchored>
  );
}
