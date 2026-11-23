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
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chip } from '../ui/Chip.tsx';
import { DUR, useReducedMotion } from '../ui/motion.ts';
import { Tile } from '../ui/Tile.tsx';
import { Appear, AppearProvider } from './appear.tsx';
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
  /** The phrase whose popover is open (for aria-expanded). */
  openPhrase?: Id | null;
  /** Popovers, positioned in host coordinates. Call `reportBottom` so the host grows to fit. */
  overlay?: (L: Layout, reportBottom: (px: number) => void) => ReactNode;
}

/**
 * Links are hidden while the words move to new places (split, insert, erase and their undo), then
 * fade in at their final positions, so they are never seen stretched (§5e F).
 */
function useRelayout(L: Layout | null): boolean {
  const reduced = useReducedMotion();
  const key = L ? L.parts.map((p) => `${p.id}:${p.x}`).join('|') : '';
  const last = useRef(key);
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    if (!key) return;
    if (!last.current) {
      last.current = key;
      return;
    }
    if (key === last.current) return;
    last.current = key;
    if (reduced) return;
    setMoving(true);
    const t = window.setTimeout(() => setMoving(false), DUR.moderate);
    return () => window.clearTimeout(t);
  }, [key, reduced]);
  return moving;
}

/** The sentence diagram: tiles, chips, links and phrases from core's layout. */
export function Diagram(props: DiagramProps) {
  const measure = useMeasure();
  // Nothing animates until the first real layout has been shown.
  return (
    <AppearProvider ready={measure !== null}>
      <DiagramBody {...props} measure={measure} />
    </AppearProvider>
  );
}

