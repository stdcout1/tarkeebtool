import styles from './Switch.module.css';

/** On/off switch. Label it with `aria-labelledby` (or `aria-label`) from the row it sits in. */
export function Switch({
  checked,
  onChange,
  ...aria
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-label'?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={styles.switch}
      onClick={() => onChange(!checked)}
      {...aria}
    >
      <span aria-hidden="true" className={`${styles.track} m-state`}>
        <span className={`${styles.thumb} m-thumb`} />
      </span>
    </button>
  );
}
