import type { HTMLAttributes } from 'react';
import styles from './Kbd.module.css';

/**
 * A key chip. Hidden on touch at any width (docs/HANDOFF-mobile.md §2b.3: no key chips on touch),
 * unless `keep`: the keys under "With a keyboard" in How it works and the `?` sheet, which come
 * after the taps there on touch (phase 5c).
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
