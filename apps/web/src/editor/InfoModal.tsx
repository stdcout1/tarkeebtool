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
  [
    'Group',
    <>
      Pick the parts or groups that belong together, gaps allowed, and say what they form (
      {ar('مركب إضافي')}, {ar('جار ومجرور')}, {ar('جملة فعلية')}…) and their role. Groups build up
      from the words, bottom-up.
    </>,
  ],
  [
    'Relate and imply',
    <>
      Draw {ar('رابط')}, {ar('صاحب الحال')} or {ar('تعلق')} between constituents, and add implied
      words such as {ar('هو')} or {ar('كائن')}.
    </>,
  ],
  [
    'Inspect',
    'Class, attributes, position, relations, other analyses and the registry’s notes. Notes are advice; they never block.',
  ],
  ['Read', 'The i’rab and the tarkīb are written from the diagram as you go.'],
];

const KEYS: [string[], string][] = [
  ...TOOLS.map((t): [string[], string] => [[t.key.toUpperCase()], t.label]),
  [['1', '2', '3'], 'Pick a type: noun, verb, particle'],
  [['Backspace'], 'Back to the types'],
  [['Ctrl', 'Z'], 'Undo'],
  [['Ctrl', 'Shift', 'Z'], 'Redo'],
  [['Enter'], 'Group the picked parts (Group tool)'],
  [['I'], 'Open the inspector'],
  [['-'], 'Collapse or expand the selected group'],
  [['Esc'], 'Cancel, close, then deselect'],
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
