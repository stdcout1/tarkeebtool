import type { HTMLAttributes } from 'react';
import styles from './Kbd.module.css';

export function Kbd({
  className,
  onInk,
  ...rest
}: HTMLAttributes<HTMLElement> & { onInk?: boolean }) {
  return (
    <kbd
      className={[styles.kbd, onInk && styles.onInk, className].filter(Boolean).join(' ')}
      {...rest}
    />
  );
}
