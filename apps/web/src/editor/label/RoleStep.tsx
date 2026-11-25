import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  caseOfPosition,
  type FitResult,
  familyOf,
  fitRank,
  type Id,
  labelOf,
  type Node,
  type Role,
  registry,
  roleFit,
  rolesOfferedBy,
  searchTerms,
  TARKIB,
  type View,
} from '@tarkeeb/core';
import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../app/api.ts';
import { Icon } from '../../ui/Icon.tsx';
import { staggerIndex } from '../../ui/motion.ts';
import styles from './LabelPopover.module.css';
import { dispatch } from './runtime.ts';

const ROLE_USAGE = ['role-usage'];

/** Loads role usage (gap G17) ahead of the role menus; the editor calls it once. */
export function usePrefetchRoleUsage() {
  useQuery({ queryKey: ROLE_USAGE, queryFn: api.roleUsage, staleTime: 60_000, retry: false });
}

/** Chip colours: the role's case. Followers and case-by-construction roles are drawn neutral. */
const chipVars = (r: Role): CSSProperties => {
  const c = caseOfPosition(
    r.case === 'follows' || r.case === 'by_construction' ? undefined : (r.case as never),
  );
  return {
    '--role-edge': `var(--case-${c}-edge)`,
    '--role-fill': `var(--case-${c}-fill)`,
    '--role-text': c === 'none' ? 'var(--text-ink)' : `var(--case-${c}-text)`,
  } as CSSProperties;
};

const FIT_NOTE: Record<FitResult['fit'], string> = {
  fits: '',
  notes: 'fits, with notes',
  unlisted: 'not listed in the registry for this filler',
};

/** Arrow keys over the chips (§3c): ←/→ along reading order (RTL), ↑/↓ to the nearest chip in
 * the row above or below. */
function moveFocus(chips: HTMLElement[], from: HTMLElement, key: string): HTMLElement | undefined {
  const i = chips.indexOf(from);
  if (key === 'ArrowLeft') return chips[Math.min(chips.length - 1, i + 1)];
  if (key === 'ArrowRight') return chips[Math.max(0, i - 1)];
  const r = from.getBoundingClientRect();
  const down = key === 'ArrowDown';
  const cx = r.left + r.width / 2;
  let best: HTMLElement | undefined;
  let score = Number.POSITIVE_INFINITY;
  for (const c of chips) {
    const b = c.getBoundingClientRect();
    const dy = down ? b.top - r.top : r.top - b.top;
    if (dy <= 1) continue;
    const s = dy * 1000 + Math.abs(b.left + b.width / 2 - cx);
    if (s < score) {
      score = s;
      best = c;
    }
  }
  return best;
}

/** What the step's choices do. The label flow is the default; the group popover passes its own. */
export interface RoleStepActions {
  pick: (roleId: string) => void;
  back: () => void;
  query: (q: string) => void;
}

const flowActions: RoleStepActions = {
  pick: (roleId) => dispatch({ type: 'PICK_ROLE', roleId }),
  back: () => dispatch({ type: 'BACK' }),
  query: (query) => dispatch({ type: 'SET_QUERY', query }),
};

export interface RoleGroup {
  id: string;
  ar: string;
  en: string;
  roles: { role: Role; fit: FitResult }[];
}

/**
 * The role menu for a filler (spec §7, §12.4): roles its parent's construction offers first
 * ("fits here"), then the registry's core roles that accept the filler, by family. The search
 * field finds every role. Nothing is hidden for good and nothing is refused: fit is advice.
 * "Fits here" and search results rank by fit, then by how often the learner has used them
 * (`usage`, gap G17); family groups rank by use alone. Ties keep registry order.
 */
export function roleMenu(
  view: View,
  filler: Node,
  parentId: Id | undefined,
  query: string,
  usage: Readonly<Record<string, number>> = {},
): RoleGroup[] {
  const parent = parentId ? view.doc.nodes[parentId] : undefined;
  const cx = parent?.kind === 'composition' ? parent.construction : null;
  const fitOf = (r: Role) => roleFit(view, r, filler, parentId);
  const used = (r: Role) => usage[r.id] ?? 0;
  const byFit = (a: { role: Role; fit: FitResult }, b: { role: Role; fit: FitResult }) =>
    fitRank(a.fit.fit) - fitRank(b.fit.fit) || used(b.role) - used(a.role);

  if (query.trim()) {
    const found = searchTerms(registry.roles, query).map((role) => ({ role, fit: fitOf(role) }));
    return familyGroups(found.sort(byFit));
  }
  const offered = rolesOfferedBy(cx)
    .map((role) => ({ role, fit: fitOf(role) }))
    .filter((x) => x.fit.fit !== 'unlisted');
  const here = new Set(offered.map((x) => x.role.id));
  const rest = registry.roles
    .filter((r) => r.status === 'core' && !here.has(r.id))
    .map((role) => ({ role, fit: fitOf(role) }))
    .filter((x) => x.fit.fit !== 'unlisted');
  const out: RoleGroup[] = [];
  if (offered.length) {
    out.push({ id: 'here', ar: 'في هذا التركيب', en: 'fits here', roles: offered.sort(byFit) });
  }
  // Family groups keep registry order, except that roles the learner uses come first.
  return [...out, ...familyGroups(rest.sort((a, b) => used(b.role) - used(a.role)))];
}

