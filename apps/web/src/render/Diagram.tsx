import { type Analysis, type Case, G, type Layout, layout, relationLabel } from '@tarkeeb/core';
import { useMemo } from 'react';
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

/** Read-only drawing of an analysis: tiles, chips, links and phrases from core's layout. */
export function Diagram({ analysis }: { analysis: Analysis }) {
  const measure = useMeasure();
  const L = useMemo(() => (measure ? layout(analysis, measure) : null), [analysis, measure]);
  if (!L) return <div className={styles.scroller} aria-busy="true" />;

  const segText = new Map(analysis.words.flatMap((w) => w.segments.map((s) => [s.id, s.text])));
  const phraseText = new Map(
    analysis.phrases.map((p) => [p.id, L.phrases.find((g) => g.id === p.id)?.label.text ?? p.tag]),
  );
  const nodeName = (id: string) => segText.get(id) ?? phraseText.get(id) ?? id;
  const labelled = new Set(
    analysis.words.flatMap((w) => w.segments.filter((s) => s.type && s.role).map((s) => s.id)),
  );

  return (
    <div className={styles.scroller}>
      <div
        className={styles.host}
        data-testid="diagram-host"
        style={{ width: L.width, height: L.height }}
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
          return (
            <div
              key={p.id}
              className={styles.part}
              style={{ left: p.x, top: 0, width: p.width, height: G.barY + G.barHeight }}
            >
              <Tile
                className={styles.tile}
                style={{ top: G.tileY, width: p.width }}
                edge={p.roleLabel ? cs.edge : undefined}
                textColour={cs.text}
                labelled={labelled.has(p.id)}
                hiddenWord={p.hidden}
                aria-label={[p.text, p.typeLabel, p.roleLabel].filter(Boolean).join('، ')}
              >
                {p.text}
              </Tile>
              {p.typeLabel && (
                <Chip kind="type" style={{ top: G.typeY }}>
                  {p.typeLabel}
                </Chip>
              )}
              {p.roleLabel && (
                <Chip kind="role" case={p.case} style={{ top: G.roleY }}>
                  {p.roleLabel}
                </Chip>
              )}
              {p.roleLabel && (
                <span
                  aria-hidden="true"
                  className={styles.bar}
                  style={{ top: G.barY, width: barWidth, background: cs.stroke }}
                />
              )}
            </div>
          );
        })}

        {L.phrases.map((p) => (
          <div key={p.id}>
            <div
              lang="ar"
              dir="rtl"
              className={styles.phraseLabel}
              style={{ left: p.label.x, top: p.label.y, width: p.label.width }}
            >
              {p.label.text}
            </div>
            <div
              aria-hidden="true"
              className={styles.dot}
              style={{ left: p.dot.x, top: p.dot.y, width: p.dot.size, height: p.dot.size }}
            />
          </div>
        ))}

        {L.links.map((l) => (
          <div
            key={l.edgeId}
            lang="ar"
            dir="rtl"
            className={styles.linkLabel}
            style={{
              left: l.label.x,
              top: l.label.y,
              width: l.label.width,
              color: caseStyle(l.case).stroke,
            }}
          >
            {l.label.text}
          </div>
        ))}

        <ul className="visually-hidden">
          {analysis.edges.map((e) => (
            <li key={e.id} lang="ar">
              {`${nodeName(e.dep)} ← ${nodeName(e.head)}: ${relationLabel(e.relation)}`}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
