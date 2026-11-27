import { G } from '@tarkeeb/core';

/** A written word and its current parts (texts that concatenate to it). */
export interface SplitWord {
  text: string;
  segments: { text: string }[];
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../ui/Button.tsx';
import { Icon } from '../ui/Icon.tsx';
import { Kbd } from '../ui/Kbd.tsx';
import { staggerIndex } from '../ui/motion.ts';
import { Popover } from '../ui/Popover.tsx';
import styles from './SplitPopover.module.css';

const graphemes = new Intl.Segmenter('ar', { granularity: 'grapheme' });

/** Boundaries (grapheme offsets, 1..n-1) between the word's current parts. */
function boundariesOf(word: SplitWord, letters: string[]): number[] {
  const out: number[] = [];
  let chars = 0;
  let g = 0;
  let acc = 0;
  for (const s of word.segments.slice(0, -1)) {
    chars += s.text.length;
    while (g < letters.length && acc < chars) acc += (letters[g++] as string).length;
    out.push(g);
  }
  return out;
}

const partsFrom = (letters: string[], cuts: number[]) => {
  const bounds = [
    0,
    ...[...new Set(cuts)].filter((c) => c > 0 && c < letters.length).sort((a, b) => a - b),
    letters.length,
  ];
  return bounds.slice(1).map((end, i) => letters.slice(bounds[i], end).join(''));
};

export interface SplitPopoverProps {
  word: SplitWord;
  top: number;
  left: number;
  caretX: number;
  onSplit: (parts: string[]) => void;
  onClose: () => void;
  onBottom: (px: number) => void;
  /** Presence state: the popover plays its exit after closing (§5d row 20). */
  state?: 'enter' | 'exit';
}

/** Split a word into parts by hand, letter by letter (Split frame). */
export function SplitPopover({
  word,
  top,
  left,
  caretX,
  onSplit,
  onClose,
  onBottom,
  state = 'enter',
}: SplitPopoverProps) {
  const letters = useMemo(
    () => [...graphemes.segment(word.text)].map((g) => g.segment),
    [word.text],
  );
  const n = letters.length;
  const cuts = useMemo(() => boundariesOf(word, letters), [word, letters]);
  const [made, setMade] = useState<number[][]>([]);
  // Selection is anchor..focus (grapheme indices). Starts on the last letter, the usual suffix.
  const [anchor, setAnchor] = useState(n - 1);
  const [focus, setFocus] = useState(n - 1);
  const dragging = useRef(false);
  const root = useRef<HTMLDivElement>(null);

  const from = Math.min(anchor, focus);
  const to = Math.max(anchor, focus);
  const newCuts = [from, to + 1].filter((c) => c > 0 && c < n && !cuts.includes(c));
  const preview = partsFrom(letters, [...cuts, from, to + 1]);
  const selectedText = letters.slice(from, to + 1).join('');

  useEffect(() => {
    root.current?.focus({ preventScroll: true });
    const up = () => {
      dragging.current = false;
    };
    window.addEventListener('pointerup', up);
    return () => window.removeEventListener('pointerup', up);
  }, []);

  const makePart = () => {
    if (newCuts.length === 0) return;
    onSplit(partsFrom(letters, [...cuts, ...newCuts]));
    setMade((m) => [...m, newCuts]);
  };

  /** Merge the last two parts back: undo this session's last cut, else the last boundary. */
  const undoCut = () => {
    const last = made.at(-1) ?? (cuts.length ? [Math.max(...cuts)] : []);
    if (!last.length) return;
    onSplit(
      partsFrom(
        letters,
        cuts.filter((c) => !last.includes(c)),
      ),
    );
    setMade((m) => m.slice(0, -1));
  };

  const clamp = (i: number) => Math.max(0, Math.min(n - 1, i));
  const onKeyDown = (e: React.KeyboardEvent) => {
    // RTL: visually left is the next letter.
    const step = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0;
    if (step) {
      e.preventDefault();
      if (e.shiftKey) setFocus((f) => clamp(f + step));
      else {
        setAnchor(clamp(focus + step));
        setFocus(clamp(focus + step));
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      makePart();
    }
  };

  return (
    <Popover
      label={`Split ${word.text} into parts`}
      top={top}
      left={left}
      width={G.splitPopover.width}
      caretX={caretX}
      className={styles.popover}
      onClose={onClose}
      onBottom={onBottom}
      state={state}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: keyboard model for the letter keys (Shift+←/→, Enter). */}
      <div ref={root} tabIndex={-1} className={styles.body} onKeyDown={onKeyDown}>
        <div className={styles.header}>
          <div className={styles.headText}>
            <h2 className={styles.title}>Split into parts</h2>
            <p className={styles.hint}>
              Drag across letters to mark a part. Each part is labelled and linked on its own.
            </p>
          </div>
          <Button
            variant="ghost"
            iconOnly
            aria-label="Close split"
            icon={<Icon name="close" />}
            onClick={onClose}
          />
        </div>

        <div className={styles.well}>
          <div dir="rtl" lang="ar" className={styles.keys} data-stagger="">
            {letters.map((l, i) => {
              const on = i >= from && i <= to;
              const cutBefore = i > 0 && cuts.includes(i);
              return (
                <button
                  // biome-ignore lint/suspicious/noArrayIndexKey: letters repeat; position is the identity.
                  key={i}
                  type="button"
                  tabIndex={-1}
                  aria-label={on ? `Selected: ${l}` : l}
                  aria-pressed={on}
                  className={[styles.key, on && styles.on, cutBefore && styles.cut, 'm-state']
                    .filter(Boolean)
                    .join(' ')}
                  style={staggerIndex(i)}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    dragging.current = true;
                    setAnchor(i);
                    setFocus(i);
                    root.current?.focus({ preventScroll: true });
                  }}
                  onPointerEnter={() => dragging.current && setFocus(i)}
                >
                  {l}
                  {on && i === from && <span aria-hidden="true" className={styles.handleStart} />}
                  {on && i === to && <span aria-hidden="true" className={styles.handleEnd} />}
                </button>
              );
            })}
          </div>
          <span className={styles.selected}>
            Selected:{' '}
            <bdi lang="ar" className={styles.selectedAr}>
              {selectedText}
            </bdi>{' '}
            · {to - from + 1} {to === from ? 'letter' : 'letters'}
          </span>
        </div>

