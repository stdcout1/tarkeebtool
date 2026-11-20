import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react';
import styles from './Popover.module.css';

export interface PopoverProps {
  open: boolean;
  onClose: () => void;
  /** Position relative to the positioned parent (anchor's bottom edge, caret x). */
  top: number;
  left: number;
  caretX?: number;
  label: string;
  children: ReactNode;
}

/** Anchored panel that closes on Escape or an outside click. */
export function Popover({ open, onClose, top, left, caretX, label, children }: PopoverProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open, onClose]);

  if (!open) return null;
  const style = {
    top,
    left,
    '--caret-x': caretX === undefined ? undefined : `${caretX}px`,
  } as CSSProperties;
  return (
    <div ref={ref} role="dialog" aria-label={label} className={styles.popover} style={style}>
      {children}
    </div>
  );
}
