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
import { useMemo } from 'react';
import { usePhone } from '../../ui/breakpoints.ts';
import { type SearchGroup, SearchMenu } from '../../ui/SearchMenu.tsx';
import { useDoc, useUi } from '../store.ts';
import { groupLabelled } from '../vimRuntime.ts';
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
 * an untyped group), then its role in its parent. Both steps are search first. After the role,
 * the next group or slot that needs work opens by itself (A · Vim).
 */
export function GroupPopover({
  view,
  id,
  step,
  query,
  state = 'enter',
}: {
  view: View;
  id: Id;
  step: 'construction' | 'role';
  query: string;
  state?: 'enter' | 'exit';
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
  const active = state === 'enter';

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
      state={state}
    >
      {step === 'construction' ? (
        <ConstructionStep
          key="construction"
          view={view}
          node={node}
          query={query}
          active={active}
          onQuery={(q) => set({ query: q })}
          onPick={(cx) => {
            if (cx !== node.construction)
              apply({ op: 'construction.set', nodeId: id, construction: cx });
            // The sentence under the text root, or a root, may still take a role (ابتدائية…).
            if (parent) set({ step: 'role', query: '' });
            else {
              close();
              groupLabelled(id);
            }
          }}
        />
      ) : (
        <RoleStep
          key="role"
          view={view}
          filler={node}
          parentId={parent?.parent.id}
          current={parent?.child.role}
          query={query}
          active={active}
          actions={{
            pick: (roleId) => {
              apply(setRoleOp(view, id, roleId));
              close();
              groupLabelled(id);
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
  active,
  onQuery,
  onPick,
}: {
  view: View;
  node: CompositionNode;
  query: string;
  active: boolean;
  onQuery: (q: string) => void;
  onPick: (cx: string | null) => void;
}) {
  const phone = usePhone();
  const kids = view.children(node);
  const ranked = useMemo(() => constructionsFor(kids), [kids]);
  const shown = useMemo(() => {
    if (query.trim()) {
      // Best match first (the shared search), the content-model fit breaking ties.
      return searchTerms(
        ranked.map((r) => r.cx),
        query,
      ).map((cx) => ranked.find((r) => r.cx.id === cx.id) as (typeof ranked)[number]);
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

  // Search results stay one ranked list; the fitting set is grouped by kind.
  const groups: SearchGroup[] = [];
  // In a phone's sheet a construction is a 56 px row: its English muted at the start, the Arabic
  // at the end (mobile §4b, frame G); elsewhere a chip, the English in its title.
  const option = (r: (typeof shown)[number]) => ({
    id: r.cx.id,
    label: phone ? (
      <>
        <span className={styles.rowEn}>{r.cx.en}</span>
        <span lang="ar" className={styles.rowAr}>
          {labelOf(r.cx)}
        </span>
      </>
    ) : (
      labelOf(r.cx)
    ),
    name: labelOf(r.cx),
    lang: phone ? undefined : 'ar',
    title: [r.cx.en, r.missing ? `${r.missing} required part(s) still missing` : '']
      .filter(Boolean)
      .join(' · '),
    current: node.construction === r.cx.id,
    className: phone ? styles.row : `${styles.chip} ${styles.chipNeutral}`,
    data: { 'data-cx': '' },
  });
  if (query.trim()) {
    groups.push({ id: 'matches', name: 'Matches', options: shown.map(option) });
  } else {
    for (const r of shown) {
      let g = groups.find((x) => x.id === r.cx.kind);
      if (!g) {
        const names = KIND_NAMES[r.cx.kind];
        g = {
          id: r.cx.kind,
          name: names?.en ?? r.cx.kind,
          head: (
            <>
              <span lang="ar" className={styles.groupAr}>
                {names?.ar ?? r.cx.kind}
              </span>
              <span className={styles.groupEn}>{names?.en ?? r.cx.kind}</span>
            </>
          ),
          options: [],
        };
        groups.push(g);
      }
      g.options.push(option(r));
    }
  }
  // "Untyped group" is always on offer (spec §13.2), last.
  groups.push({
    id: 'untyped',
    name: 'Untyped group',
    // In the sheet's rows the option says it; a heading over it would say it twice.
    head: phone ? <span className="visually-hidden">Untyped group</span> : undefined,
    options: [
      {
        id: 'untyped',
        label: 'Untyped group',
        name: 'Untyped group',
        current: node.construction === null,
        className: styles.textButton,
      },
    ],
  });

  return (
    <SearchMenu
      groups={groups}
      layout={phone ? 'list' : 'chips'}
      dir={phone ? 'ltr' : 'rtl'}
      query={query}
      onQuery={onQuery}
      onPick={(cx) => onPick(cx === 'untyped' ? null : cx)}
      label="Search all constructions"
      placeholder="Search constructions: جملة فعلية, jar majrur or clause"
      focusKey={active ? node.id : null}
      empty={
        <p className={styles.empty}>
          {query ? `No construction matches “${query}”.` : 'Search to see every construction.'}
        </p>
      }
    />
  );
}
