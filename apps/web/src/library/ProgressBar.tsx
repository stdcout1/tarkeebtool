import styles from './ProgressBar.module.css';

/** A thin bar showing how much of a book is done; the text beside it says the same in words. */
export function ProgressBar({ percent, small = false }: { percent: number; small?: boolean }) {
  return (
    <span aria-hidden="true" className={`${styles.track} ${small ? styles.small : ''}`}>
      <span className={`${styles.fill} m-fill`} style={{ width: `${percent}%` }} />
    </span>
  );
}
