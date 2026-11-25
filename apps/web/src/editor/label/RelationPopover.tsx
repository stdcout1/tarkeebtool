import { type Id, newId, registry, roleOf, surfaceText, type View } from '@tarkeeb/core';
import { useEffect, useRef } from 'react';
import { staggerIndex } from '../../ui/motion.ts';
import { useDoc, useUi } from '../store.ts';
import { Anchored } from './Anchored.tsx';
import styles from './LabelPopover.module.css';

/** The element a node is drawn as: a part's column or a group's label. */
export const anchorOf = (view: View, id: Id) =>
  view.doc.nodes[id]?.kind === 'composition'
    ? `[data-group-label="${CSS.escape(id)}"]`
    : `[data-part-column="${CSS.escape(id)}"]`;

/**
 * Link two constituents with a typed relation (spec §6, §13.2 "Link two constituents"): رابط،
 * عائد، صاحب الحال، تعلق، العامل… Relations sit beside the tree; they never change it. The relation
 * the first node's role expects (e.g. رابط for a khabar clause) is offered first.
 */
export function RelationPopover({ view, from, to }: { view: View; from: Id; to: Id }) {
  const apply = useDoc((s) => s.apply);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    root.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }, []);
  const a = view.doc.nodes[from];
  const b = view.doc.nodes[to];
  if (!a || !b) return null;
  const expects = roleOf(view.parentOf.get(from)?.child.role)?.expects_relation;
  const types = [...registry.relations].sort(
    (x, y) => Number(y.id === expects) - Number(x.id === expects),
  );
  const name = (id: Id) => surfaceText(view, view.resolve(id));
  const ui = useUi.getState();

  return (
    <Anchored
      anchor={anchorOf(view, to)}
      label={`Relation from ${name(from)} to ${name(to)}`}
      caption="Relation"
      title={`${name(from)} ← ${name(to)}`}
      onClose={() => {
        ui.closePopover();
        ui.setPending(null);
      }}
    >
      <div ref={root} className={styles.chips} dir="rtl" data-stagger="">
        {types.map((t, i) => (
          <button
            key={t.id}
            type="button"
            lang="ar"
            title={t.en}
            className={`${styles.chip} ${styles.chipNeutral} m-state m-press`}
            style={staggerIndex(i)}
            onClick={() => {
              const ok = apply({
                op: 'relation.add',
                relation: { id: newId(), type: t.id, from: { node: from }, to: { node: to } },
              });
              if (ok) ui.showRelation(t.id);
              ui.closePopover();
              ui.setPending(null);
            }}
          >
            {t.ar}
          </button>
        ))}
      </div>
    </Anchored>
  );
}
