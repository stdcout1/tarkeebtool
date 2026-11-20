import { type Analysis, analysisStatus, progress } from '@tarkeeb/core';
import { useMemo } from 'react';
import { Diagram } from '../render/Diagram.tsx';
import { Button } from '../ui/Button.tsx';
import { Chip } from '../ui/Chip.tsx';
import { Icon } from '../ui/Icon.tsx';
import { IrabList } from './IrabList.tsx';
import styles from './SentenceCard.module.css';

export function SentenceCard({ analysis, position }: { analysis: Analysis; position: number }) {
  const status = useMemo(() => analysisStatus(analysis), [analysis]);
  const { labelled, total } = progress(analysis);
  const wordCount = analysis.words.filter((w) => w.kind === 'token').length;

  return (
    <section aria-label="Sentence analysis" className={styles.card}>
      <div className={styles.header}>
        <div className={styles.heading}>
          <h1 className={styles.title}>Sentence {position}</h1>
          <span className={styles.meta}>
            {wordCount} {wordCount === 1 ? 'word' : 'words'} · {total}{' '}
            {total === 1 ? 'part' : 'parts'}
          </span>
        </div>
        <div className={styles.actions}>
          <Status status={status} labelled={labelled} total={total} />
          <Button
            variant="secondary"
            aria-haspopup="menu"
            title="Export as JSON, SVG or CoNLL-U"
            icon={<Icon name="download" size={16} strokeWidth={2} />}
          >
            Export
          </Button>
        </div>
      </div>

      <Diagram analysis={analysis} />
      {status !== 'not_started' && <IrabList analysis={analysis} />}
    </section>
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
      <Chip kind="status">
        <Icon name="check" size={16} strokeWidth={2.5} />
        Complete
      </Chip>
    );
  }
  if (status === 'not_started') return <span className={styles.progress}>Not started</span>;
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
        <span className={styles.fill} style={{ width: `${(labelled / total) * 100}%` }} />
      </span>
    </span>
  );
}
