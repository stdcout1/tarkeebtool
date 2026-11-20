import {
  type Case,
  G,
  type Role,
  roles,
  type Segment,
  type Suggestion,
  stripMarks,
} from '@tarkeeb/core';
import { type CSSProperties, useMemo, useState } from 'react';
import { Button } from '../ui/Button.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Kbd } from '../ui/Kbd.tsx';
import { Popover } from '../ui/Popover.tsx';
import styles from './RolePopover.module.css';

type Group = Case | 'follow';

const GROUPS: { id: Group; ar: string; en: string }[] = [
  { id: 'raf', ar: 'مرفوع', en: "raf' · nominative" },
  { id: 'nasb', ar: 'منصوب', en: 'nasb · accusative' },
  { id: 'jarr', ar: 'مجرور', en: 'jarr · genitive' },
  { id: 'jazm', ar: 'مجزوم', en: 'jazm · jussive' },
  { id: 'none', ar: 'مبني', en: 'no case of its own' },
  { id: 'follow', ar: 'تابع', en: "follower · takes its head's colour" },
];

/** Roles shown per group before searching (the rest are a search away). */
const PER_GROUP = 4;

const chipVars = (g: Group): CSSProperties =>
  (g === 'follow'
    ? {
        '--role-edge': 'var(--border-default)',
        '--role-fill': 'var(--surface-paper)',
        '--role-text': 'var(--text-ink)',
      }
    : {
        '--role-edge': `var(--case-${g}-edge)`,
        '--role-fill': `var(--case-${g}-fill)`,
        '--role-text': g === 'none' ? 'var(--text-ink)' : `var(--case-${g}-text)`,
      }) as CSSProperties;

export interface RolePopoverProps {
  segment: Segment;
  suggestion?: Suggestion;
  top: number;
  left: number;
  caretX: number;
  onPick: (roleId: string) => void;
  onAccept: () => void;
  onClose: () => void;
  onBottom: (px: number) => void;
}

export function RolePopover(p: RolePopoverProps) {
  const [query, setQuery] = useState('');
  const q = stripMarks(query.trim().toLowerCase());

  const groups = useMemo(() => {
    const fits = (r: Role) => !p.segment.type || r.types.includes(p.segment.type);
    const match = (r: Role) =>
      !q || stripMarks(r.ar).includes(q) || r.en.toLowerCase().includes(q) || r.id.includes(q);
    return GROUPS.map((g) => {
      const all = roles.filter((r) => r.case === g.id && fits(r) && match(r));
      return { ...g, roles: q ? all : all.slice(0, PER_GROUP) };
    }).filter((g) => g.roles.length > 0);
  }, [p.segment.type, q]);

  const suggested = p.suggestion ? roles.find((r) => r.id === p.suggestion?.role) : undefined;

  return (
    <Popover
      label={`Choose a role for ${p.segment.text}`}
      top={p.top}
      left={p.left}
      width={G.rolePopover.width}
      caretX={p.caretX}
      onClose={p.onClose}
      onBottom={p.onBottom}
    >
      <div className={styles.header}>
        <div className={styles.title}>
          <span className={styles.caption}>Role for</span>
          <span lang="ar" className={styles.word}>
            {p.segment.text}
          </span>
        </div>
        <div className={styles.tools}>
          <label className={styles.search}>
            <Icon name="search" />
            <span className="visually-hidden">Search all roles</span>
            <input
              type="text"
              placeholder="All roles"
              value={query}
              // biome-ignore lint/a11y/noAutofocus: the popover opens for choosing a role; typing searches.
              autoFocus
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !q && p.suggestion) {
                  e.preventDefault();
                  p.onAccept();
                }
              }}
            />
          </label>
          <Button
            variant="ghost"
            iconOnly
            aria-label="Close role menu"
            icon={<Icon name="close" />}
            onClick={p.onClose}
          />
        </div>
      </div>

      {suggested && p.suggestion && !q && (
        <button
          type="button"
          className={styles.suggested}
          style={chipVars(suggested.case === 'follow' ? 'follow' : suggested.case)}
          onClick={p.onAccept}
        >
          <span className={styles.suggestedText}>
            <span className={styles.suggestedCaption}>Suggested</span>
            <span>
              Follows the preposition{' '}
              <span lang="ar" className={styles.inlineAr}>
                {p.suggestion.headText}
              </span>
              , and links to it
            </span>
          </span>
          <span className={styles.suggestedAction}>
            <span lang="ar" className={styles.suggestedChip}>
              {suggested.ar}
            </span>
            <Kbd>Enter</Kbd>
          </span>
        </button>
      )}

      {groups.map((g) => (
        <div key={g.id} className={styles.group}>
          <div className={styles.groupHead}>
            <span
              aria-hidden="true"
              className={g.id === 'follow' ? styles.ring : styles.dot}
              style={
                g.id === 'follow'
                  ? undefined
                  : {
                      background:
                        g.id === 'none' ? 'var(--link-neutral)' : `var(--case-${g.id}-text)`,
                    }
              }
            />
            <span lang="ar" className={styles.groupAr}>
              {g.ar}
            </span>
            <span className={styles.groupEn}>{g.en}</span>
          </div>
          <div dir="rtl" className={styles.roles}>
            {g.roles.map((r) => (
              <button
                key={r.id}
                type="button"
                lang="ar"
                title={r.en}
                className={[
                  styles.role,
                  g.id === 'follow' && styles.follower,
                  (r.id === p.suggestion?.role || r.id === p.segment.role) && styles.current,
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={chipVars(g.id)}
                aria-pressed={r.id === p.segment.role}
                onClick={() => p.onPick(r.id)}
              >
                {r.ar}
              </button>
            ))}
          </div>
        </div>
      ))}
      {groups.length === 0 && <p className={styles.empty}>No role matches “{query}”.</p>}
    </Popover>
  );
}
