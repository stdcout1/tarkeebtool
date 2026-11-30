import type { Part, View, WordType } from '@tarkeeb/core';
import { useLayoutEffect, useRef } from 'react';
import { usePhone } from '../../ui/breakpoints.ts';
import { Icon } from '../../ui/Icon.tsx';
import { Kbd } from '../../ui/Kbd.tsx';
import { staggerIndex } from '../../ui/motion.ts';
import styles from './LabelPopover.module.css';
import { dispatch } from './runtime.ts';

const TYPES: { id: WordType; ar: string; en: string; key: string }[] = [
  { id: 'ism', ar: 'اسم', en: 'noun', key: '1' },
  { id: 'fiil', ar: 'فعل', en: 'verb', key: '2' },
  { id: 'harf', ar: 'حرف', en: 'particle', key: '3' },
];

/** Keys by physical key (e.code), so they work with an Arabic layout too. */
const typeOfKey = (code: string) =>
  TYPES.find((t) => code === `Digit${t.key}` || code === `Numpad${t.key}`);

const graphemes = new Intl.Segmenter('ar', { granularity: 'grapheme' });

/** Type step (§4c): اسم / فعل / حرف, keys 1 2 3, S to split first. In a phone's sheet (mobile
 * §4b, frame B): three 80 px buttons, and "Split the word into parts" under them while the part
 * has two or more letters (§4d: a third part costs one more tap). Key chips never show on touch. */
export function TypeStep({ view, part, active }: { view: View; part: Part; active: boolean }) {
  const phone = usePhone();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const segs = Object.values(view.doc.segments).filter((s) => s.wordIndex === part.wordIndex);
  const word =
    part.node.kind === 'leaf' && segs.length
      ? view.doc.source.text.slice(
          Math.min(...segs.map((s) => s.span.start)),
          Math.max(...segs.map((s) => s.span.end)),
        )
      : '';
  const canSplit = [...graphemes.segment(word)].length >= 2;
  const partSplits = part.node.kind === 'leaf' && [...graphemes.segment(part.text)].length >= 2;

  // Focus moves to the first option when the step opens, and when it glides to another part.
  const focusOn = active ? part.id : null;
  useLayoutEffect(() => {
    if (focusOn) buttons.current[0]?.focus({ preventScroll: true });
  }, [focusOn]);

  const pick = (t: WordType) => dispatch({ type: 'PICK_TYPE', wordType: t });

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the step's keys (1 2 3, arrows, S) work wherever focus is inside it.
    <div
      className={`${styles.typeStep} ${phone ? styles.typeStepSheet : ''}`}
      onKeyDown={(e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const t = typeOfKey(e.code);
        if (t) {
          e.preventDefault();
          pick(t.id);
          return;
        }
        if (e.code === 'KeyS' && canSplit) {
          e.preventDefault();
          dispatch({ type: 'SPLIT' });
          return;
        }
        // RTL: ← is the next option in reading order.
        const step = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0;
        if (!step) return;
        const i = buttons.current.indexOf(document.activeElement as HTMLButtonElement);
        if (i < 0) return;
        e.preventDefault();
        buttons.current[(i + step + TYPES.length) % TYPES.length]?.focus();
      }}
    >
      <div dir="rtl" className={styles.types} data-stagger="">
        {TYPES.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            type="button"
            className={`${styles.type} m-state m-press`}
            style={staggerIndex(i)}
            aria-label={`${t.ar} ${t.en}`}
            aria-keyshortcuts={t.key}
            aria-pressed={part.type === t.id}
            onClick={() => pick(t.id)}
          >
            <Kbd className={styles.typeKey}>{t.key}</Kbd>
            <span lang="ar" className={styles.typeAr}>
              {t.ar}
            </span>{' '}
            <span className={styles.typeEn}>{t.en}</span>
          </button>
        ))}
      </div>
      {phone ? (
        canSplit &&
        partSplits && (
          <button
            type="button"
            className={`${styles.splitButton} m-state m-press`}
            onClick={() => dispatch({ type: 'SPLIT' })}
          >
            <Icon name="split" size={18} />
            Split the word into parts
          </button>
        )
      ) : (
        <div className={styles.footer}>
          <button
            type="button"
            className={`${styles.textButton} m-state m-press`}
            disabled={!canSplit}
            aria-keyshortcuts="S"
            onClick={() => dispatch({ type: 'SPLIT' })}
          >
            <Icon name="split" size={16} />
            Split into parts
            <Kbd>S</Kbd>
          </button>
          <span className={styles.later}>
            <Kbd>Esc</Kbd>
            later
          </span>
        </div>
      )}
    </div>
  );
}
