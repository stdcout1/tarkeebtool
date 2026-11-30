import { caseOfPosition, type IrabLine, type NarrativeLine } from '@tarkeeb/core';
import { useMemo } from 'react';
import { Appear } from '../render/appear.tsx';
import { caseStyle } from '../render/caseStyle.ts';
import { Crossfade } from '../ui/Crossfade.tsx';
import { ROW_EXIT, useExitList, useReducedMotion } from '../ui/motion.ts';
import { Tabs } from '../ui/Tabs.tsx';
import styles from './GeneratedText.module.css';

/**
 * Text projected from the analysis (spec §10.5–10.6): the word-by-word iʿrāb (Arab-world style:
 * a group's role on its head word) and the tarkīb narrative (Solving Tarkeeb style: every word,
 * then one sentence per join, bottom-up). Both only render what the learner built.
 */
export function GeneratedText({
  irab,
  narrative,
  tab,
  onTab,
}: {
  irab: IrabLine[];
  narrative: NarrativeLine[];
  tab: 'irab' | 'tarkib';
  onTab: (t: 'irab' | 'tarkib') => void;
}) {
  const exit = useReducedMotion() ? 0 : ROW_EXIT;
  const irabKeyed = useMemo(
    () => keyed(irab, (l) => `${l.nodeId}:${l.label === null ? 's' : 'w'}`),
    [irab],
  );
  const narrativeKeyed = useMemo(
    () => keyed(narrative, (l) => `${l.nodeId}:${l.kind}`),
    [narrative],
  );
  const irabRows = useExitList(irabKeyed, keyOf, exit);
  const narrativeRows = useExitList(narrativeKeyed, keyOf, exit);
  return (
    // The section rises in with its first line; each new line rises in, a changed line
    // crossfades, a removed one fades and collapses. Nothing animates on page load (§5d 13–14).
    <Appear as="section" cls="m-rise" aria-label="Generated text" className={styles.section}>
      <div className={styles.header}>
        <h2 className={styles.title}>Generated text</h2>
        <Tabs
          label="Generated text"
          className={styles.tabs}
          value={tab}
          onChange={(id) => onTab(id as 'irab' | 'tarkib')}
          items={[
            { id: 'irab', label: "I'rab", labelAr: 'الإعراب' },
            { id: 'tarkib', label: 'Tarkib', labelAr: 'التركيب' },
          ]}
        />
      </div>
      {tab === 'irab' ? (
        <ol dir="rtl" lang="ar" aria-label="I'rab, word by word" className={styles.list}>
          {irabRows.map(({ item: l, key, exiting }) => {
            const cs = caseStyle(caseOfPosition(l.position));
            return (
              <Appear
                as="li"
                cls="m-line"
                key={key}
                className={`${styles.line} m-xfade`}
                {...(exiting ? { 'data-exit': '', 'aria-hidden': true } : {})}
              >
                <Crossfade text={l.text}>
                  <span
                    aria-hidden="true"
                    className={`${styles.dot} ${l.label === null ? styles.summaryDot : ''}`}
                    style={l.label === null ? undefined : { background: cs.stroke }}
                  />
                  <span>
                    {l.label !== null && (
                      <b className={styles.label} style={{ color: cs.text }}>
                        {l.label}:
                      </b>
                    )}{' '}
                    {l.body}
                  </span>
                </Crossfade>
              </Appear>
            );
          })}
        </ol>
      ) : (
        <ol aria-label="Tarkib, bottom-up" className={`${styles.list} ${styles.narrative}`}>
          {narrativeRows.map(({ item: l, key, exiting }) => (
            <Appear
              as="li"
              cls="m-line"
              key={key}
              className={`${styles.line} ${l.kind === 'join' || l.kind === 'sentence' ? styles.join : ''} m-xfade`}
              {...(exiting ? { 'data-exit': '', 'aria-hidden': true } : {})}
            >
              <Crossfade text={l.text}>
                <span aria-hidden="true" className={`${styles.dot} ${styles.summaryDot}`} />
                {/* English sentences with Arabic terms: the browser's bidi isolates each term. */}
                <span dir="auto">{l.text}</span>
              </Crossfade>
            </Appear>
          ))}
        </ol>
      )}
    </Appear>
  );
}

const keyOf = (l: { key: string }) => l.key;

/** Gives each line a stable key: its base, plus a counter when a base repeats. */
function keyed<T>(lines: T[], base: (l: T) => string): (T & { key: string })[] {
  const seen = new Map<string, number>();
  return lines.map((l) => {
    const b = base(l);
    const n = seen.get(b) ?? 0;
    seen.set(b, n + 1);
    return { ...l, key: n ? `${b}#${n}` : b };
  });
}
