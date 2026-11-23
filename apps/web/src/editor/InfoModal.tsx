import type { ReactNode } from 'react';
import { Kbd } from '../ui/Kbd.tsx';
import { Modal } from '../ui/Modal.tsx';
import { CASE_GROUPS } from './caseGroups.ts';
import styles from './InfoModal.module.css';
import { TOOLS } from './Toolbar.tsx';

const ar = (t: string) => (
  <bdi lang="ar" className={styles.ar}>
    {t}
  </bdi>
);

const STEPS: [string, ReactNode][] = [
  [
    'Split',
    'Cut a word into its parts (a verb and its attached pronoun, a particle and its noun).',
  ],
  [
    'Label',
    <>
      Click a dashed word, pick its type ({ar('اسم')}, {ar('فعل')} or {ar('حرف')}), then its role.
      The next word opens by itself.
    </>,
  ],
  ['Connect', 'Click a part, then its head. Followers take their head’s colour.'],
  [
    'Group',
    <>
      Make a phrase, then pick its kind: {ar('مركب إضافي')}, {ar('مركب وصفي')}, {ar('جار ومجرور')}{' '}
      or {ar('شبه جملة ظرفية')}. Give it a role and link it to words, either way.
    </>,
  ],
  ['Read', 'The i’rab is written from the diagram as you go.'],
];

const KEYS: [string[], string][] = [
  ...TOOLS.map((t): [string[], string] => [[t.key.toUpperCase()], t.label]),
  [['1', '2', '3'], 'Pick a type: noun, verb, particle'],
  [['Backspace'], 'Back to the types'],
  [['Ctrl', 'Z'], 'Undo'],
  [['Ctrl', 'Shift', 'Z'], 'Redo'],
  [['Enter'], 'Accept the selected part’s suggestion'],
  [['Esc'], 'Cancel, close, turn a suggestion down, then deselect'],
];

/** How the editor works: the steps, the keys and the colour key. */
export function InfoModal({ onClose, state }: { onClose: () => void; state?: 'enter' | 'exit' }) {
  return (
    <Modal title="How Tarkeeb works" onClose={onClose} state={state}>
      <section aria-labelledby="info-steps">
        <h3 id="info-steps" className={styles.caption}>
          Steps
        </h3>
        <ol className={styles.steps}>
          {STEPS.map(([name, text]) => (
            <li key={name}>
              <b>{name}.</b> {text}
            </li>
          ))}
        </ol>
        <p className={styles.note}>
          Tarkeeb never analyses a sentence for you. It only suggests, and you decide.
        </p>
      </section>

      <section aria-labelledby="info-keys">
        <h3 id="info-keys" className={styles.caption}>
          Keys
        </h3>
        <dl className={styles.keys}>
          {KEYS.map(([keys, what]) => (
            <div key={what} className={styles.keyRow}>
              <dt>
                {keys.map((k) => (
                  <Kbd key={k}>{k}</Kbd>
                ))}
              </dt>
              <dd>{what}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="info-colours">
        <h3 id="info-colours" className={styles.caption}>
          Colours
        </h3>
        <ul className={styles.colours}>
          {CASE_GROUPS.map((g) => (
            <li key={g.id} className={styles.colour}>
              <span
                aria-hidden="true"
                className={g.id === 'follow' ? styles.ring : styles.swatch}
                style={
                  g.id === 'follow'
                    ? undefined
                    : {
                        background: `var(--case-${g.id}-fill)`,
                        borderColor: `var(--case-${g.id}-edge)`,
                      }
                }
              />
              <span lang="ar" className={styles.colourAr}>
                {g.ar}
              </span>
              <span className={styles.colourEn}>{g.en}</span>
            </li>
          ))}
        </ul>
      </section>
    </Modal>
  );
}
