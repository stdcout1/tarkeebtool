import { caseOfPosition, type IrabLine, type NarrativeLine } from '@tarkeeb/core';
import { Appear } from '../render/appear.tsx';
import { caseStyle } from '../render/caseStyle.ts';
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
  return (
    // The section rises in with its first line; each new line rises in, and a changed line
    // (new key: its text) comes in again. Nothing animates on page load (§5d rows 13–14).
    <Appear as="section" cls="m-rise" aria-label="Generated text" className={styles.section}>
      <div className={styles.header}>
        <h2 className={styles.title}>Generated text</h2>
        <Tabs
          label="Generated text"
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
          {irab.map((l) => {
            const cs = caseStyle(caseOfPosition(l.position));
            return (
              <Appear as="li" cls="m-line" key={`${l.nodeId}:${l.text}`} className={styles.line}>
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
              </Appear>
            );
          })}
        </ol>
      ) : (
        <ol aria-label="Tarkib, bottom-up" className={`${styles.list} ${styles.narrative}`}>
          {narrative.map((l) => (
            <Appear
              as="li"
              cls="m-line"
              key={`${l.nodeId}:${l.text}`}
              className={`${styles.line} ${l.kind === 'word' ? '' : styles.join}`}
            >
              <span aria-hidden="true" className={`${styles.dot} ${styles.summaryDot}`} />
              {/* English sentences with Arabic terms: the browser's bidi isolates each term. */}
              <span dir="auto">{l.text}</span>
            </Appear>
          ))}
        </ol>
      )}
    </Appear>
  );
}
