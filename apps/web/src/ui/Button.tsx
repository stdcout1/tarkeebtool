import type { ButtonHTMLAttributes, ReactNode } from 'react';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'text' | 'toolbar' | 'tool' | 'ghost' | 'add';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  icon?: ReactNode;
  /** Visually icon-only; `label` is still announced. */
  iconOnly?: boolean;
}

export function buttonClass(variant: ButtonVariant, iconOnly = false, extra?: string) {
  // Every button presses (scale 0.97) and eases its colours (§5d rows 31–32).
  return [styles.button, styles[variant], iconOnly && styles.iconOnly, 'm-state m-press', extra]
    .filter(Boolean)
    .join(' ');
}

export function Button({
  variant = 'secondary',
  icon,
  iconOnly,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={buttonClass(variant, iconOnly, className)} {...rest}>
      {icon}
      {children}
    </button>
  );
}
