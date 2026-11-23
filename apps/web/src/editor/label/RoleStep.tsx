import {
  type Role,
  type RoleGroupId,
  roleById,
  rolesFor,
  type Suggestion,
  type WordType,
} from '@tarkeeb/core';
import { type CSSProperties, useEffect, useRef } from 'react';
import { Icon } from '../../ui/Icon.tsx';
import { Kbd } from '../../ui/Kbd.tsx';
import { staggerIndex } from '../../ui/motion.ts';
import styles from './LabelPopover.module.css';
import { dispatch } from './runtime.ts';

/** Chip colours: the role's case. Followers are drawn in `none` colours until linked. */
const chipVars = (r: Role): CSSProperties => {
  const c = r.case === 'follow' ? 'none' : r.case;
  return {
    '--role-edge': `var(--case-${c}-edge)`,
    '--role-fill': `var(--case-${c}-fill)`,
    '--role-text': c === 'none' ? 'var(--text-ink)' : `var(--case-${c}-text)`,
  } as CSSProperties;
};

const dotStyle = (g: RoleGroupId): CSSProperties | undefined =>
  g === 'follow'
    ? undefined
    : {
        background:
          g === 'fil' || g === 'harf' || g === 'none'
            ? 'var(--case-none-edge)'
            : `var(--case-${g}-text)`,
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

/** What the step's choices do. The label flow is the default; the phrase popover passes its own. */
export interface RoleStepActions {
  pick: (roleId: string, link?: { head: string; relation: string }) => void;
  back: () => void;
  query: (q: string) => void;
}

const flowActions: RoleStepActions = {
  pick: (roleId, link) => dispatch({ type: 'PICK_ROLE', roleId, link }),
  back: () => dispatch({ type: 'BACK' }),
  query: (query) => dispatch({ type: 'SET_QUERY', query }),
};

/** Role step (§4d): the type's common roles by group, a search field for the rest. */
export function RoleStep({
  nodeId,
  current,
  type,
  query,
  suggestion,
  active,
  actions = flowActions,
}: {
  /** The part or phrase being labelled (focus moves to the first chip when it changes). */
  nodeId: string;
  /** Its current role, shown pressed. */
  current: string | undefined;
  type: WordType;
  query: string;
  suggestion: Suggestion | undefined;
  active: boolean;
  actions?: RoleStepActions;
}) {
  const root = useRef<HTMLDivElement>(null);
  const groups = rolesFor(type, query);
  const suggested = suggestion ? roleById(suggestion.role) : undefined;

  // Focus the first option (the Suggested chip when there is one) on open and on a glide.
  const focusOn = active ? nodeId : null;
  useEffect(() => {
    if (focusOn) {
      root.current?.querySelector<HTMLElement>('[data-role-chip]')?.focus({ preventScroll: true });
    }
  }, [focusOn]);

  const pick = actions.pick;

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
      {suggested && suggestion && !query && (
        <div className={styles.suggestedRow} data-stagger="">
          <span className={styles.caption} style={staggerIndex(0)}>
            Suggested
          </span>
          <button
            type="button"
            lang="ar"
            data-role-chip=""
            tabIndex={roving++ === 0 ? 0 : -1}
            className={`${styles.chip} ${styles.chipSuggested} m-state m-press`}
            style={{ ...chipVars(suggested), ...staggerIndex(0) }}
            title={`Follows ${suggestion.headText} and links to it`}
            onClick={() =>
              pick(suggested.id, { head: suggestion.edge.head, relation: suggestion.edge.relation })
            }
          >
            {suggested.ar}
            <Kbd className={styles.chipKey}>Enter</Kbd>
          </button>
        </div>
      )}

      {groups.map((g) => (
        <fieldset
          key={g.id}
          aria-label={`${g.ar}, ${g.en.split(' · ').at(-1)}`}
          className={styles.group}
        >
          <div className={styles.groupHead}>
            <span
              aria-hidden="true"
              className={g.id === 'follow' ? styles.ring : styles.dot}
              style={dotStyle(g.id)}
            />
            <span lang="ar" className={styles.groupAr}>
              {g.ar}
            </span>
            <span className={styles.groupEn}>{g.en}</span>
          </div>
          <div dir="rtl" className={styles.chips} data-stagger="">
            {g.roles.map((r, i) => (
              <button
                key={r.id}
                type="button"
                lang="ar"
                data-role-chip=""
                tabIndex={roving++ === 0 ? 0 : -1}
                title={r.en}
                aria-pressed={current === r.id}
                className={`${styles.chip} m-state m-press`}
                style={{ ...chipVars(r), ...staggerIndex(i) }}
                onClick={() => pick(r.id)}
              >
                {r.ar}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      {groups.length === 0 && <p className={styles.empty}>No role matches “{query}”.</p>}

      <label className={styles.search}>
        <Icon name="search" size={16} />
        <span className="visually-hidden">Search all roles</span>
        <input
          type="search"
          placeholder="Search all roles"
          value={query}
          onChange={(e) => actions.query(e.target.value)}
        />
      </label>
    </div>
  );
}
