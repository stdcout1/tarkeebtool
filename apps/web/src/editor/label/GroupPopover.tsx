import {
  type CompositionNode,
  constructionLabel,
  constructionsFor,
  type Id,
  labelOf,
  registry,
  searchTerms,
  setRoleOp,
  surfaceText,
  type View,
} from '@tarkeeb/core';
import { useEffect, useMemo, useRef } from 'react';
import { Icon } from '../../ui/Icon.tsx';
import { staggerIndex } from '../../ui/motion.ts';
import { useDoc, useUi } from '../store.ts';
import { Anchored } from './Anchored.tsx';
import styles from './LabelPopover.module.css';
import { RoleStep } from './RoleStep.tsx';

const KIND_NAMES: Record<string, { ar: string; en: string }> = {
  clause: { ar: 'جملة', en: 'clause' },
  phrase: { ar: 'مركب', en: 'phrase' },
  compound: { ar: 'مركب مزجي', en: 'compound' },
  wrapper: { ar: 'حكاية', en: 'quotation' },
  text: { ar: 'نص', en: 'text' },
};

/**
 * A group's popover (spec §13.2 "Group bottom-up" and "Give a group a role"): what it is (a
 * construction from the registry, ranked by how its content model fits the children's roles, or
 * an untyped group), then its role in its parent.
 */
export function GroupPopover({
  view,
  id,
  step,
  query,
}: {
  view: View;
  id: Id;
  step: 'construction' | 'role';
  query: string;
}) {
  const node = view.doc.nodes[id];
  const apply = useDoc((s) => s.apply);
  const ui = useUi.getState();
  if (node?.kind !== 'composition') return null;
  const parent = view.parentOf.get(id);
  const text = surfaceText(view, node);
  const close = () => ui.closePopover();
  const set = (patch: Partial<{ step: 'construction' | 'role'; query: string }>) =>
    ui.openPopover({ kind: 'groupLabel', id, step, query, ...patch });

  return (
    <Anchored
      anchor={`[data-group-label="${CSS.escape(id)}"]`}
      label={`Choose the ${step === 'construction' ? 'construction' : 'role'} of the group ${text}`}
      caption={
        step === 'construction' ? (
          'Construction of'
        ) : (
          <>
            Role ·{' '}
            <span lang="ar" className={styles.captionAr}>
              {constructionLabel(node)}
            </span>
          </>
        )
      }
      title={text}
      onClose={close}
      onBack={step === 'role' ? () => set({ step: 'construction', query: '' }) : undefined}
    >
      {step === 'construction' ? (
        <ConstructionStep
          view={view}
          node={node}
          query={query}
          onQuery={(q) => set({ query: q })}
          onPick={(cx) => {
            if (cx !== node.construction)
              apply({ op: 'construction.set', nodeId: id, construction: cx });
            // The sentence under the text root, or a root, may still take a role (ابتدائية…).
            set(parent ? { step: 'role', query: '' } : { query: '' });
            if (!parent) close();
          }}
        />
      ) : (
        <RoleStep
          view={view}
          filler={node}
          parentId={parent?.parent.id}
          current={parent?.child.role}
          query={query}
          active
          actions={{
            pick: (roleId) => {
              apply(setRoleOp(view, id, roleId));
              close();
            },
            back: () => set({ step: 'construction', query: '' }),
            query: (q) => set({ query: q }),
          }}
        />
      )}
    </Anchored>
  );
}

function ConstructionStep({
  view,
  node,
  query,
  onQuery,
  onPick,
}: {
  view: View;
  node: CompositionNode;
  query: string;
  onQuery: (q: string) => void;
  onPick: (cx: string | null) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const kids = view.children(node);
  const ranked = useMemo(() => constructionsFor(kids), [kids]);
  const shown = useMemo(() => {
    if (query.trim()) {
      const hits = new Set(
        searchTerms(
          ranked.map((r) => r.cx),
          query,
        ).map((c) => c.id),
      );
      return ranked.filter((r) => hits.has(r.cx.id));
    }
    // With roles: the constructions whose content model takes every child's role. Without
    // (building top-down), nothing to rank by: every construction, in registry order.
    const anyRoles = kids.some((k) => k.role);
    return anyRoles
      ? ranked.filter((r) => r.unexpected === 0 && r.matched > 0)
      : registry.constructions
          .filter((cx) => cx.status !== 'draft' && cx.kind !== 'text')
          .map((cx) => ranked.find((r) => r.cx.id === cx.id) as (typeof ranked)[number]);
  }, [ranked, query, kids]);

  useEffect(() => {
    root.current?.querySelector<HTMLElement>('[data-cx]')?.focus({ preventScroll: true });
  }, []);

  const byKind = new Map<string, typeof shown>();
  for (const r of shown) byKind.set(r.cx.kind, [...(byKind.get(r.cx.kind) ?? []), r]);

  return (
    <div ref={root} className={styles.roleStep}>
      <div className={styles.groups}>
        {[...byKind.entries()].map(([kind, list]) => (
          <fieldset key={kind} aria-label={KIND_NAMES[kind]?.en ?? kind} className={styles.group}>
            <div className={styles.groupHead}>
              <span lang="ar" className={styles.groupAr}>
                {KIND_NAMES[kind]?.ar ?? kind}
              </span>
              <span className={styles.groupEn}>{KIND_NAMES[kind]?.en ?? kind}</span>
            </div>
            <div dir="rtl" className={styles.chips} data-stagger="">
              {list.map((r, i) => (
                <button
                  key={r.cx.id}
                  type="button"
                  lang="ar"
                  data-cx=""
                  title={[r.cx.en, r.missing ? `${r.missing} required part(s) still missing` : '']
                    .filter(Boolean)
                    .join(' · ')}
                  aria-pressed={node.construction === r.cx.id}
                  className={`${styles.chip} ${styles.chipNeutral} m-state m-press`}
                  style={staggerIndex(i)}
                  onClick={() => onPick(r.cx.id)}
                >
                  {labelOf(r.cx)}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
        {shown.length === 0 && (
          <p className={styles.empty}>
            {query ? `No construction matches “${query}”.` : 'Search to see every construction.'}
          </p>
        )}
      </div>
      <div className={styles.footer}>
        <button
          type="button"
          className={`${styles.textButton} m-state m-press`}
          aria-pressed={node.construction === null}
          onClick={() => onPick(null)}
        >
          Untyped group
        </button>
      </div>
      <label className={styles.search}>
        <Icon name="search" size={16} />
        <span className="visually-hidden">Search all constructions</span>
        <input
          type="search"
          placeholder="Search all constructions"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
        />
      </label>
    </div>
  );
}
