import type { ReactNode } from 'react';
import { Link } from 'react-router';
import styles from './Tabs.module.css';

export interface TabItem {
  id: string;
  label: ReactNode;
  /** Arabic name shown before the English label. */
  labelAr?: string;
  count?: number;
  /** Render as a link (route tabs). */
  href?: string;
}

/** Pill tabs. Route tabs pass `href`; in-page tabs pass `onChange`. */
export function Tabs({
  items,
  value,
  onChange,
  label,
}: {
  items: TabItem[];
  value: string;
  onChange?: (id: string) => void;
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className={styles.tabs}>
      {items.map((t) => {
        const body = (
          <>
            {t.labelAr && (
              <span lang="ar" className={styles.labelAr}>
                {t.labelAr}
              </span>
            )}
            {t.label}
            {t.count !== undefined && <span className={styles.badge}>{t.count}</span>}
          </>
        );
        return t.href ? (
          <Link
            key={t.id}
            to={t.href}
            role="tab"
            aria-selected={t.id === value}
            className={styles.tab}
          >
            {body}
          </Link>
        ) : (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={t.id === value}
            className={styles.tab}
            onClick={() => onChange?.(t.id)}
          >
            {body}
          </button>
        );
      })}
    </div>
  );
}
