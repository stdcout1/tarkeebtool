import { usePhone } from '../ui/breakpoints.ts';
import { Kbd } from '../ui/Kbd.tsx';
import styles from './KeyList.module.css';
import { KEYMAP, SECTIONS, TAPS } from './keymap.ts';

/** Every shortcut from the keymap, by section: the Info modal's key list and the `?` sheet. */
export function KeyList({ compact = false }: { compact?: boolean }) {
  return (
    <div className={styles.sections}>
      {SECTIONS.map((section) => (
        <section key={section} aria-label={section} className={styles.section}>
          <h3 className={styles.caption}>{section}</h3>
          <dl className={styles.keys}>
            {KEYMAP.filter((k) => k.section === section).map((k) => (
              <div key={k.id} className={styles.row}>
                <dt>
                  {k.keys.map((key) => (
                    <Kbd keep key={key}>
                      {key}
                    </Kbd>
                  ))}
                </dt>
                <dd>
                  {k.label}
                  {!compact && <span className={styles.when}> {k.when}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

/** What a finger does (keymap.ts `TAPS`): How it works and the `?` sheet put it first on touch. */
export function TapList() {
  const phone = usePhone();
  return (
    <dl className={styles.taps}>
      {TAPS.filter((t) => phone || !t.phone).map((t) => (
        <div key={t.tap} className={styles.tap}>
          <dt>{t.tap}</dt>
          <dd>{t.does}</dd>
        </div>
      ))}
    </dl>
  );
}
