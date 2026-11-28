import { type ReactNode, useEffect, useState } from 'react';
import styles from './Collapse.module.css';

/**
 * Grows from 0 to its content's height, and back (§5d row 22: the notes card). Pair it with
 * usePresence: `state` "exit" fades the content, then collapses. `panel` names it (data-panel), so
 * the page can find it, e.g. to scroll it into view.
 */
export function Collapse({
  state,
  panel,
  children,
}: {
  state: 'enter' | 'exit';
  panel?: string;
  children: ReactNode;
}) {
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => setGrown(true));
    return () => cancelAnimationFrame(r);
  }, []);
  const open = grown && state === 'enter';
  return (
    <div
      className={`${styles.collapse} m-collapse`}
      data-state={state}
      data-panel={panel}
      style={{ gridTemplateRows: open ? '1fr' : '0fr' }}
    >
      <div className={styles.inner}>
        <div data-collapse-content="">{children}</div>
      </div>
    </div>
  );
}
