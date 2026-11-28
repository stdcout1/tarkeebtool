import type { ReactNode } from 'react';
import { Kbd } from '../ui/Kbd.tsx';
import { Modal } from '../ui/Modal.tsx';
import { CASE_GROUPS } from './caseGroups.ts';
import styles from './InfoModal.module.css';
import { KeyList } from './KeyList.tsx';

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
      Click a dashed word (or move the cursor to it and press <Kbd keep>Enter</Kbd>), pick its type
      ({ar('اسم')}, {ar('فعل')} or {ar('حرف')}: <Kbd keep>1</Kbd> <Kbd keep>2</Kbd>{' '}
      <Kbd keep>3</Kbd>), then type or pick its role. The next word opens by itself.
    </>,
  ],
  [
    'Group',
    <>
      <Kbd keep>v</Kbd> and move to select the parts or groups that belong together (
      <Kbd keep>Space</Kbd> adds one across a gap, or Shift-click), then <Kbd keep>g</Kbd>; say what
      they form ({ar('مركب إضافي')}, {ar('جار ومجرور')}, {ar('جملة فعلية')}…) and their role. Groups
      build up from the words, bottom-up. When nothing else needs a label the cursor waits on the
      sentence’s own label: <Kbd keep>Enter</Kbd> labels it.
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
        <p className={styles.note}>
          A cursor sits on one node of the diagram; it moves like vim. Press <Kbd keep>?</Kbd> any
          time for this list.
        </p>
        <KeyList compact />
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