        <div className={styles.row}>
          <span className={styles.caption}>Parts after this cut</span>
          <div dir="rtl" className={styles.preview}>
            {preview.map((part, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: parts are positional.
              <span key={i} className={styles.previewItem}>
                {i > 0 && (
                  <span aria-hidden="true" className={styles.plus}>
                    +
                  </span>
                )}
                <span
                  lang="ar"
                  className={`${styles.part} ${part === selectedText ? styles.partOn : ''}`}
                >
                  {part}
                </span>
              </span>
            ))}
          </div>
        </div>

        <div className={styles.example}>
          <span className={styles.hint}>Prefixes split the same way</span>
          <span dir="rtl" lang="ar" className={styles.exampleAr}>
            <span>وَبِالقَلَمِ</span>
            <span aria-hidden="true" className={styles.plus}>
              ←
            </span>
            <span>وَ</span>
            <span aria-hidden="true" className={styles.plus}>
              +
            </span>
            <span>بِ</span>
            <span aria-hidden="true" className={styles.plus}>
              +
            </span>
            <span>القَلَمِ</span>
          </span>
        </div>

        <div className={styles.footer}>
          <span className={styles.keysHint}>
            <Kbd>Shift</Kbd>
            <Kbd>←</Kbd>
            <Kbd>→</Kbd>
            <span>adjust the selection</span>
          </span>
          <div className={styles.actions}>
            <Button variant="secondary" disabled={cuts.length === 0} onClick={undoCut}>
              Undo cut
            </Button>
            <Button variant="primary" disabled={newCuts.length === 0} onClick={makePart}>
              Make part
              <Kbd onInk>Enter</Kbd>
            </Button>
          </div>
        </div>
      </div>
    </Popover>
  );
}