function familyGroups(xs: { role: Role; fit: FitResult }[]): RoleGroup[] {
  return registry.families
    .map((f) => ({
      id: f.id,
      ar: f.ar,
      en: f.en ?? '',
      roles: xs.filter((x) => x.role.family === f.id),
    }))
    .filter((g) => g.roles.length > 0);
}

/** Role step (§4d): the menu above, a search field for the rest. */
export function RoleStep({
  view,
  filler,
  parentId,
  current,
  query,
  active,
  actions = flowActions,
}: {
  view: View;
  /** The part or group being given a role (focus moves to the first chip when it changes). */
  filler: Node;
  parentId: Id | undefined;
  /** Its current role, shown pressed. */
  current: string | null | undefined;
  query: string;
  active: boolean;
  actions?: RoleStepActions;
}) {
  const root = useRef<HTMLDivElement>(null);
  // Usage as it was when the menu opened (the editor prefetches it): chips never reorder under
  // the pointer. Without it (offline, previews) the menu keeps registry order.
  const qc = useQueryClient();
  const [usage] = useState(() => qc.getQueryData<Record<string, number>>(ROLE_USAGE));
  const groups = useMemo(
    () => roleMenu(view, filler, parentId, query, usage),
    [view, filler, parentId, query, usage],
  );

  const focusOn = active ? filler.id : null;
  useEffect(() => {
    if (focusOn) {
      root.current?.querySelector<HTMLElement>('[data-role-chip]')?.focus({ preventScroll: true });
    }
  }, [focusOn]);

  let roving = 0;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: arrow keys and Backspace work wherever focus is inside the step.
    <div
      ref={root}
      className={styles.roleStep}
      onKeyDown={(e) => {
        const target = e.target as HTMLElement;
        const inSearch = target.tagName === 'INPUT';
        if (e.key === 'Backspace' && !inSearch) {
          e.preventDefault();
          actions.back();
          return;
        }
        if (inSearch || !target.hasAttribute('data-role-chip')) return;
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
        e.preventDefault();
        const chips = [...(root.current?.querySelectorAll<HTMLElement>('[data-role-chip]') ?? [])];
        moveFocus(chips, target, e.key)?.focus();
      }}
      onFocus={(e) => {
        // Roving tabindex: the focused chip is the one Tab comes back to.
        const t = e.target as HTMLElement;
        if (!t.hasAttribute('data-role-chip')) return;
        for (const c of root.current?.querySelectorAll<HTMLElement>('[data-role-chip]') ?? []) {
          c.tabIndex = c === t ? 0 : -1;
        }
      }}
    >
      <div className={styles.groups}>
        {groups.map((g) => (
          <fieldset key={g.id} aria-label={`${g.ar}, ${g.en}`} className={styles.group}>
            <div className={styles.groupHead}>
              <span lang="ar" className={styles.groupAr}>
                {g.ar}
              </span>
              <span className={styles.groupEn}>{g.en || familyOf(g.id)?.en}</span>
            </div>
            <div dir="rtl" className={styles.chips} data-stagger="">
              {g.roles.map(({ role: r, fit }, i) => {
                const note = FIT_NOTE[fit.fit];
                return (
                  <button
                    key={r.id}
                    type="button"
                    lang="ar"
                    data-role-chip=""
                    data-fit={fit.fit}
                    tabIndex={roving++ === 0 ? 0 : -1}
                    title={[r.en, note].filter(Boolean).join(' · ')}
                    aria-pressed={current === r.id}
                    aria-label={`${labelOf(r, TARKIB)}${note ? `, ${note}` : ''}`}
                    className={`${styles.chip} ${fit.fit === 'unlisted' ? styles.chipUnlisted : ''} m-state m-press`}
                    style={{ ...chipVars(r), ...staggerIndex(i) }}
                    onClick={() => actions.pick(r.id)}
                  >
                    {labelOf(r, TARKIB)}
                    {fit.fit === 'notes' && (
                      <span aria-hidden="true" className={styles.fitMark}>
                        •
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
        {groups.length === 0 && (
          <p className={styles.empty}>
            No role matches “{query}”.{' '}
            <Link to={`/terms?kind=role&ar=${encodeURIComponent(query.trim())}`}>
              Add it to my terms
            </Link>
          </p>
        )}
      </div>

      <label className={styles.search}>
        <Icon name="search" size={16} />
        <span className="visually-hidden">Search all roles</span>
        <input
          type="search"
          placeholder="Search all roles (Arabic, English or id)"
          value={query}
          onChange={(e) => actions.query(e.target.value)}
        />
      </label>
    </div>
  );
}