function DiagramBody({
  analysis,
  suggestions = [],
  selected = null,
  pending = null,
  onPart,
  onRoleChip,
  onLink,
  onPhrase,
  openPhrase,
  onBackground,
  openPart = null,
  overlay,
  measure,
}: DiagramProps & { measure: ReturnType<typeof useMeasure> }) {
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
  const moving = useRelayout(L);

  if (!L) return <div className={styles.scroller} aria-busy="true" />;

  const segText = new Map(analysis.words.flatMap((w) => w.segments.map((s) => [s.id, s.text])));
  const phraseText = new Map(L.phrases.map((p) => [p.id, p.label.text]));
  const nodeName = (id: string) => segText.get(id) ?? phraseText.get(id) ?? id;
  /** The words a phrase spans, for its label's accessible name. */
  const phraseWords = (id: string) => {
    const ph = analysis.phrases.find((x) => x.id === id);
    const order = L.parts.map((x) => x.id); // reading order
    const [i = 0, j = 0] = ph ? [order.indexOf(ph.from), order.indexOf(ph.to)] : [];
    return order
      .slice(Math.min(i, j), Math.max(i, j) + 1)
      .map((x) => segText.get(x))
      .join(' ');
  };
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
      {/* Height comes from core layout, so the card grows (and shrinks on undo) smoothly. */}
      <div
        className={`${styles.host} m-grow`}
        data-testid="diagram-host"
        style={{ width: L.width, height }}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) onBackground?.();
        }}
      >
        {L.groups.map((g) => (
          <Appear
            key={g.wordId}
            as="div"
            cls="m-fade"
            aria-hidden="true"
            className={`${styles.group} m-move`}
            style={{
              transform: `translateX(${g.x}px)`,
              top: g.y,
              width: g.width,
              height: g.height,
            }}
          />
        ))}

        {L.rows.map((r) => (
          <Appear
            key={r.id}
            as="div"
            cls="m-rise"
            aria-hidden="true"
            className={styles.rowLabel}
            style={{ top: r.y }}
          >
            {ROW_NAMES[r.id]}
          </Appear>
        ))}

        <div
          key={moving ? 'moving' : 'still'}
          className={`${styles.links} ${moving ? styles.linksMoving : 'm-fade'}`}
        >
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
                  <path
                    d="M0 0 L4 2 L0 4 Z"
                    style={{ fill: caseStyle(c).stroke, stroke: 'none' }}
                  />
                </marker>
              ))}
            </defs>
            {L.phrases.map((p) => (
              <Appear
                key={p.id}
                as="path"
                cls="m-fade"
                d={p.d}
                style={{ stroke: 'var(--link-neutral)' }}
              />
            ))}
            {L.links.map((l) => (
              // Never drawn on: a link fades in; accepting a suggestion swaps dashed for solid.
              <Appear
                key={l.edgeId}
                as="path"
                cls="m-fade"
                d={l.d}
                className={`${l.suggested ? styles.suggested : ''} ${styles.linkPath}`}
                style={{ stroke: caseStyle(l.case).stroke }}
                markerEnd={`url(#${markerId(l.case)})`}
              />
            ))}
          </svg>

          {L.phrases.map((p) => {
            // A phrase with a role is drawn in its case colours, like a role chip.
            const cs = p.case === 'none' ? undefined : caseStyle(p.case);
            const box = {
              left: p.label.x,
              top: p.label.y,
              width: p.label.width,
              color: cs?.text,
              borderColor: cs?.edge,
              background: cs?.fill,
            };
            return (
              <div key={p.id}>
                {onPhrase ? (
                  <button
                    type="button"
                    lang="ar"
                    dir="rtl"
                    data-phrase-label={p.id}
                    aria-haspopup="dialog"
                    aria-expanded={openPhrase === p.id}
                    aria-label={`Phrase ${p.label.text}: ${phraseWords(p.id)}`}
                    className={`${styles.phraseLabel} ${pending === p.id ? styles.pendingLabel : ''} ${p.tag ? '' : styles.phraseUnclassified} m-state m-press`}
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
                  style={{
                    left: p.dot.x,
                    top: p.dot.y,
                    width: p.dot.size,
                    height: p.dot.size,
                    background: cs?.stroke,
                  }}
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
            // Which nodes the link joins (for tests and debugging).
            const ends = { 'data-dep': l.dep, 'data-head': l.head };
            return onLink ? (
              <Appear
                key={l.edgeId}
                as="button"
                cls="m-fade"
                type="button"
                lang={l.suggested ? undefined : 'ar'}
                className={`${cls} m-press`}
                style={style}
                {...ends}
                onClick={() => onLink(l.edgeId, l.suggested)}
              >
                {body}
              </Appear>
            ) : (
              <Appear
                key={l.edgeId}
                as="div"
                cls="m-fade"
                lang={l.suggested ? undefined : 'ar'}
                className={cls}
                style={style}
                {...ends}
              >
                {body}
              </Appear>
            );
          })}
        </div>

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
          // A changed role re-keys the chip, so it lands again (§5d row 9).
          const chipKey = p.roleLabel || 'placeholder';
          return (
            <Appear
              key={p.id}
              as="div"
              cls="m-fade"
              data-part-column={p.id}
              className={`${styles.part} m-move`}
              style={{
                transform: `translateX(${p.x}px)`,
                width: p.width,
                height: columnHeight,
              }}
            >
              <Tile
                className={`${styles.tile} m-tile m-press`}
                style={{ top: G.tileY, width: p.width }}
                edge={p.roleLabel ? cs.edge : undefined}
                textColour={cs.text}
                labelled={labelled.has(p.id)}
                typed={!!p.typeLabel}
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
                <Appear as="span" cls="m-rise" className={styles.slot} style={{ top: G.typeY }}>
                  <Chip kind="type">{p.typeLabel}</Chip>
                </Appear>
              )}
              {roleChip &&
                (onRoleChip ? (
                  <Appear
                    key={chipKey}
                    as="button"
                    cls={p.roleLabel ? 'm-land' : 'm-rise'}
                    type="button"
                    className={`${styles.chipButton} m-press`}
                    style={{ top: G.roleY }}
                    aria-label={`Role for ${p.text}: ${p.roleLabel || 'not set'}`}
                    onClick={() => onRoleChip(p.id)}
                  >
                    {roleChip}
                  </Appear>
                ) : (
                  <Appear
                    key={chipKey}
                    as="span"
                    cls={p.roleLabel ? 'm-land' : 'm-rise'}
                    className={styles.chipSlot}
                    style={{ top: G.roleY }}
                  >
                    {roleChip}
                  </Appear>
                ))}
              {(p.roleLabel || p.typeLabel) && (
                <Appear
                  as="span"
                  cls="m-rise"
                  aria-hidden="true"
                  className={styles.bar}
                  style={{
                    top: G.barY,
                    width: barWidth,
                    background: p.roleLabel ? cs.stroke : 'var(--border-subtle)',
                  }}
                />
              )}
            </Appear>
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
