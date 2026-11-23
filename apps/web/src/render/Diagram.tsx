import {
  type Analysis,
  type Case,
  G,
  type Id,
  type Layout,
  layout,
  relationLabel,
  roleById,
  SUGGESTED_CAPTION,
  type Suggestion,
} from '@tarkeeb/core';
import { type ReactNode, useCallback, useMemo, useState } from 'react';
import { Chip } from '../ui/Chip.tsx';
import { Tile } from '../ui/Tile.tsx';
import { caseStyle } from './caseStyle.ts';
import styles from './Diagram.module.css';
import { useMeasure } from './measure.ts';

const ROW_NAMES: Record<Layout['rows'][number]['id'], string> = {
  words: 'Words',
  type: 'Type',
  role: 'Role',
  links: 'Links',
  phrases: 'Phrases',
};

const CASES: Case[] = ['raf', 'nasb', 'jarr', 'jazm', 'none'];
const markerId = (c: Case) => `arrow-${c}`;

export interface DiagramProps {
  analysis: Analysis;
  /** Suggested links, drawn dashed (they are not part of the analysis yet). */
  suggestions?: Suggestion[];
  selected?: Id | null;
  /** Source of a pending Connect/Phrase. */
  pending?: Id | null;
  onPart?: (id: Id) => void;
  onRoleChip?: (id: Id) => void;
  /** Link labels become buttons when set (Erase; accepting a suggestion). */
  onLink?: (edgeId: Id, suggested: boolean) => void;
  onPhrase?: (id: Id) => void;
  onBackground?: () => void;
  /** The part whose label popover is open (for aria-expanded). */
  openPart?: Id | null;
  /** Popovers, positioned in host coordinates. Call `reportBottom` so the host grows to fit. */
  overlay?: (L: Layout, reportBottom: (px: number) => void) => ReactNode;
}

