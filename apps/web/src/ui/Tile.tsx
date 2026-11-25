import type { ButtonHTMLAttributes, CSSProperties } from 'react';
import styles from './Tile.module.css';

export type TileProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  edge?: string;
  textColour?: string;
  labelled?: boolean;
  /** Has a type but no role yet: solid no-case edge (§4a). */
  typed?: boolean;
  selected?: boolean;
  pending?: boolean;
  hiddenWord?: boolean;
  /** Shows the small ink dot: this part is in a vocab bank. */
  inBank?: boolean;
  /** The learner highlighted it (diagram notes). */
  highlight?: boolean;
  /** The learner wrote a note on it: a small corner mark. */
  noted?: boolean;
};

/** A word part as a pressable tile. Colours are CSS variable references. */
export function Tile({
  edge,
  textColour,
  labelled = true,
  typed = false,
  selected = false,
  pending = false,
  hiddenWord = false,
  inBank = false,
  highlight = false,
  noted = false,
  className,
  style,
  children,
  ...rest
}: TileProps) {
  const vars = { '--tile-edge': edge, '--tile-text': textColour } as CSSProperties;
  return (
    <button
      type="button"
      lang="ar"
      dir="rtl"
      aria-pressed={selected}
      className={[
        styles.tile,
        !labelled && (typed ? styles.typed : styles.unlabelled),
        selected && styles.selected,
        pending && !selected && styles.pending,
        hiddenWord && styles.hidden,
        highlight && styles.highlight,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ ...vars, ...style }}
      {...rest}
    >
      {inBank && (
        <>
          <span aria-hidden="true" className={styles.dot} />
          <span className="visually-hidden">, in vocab bank</span>
        </>
      )}
      {/* The caller's accessible name says "has a note". */}
      {noted && <span aria-hidden="true" className={styles.noteMark} />}
      {children}
    </button>
  );
}
