import type { ButtonHTMLAttributes, CSSProperties } from 'react';
import styles from './Tile.module.css';

type TileProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  edge?: string;
  textColour?: string;
  labelled?: boolean;
  selected?: boolean;
  hiddenWord?: boolean;
};

/** A word part as a pressable tile. Colours are CSS variable references. */
export function Tile({
  edge,
  textColour,
  labelled = true,
  selected = false,
  hiddenWord = false,
  className,
  style,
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
        !labelled && styles.unlabelled,
        selected && styles.selected,
        hiddenWord && styles.hidden,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ ...vars, ...style }}
      {...rest}
    />
  );
}