/** The sentence diagram: tiles, chips, links and phrases from core's layout. */
export function Diagram({
  analysis,
  suggestions = [],
  selected = null,
  pending = null,
  onPart,
  onRoleChip,
  onLink,
  onPhrase,
  onBackground,
  openPart = null,
  overlay,
}: DiagramProps) {
  const measure = useMeasure();
  const display = useMemo(
    () =>
      suggestions.length
        ? { ...analysis, edges: [...analysis.edges, ...suggestions.map((s) => s.edge)] }
        : analysis,
    [analysis, suggestions],
  );
  const L = useMemo(() => {
    if (!measure) return null;
    const out = layout(display, measure);
    // A suggestion is drawn in the colour of the role it suggests (the part has no role yet).
    const suggestedCase = new Map(
      suggestions.map((s) => {
        const c = roleById(s.role)?.case;
        return [s.edge.id, c && c !== 'follow' ? c : 'none'] as const;
      }),
    );
    return {
      ...out,
      links: out.links.map((l) =>
        l.suggested ? { ...l, case: suggestedCase.get(l.edgeId) ?? l.case } : l,
      ),
    };
  }, [display, measure, suggestions]);
  const [overlayBottom, setOverlayBottom] = useState(0);
  const reportBottom = useCallback((px: number) => setOverlayBottom(px), []);

  if (!L) return <div className={styles.scroller} aria-busy="true" />;

  const segText = new Map(analysis.words.flatMap((w) => w.segments.map((s) => [s.id, s.text])));
  const phraseText = new Map(L.phrases.map((p) => [p.id, p.label.text]));
  const nodeName = (id: string) => segText.get(id) ?? phraseText.get(id) ?? id;
  const labelled = new Set(
    analysis.words.flatMap((w) => w.segments.filter((s) => s.type && s.role).map((s) => s.id)),
  );
  const height = Math.max(L.height, overlayBottom ? overlayBottom + G.bottomPadding : 0);
  // A part's column (the label popover's anchor) ends at its tile until the type and role rows
  // exist, then at the case bar, so the popover rides down as layers are added.
  const columnHeight = L.rows.some((r) => r.id === 'type' || r.id === 'role')
    ? G.barY + G.barHeight
    : G.tileY + G.tileHeight;

  return (
    <div className={styles.scroller}>
      <div
        className={styles.host}
        data-testid="diagram-host"
        style={{ width: L.width, height }}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) onBackground?.();
        }}
      >
        {L.groups.map((g) => (
          <div
            key={g.wordId}
            aria-hidden="true"
            className={styles.group}
            style={{ left: g.x, top: g.y, width: g.width, height: g.height }}
          />
        ))}

        {L.rows.map((r) => (
          <div key={r.id} aria-hidden="true" className={styles.rowLabel} style={{ top: r.y }}>
            {ROW_NAMES[r.id]}
          </div>
        ))}

        <svg
          className={styles.svg}
          width={L.width}
          height={L.height}
          viewBox={`0 0 ${L.width} ${L.height}`}
          aria-hidden="true"
        >
          <defs>
            {CASES.map((c) => (
              <marker
                key={c}
                id={markerId(c)}
                orient="auto"
                markerWidth="5"
                markerHeight="5"
                refX="2"
                refY="2"
                overflow="visible"
              >
                <path d="M0 0 L4 2 L0 4 Z" style={{ fill: caseStyle(c).stroke, stroke: 'none' }} />
              </marker>
            ))}
          </defs>
          {L.phrases.map((p) => (
            <path key={p.id} d={p.d} style={{ stroke: 'var(--link-neutral)' }} />
          ))}
          {L.links.map((l) => (
            <path
              key={l.edgeId}
              d={l.d}
              className={l.suggested ? styles.suggested : undefined}
              style={{ stroke: caseStyle(l.case).stroke }}
              markerEnd={`url(#${markerId(l.case)})`}
            />
          ))}
        </svg>

        {L.parts.map((p) => {
          const cs = caseStyle(p.case);
          const barWidth = p.width - 2 * G.barInset;
          const roleChip = p.roleLabel ? (
            <Chip kind="role" case={p.case}>
              {p.roleLabel}
            </Chip>
          ) : p.rolePlaceholder ? (
            <Chip kind="rolePlaceholder">{'الدور؟'}</Chip>
          ) : null;
          return (
            <div
              key={p.id}
              data-part-column={p.id}
              className={styles.part}
              style={{ left: p.x, top: 0, width: p.width, height: columnHeight }}
            >
              <Tile
                className={styles.tile}
                style={{ top: G.tileY, width: p.width }}
                edge={p.roleLabel ? cs.edge : undefined}
                textColour={cs.text}
                labelled={labelled.has(p.id)}
                selected={selected === p.id}
                pending={pending === p.id}
                hiddenWord={p.hidden}
                inBank={analysis.notes[p.id] !== undefined}
                aria-label={[p.text, p.typeLabel, p.roleLabel].filter(Boolean).join(', ')}
                data-part-id={p.id}
                aria-haspopup={onPart ? 'dialog' : undefined}
                aria-expanded={onPart ? openPart === p.id : undefined}
                onClick={onPart ? () => onPart(p.id) : undefined}
              >
                {p.text}
              </Tile>
              {p.typeLabel && (
                <Chip kind="type" style={{ top: G.typeY }}>
                  {p.typeLabel}
                </Chip>
              )}
              {roleChip &&
                (onRoleChip ? (
                  <button
                    type="button"
                    className={styles.chipButton}
                    style={{ top: G.roleY }}
                    aria-label={`Role for ${p.text}: ${p.roleLabel || 'not set'}`}
                    onClick={() => onRoleChip(p.id)}
                  >
                    {roleChip}
                  </button>
                ) : (
                  <span className={styles.chipSlot} style={{ top: G.roleY }}>
                    {roleChip}
                  </span>
                ))}
              {(p.roleLabel || p.typeLabel) && (
                <span
                  aria-hidden="true"
                  className={styles.bar}
                  style={{
                    top: G.barY,
                    width: barWidth,
                    background: p.roleLabel ? cs.stroke : 'var(--border-subtle)',
                  }}
                />
              )}
            </div>
          );
        })}

        {L.phrases.map((p) => {
          const box = { left: p.label.x, top: p.label.y, width: p.label.width };
          return (
            <div key={p.id}>
              {onPhrase ? (
                <button
                  type="button"
                  lang="ar"
                  dir="rtl"
                  className={`${styles.phraseLabel} ${pending === p.id ? styles.pendingLabel : ''}`}
                  style={box}
                  onClick={() => onPhrase(p.id)}
                >
                  {p.label.text}
                </button>
              ) : (
                <div lang="ar" dir="rtl" className={styles.phraseLabel} style={box}>
                  {p.label.text}
                </div>
              )}
              <div
                aria-hidden="true"
                className={styles.dot}
                style={{ left: p.dot.x, top: p.dot.y, width: p.dot.size, height: p.dot.size }}
              />
            </div>
          );
        })}

        {L.links.map((l) => {
          const cs = caseStyle(l.case);
          const style = {
            left: l.label.x,
            top: l.label.y,
            width: l.label.width,
            color: cs.stroke,
            borderColor: l.suggested ? cs.edge : undefined,
          };
          const body = l.suggested ? (
            <>
              <span lang="ar">{l.label.text}</span>
              <span className={styles.suggestedCaption}>{SUGGESTED_CAPTION}</span>
            </>
          ) : (
            l.label.text
          );
          const cls = `${styles.linkLabel} ${l.suggested ? styles.suggestedLabel : ''}`;
          return onLink ? (
            <button
              key={l.edgeId}
              type="button"
              lang={l.suggested ? undefined : 'ar'}
              className={cls}
              style={style}
              onClick={() => onLink(l.edgeId, l.suggested)}
            >
              {body}
            </button>
          ) : (
            <div key={l.edgeId} lang={l.suggested ? undefined : 'ar'} className={cls} style={style}>
              {body}
            </div>
          );
        })}

        {overlay?.(L, reportBottom)}

        <ul className="visually-hidden">
          {display.edges.map((e) => (
            <li key={e.id} lang="ar">
              {`${e.status === 'suggested' ? 'Suggested: ' : ''}${nodeName(e.dep)} ← ${nodeName(e.head)}: ${relationLabel(e.relation)}`}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
