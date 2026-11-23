import { type Analysis, analysisStatus, generateIrab, progress } from '@tarkeeb/core';
import { type ReactNode, useMemo } from 'react';
import { AppearProvider } from '../render/appear.tsx';
import { Button } from '../ui/Button.tsx';
import { Chip } from '../ui/Chip.tsx';
import { Icon } from '../ui/Icon.tsx';
import { IrabList } from './IrabList.tsx';
import styles from './SentenceCard.module.css';
import type { SaveState } from './store.ts';

export interface SentenceCardProps {
  analysis: Analysis;
  position: number;
  /** Word being split, shown in the header instead of the status. */
  splitting?: string | null;
  /** Autosave state; omitted for previews, which never save. */
  save?: SaveState;
  onExport: () => void;
  /** The diagram. */
  children: ReactNode;
  /** Hint row under the diagram (Start frame). */
  hint?: ReactNode;
}

export function SentenceCard({
  analysis,
  position,
  splitting,
  save,
  onExport,
  children,
  hint,
}: SentenceCardProps) {
  const status = analysisStatus(analysis);
  const { labelled, total } = progress(analysis);
  const irab = useMemo(() => generateIrab(analysis), [analysis]);
  const words = analysis.words.filter((w) => w.kind === 'token').length;

  return (
    <AppearProvider>
      <section aria-label="Sentence analysis" className={`${styles.card} m-fade`}>
        <div className={styles.header}>
          <div className={styles.heading}>
            <h1 className={styles.title}>Sentence {position}</h1>
            <span className={styles.meta}>
              {words} {words === 1 ? 'word' : 'words'}
              {total !== words && ` · ${total} ${total === 1 ? 'part' : 'parts'}`}
            </span>
          </div>
          <div className={styles.actions}>
            {save?.state === 'error' ? (
              <span role="alert" className={styles.error}>
                Not saved: {save.error}
              </span>
            ) : (
              save && (
                <span aria-live="polite" className={styles.live}>
                  {save.state === 'saving' && <span className={styles.saveText}>Saving…</span>}
                  {save.state === 'saved' && (
                    <span className={`${styles.saveText} m-fade`}>
                      <Icon name="check" size={16} strokeWidth={2} />
                      Saved
                    </span>
                  )}
                </span>
              )
            )}
            {splitting ? (
              <span className={styles.statusText}>
                Splitting{' '}
                <span lang="ar" className={styles.statusAr}>
                  {splitting}
                </span>
              </span>
            ) : (
              <Status status={status} labelled={labelled} total={total} />
            )}
            <Button
              variant="secondary"
              title="Download this sentence's analysis as JSON"
              icon={<Icon name="download" size={16} strokeWidth={2} />}
              onClick={onExport}
            >
              Export
            </Button>
          </div>
        </div>

        {children}
        {hint && <div className={styles.hint}>{hint}</div>}
        {/* Growth rule: the i'rab is the last layer; it appears with the first role and grows as you label. */}
        {irab.length > 0 && <IrabList lines={irab} />}
      </section>
    </AppearProvider>
  );
}

function Status({
  status,
  labelled,
  total,
}: {
  status: ReturnType<typeof analysisStatus>;
  labelled: number;
  total: number;
}) {
  if (status === 'complete') {
    return (
      <Chip kind="status" className="m-fade">
        <Icon name="check" size={16} strokeWidth={2.5} />
        Complete
      </Chip>
    );
  }
  if (status === 'not_started') return <span className={styles.statusText}>Not started</span>;
  return (
    <span className={styles.progress}>
      {labelled} of {total} parts labelled
      <span
        className={styles.track}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={labelled}
        aria-label="Parts labelled"
      >
        <span
          className={`${styles.fill} m-fill`}
          style={{ width: `${(labelled / total) * 100}%` }}
        />
      </span>
    </span>
  );
}
