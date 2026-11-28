import type { HTMLAttributes } from 'react';
import styles from './Kbd.module.css';

/**
 * A key chip. Hidden on touch at any width (docs/HANDOFF-mobile.md §2b.3: no key chips on touch),
 * unless `keep`: the key lists of How it works and the `?` sheet, which are about the keys.
 */
export function Kbd({
  className,
  onInk,
  keep,
  ...rest
}: HTMLAttributes<HTMLElement> & { onInk?: boolean; keep?: boolean }) {
  return (
    <kbd
      className={[styles.kbd, onInk && styles.onInk, keep && styles.keep, className]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    />
  );
}
