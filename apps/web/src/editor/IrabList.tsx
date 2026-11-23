import type { IrabLine } from '@tarkeeb/core';
import { Appear } from '../render/appear.tsx';
import { caseStyle } from '../render/caseStyle.ts';
import styles from './IrabList.module.css';

/** The generated i'rab: one line per part that has a role, plus summary lines. */
export function IrabList({ lines }: { lines: IrabLine[] }) {
  return (
    // The section rises in with its first line; each new line rises in, and a changed line
    // (new key: its text) comes in again. Nothing animates on page load (§5d rows 13–14).
    <Appear as="section" cls="m-rise" aria-label="Generated i'rab" className={styles.section}>
      <div className={styles.header}>
        <h2 className={styles.title}>
          Generated i'rab{' '}
          <span lang="ar" className={styles.titleAr}>
            الإعراب
          </span>
        </h2>
        <span className={styles.hint}>Written from the diagram. It updates as you edit.</span>
      </div>
      <ol dir="rtl" lang="ar" className={styles.list}>
        {lines.map((l, i) => {
          const cs = caseStyle(l.case);
          return (
            <Appear
              as="li"
              cls="m-line"
              key={`${l.segmentId ?? `summary-${i}`}:${l.text}`}
              className={styles.line}
            >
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
    </Appear>
  );
}
