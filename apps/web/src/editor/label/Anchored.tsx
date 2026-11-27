import {
  arrow,
  autoUpdate,
  FloatingPortal,
  flip,
  offset,
  shift,
  useFloating,
} from '@floating-ui/react';
import { G } from '@tarkeeb/core';
import { type CSSProperties, type ReactNode, useEffect, useLayoutEffect, useRef } from 'react';
import { Button } from '../../ui/Button.tsx';
import { keepTabInside } from '../../ui/focus.ts';
import { Icon } from '../../ui/Icon.tsx';
import { focusHome } from '../vimRuntime.ts';
import styles from './LabelPopover.module.css';

/**
 * A card anchored under an element of the diagram (a part's column or a group's label), in the
 * label popover's look: caret, title row with a close button, Esc and outside clicks close it.
 */
export function Anchored({
  anchor,
  label,
  caption,
  title,
  width = G.labelPopover.roleIsm,
  onClose,
  onBack,
  state = 'enter',
  children,
}: {
  /** CSS selector of the anchor element. */
  anchor: string;
  /** Accessible name of the dialog. */
  label: string;
  caption: ReactNode;
  title: ReactNode;
  width?: number;
  onClose: () => void;
  /** Shows a Back button in the title row. */
  onBack?: () => void;
  /** Presence state from usePresence/useLinger; the exiting card is inert. */
  state?: 'enter' | 'exit';
  children: ReactNode;
}) {
  const caretRef = useRef<SVGSVGElement>(null);
  const { refs, floatingStyles, placement, middlewareData } = useFloating({
    placement: 'bottom',
    transform: false,
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(G.labelPopover.offset),
      flip({ padding: G.labelPopover.viewportPadding }),
      shift({ padding: G.labelPopover.viewportPadding }),
      arrow({ element: caretRef }),
    ],
  });
  useLayoutEffect(() => {
    refs.setReference(document.querySelector<HTMLElement>(anchor));
  }, [anchor, refs]);

  // Leaving with focus inside (Esc, a pick): focus goes back to the cursor now, not a frame later,
  // so the next key is the editor's and never lands in the inert field.
  useLayoutEffect(() => {
    if (state === 'exit' && refs.floating.current?.contains(document.activeElement)) focusHome();
  }, [state, refs]);

  // Close on a click outside the card (clicks on the diagram's own controls act first).
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (state === 'exit') return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element;
      if (
        refs.floating.current?.contains(t) ||
        t.closest('[data-group-label],[data-part-id],[data-nav]')
      )
        return;
      close.current();
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [refs, state]);

  const above = placement.startsWith('top');
  const caretX = middlewareData.arrow?.x;
  return (
    <FloatingPortal>
      <div
        ref={refs.setFloating}
        role="dialog"
        aria-modal="false"
        aria-label={label}
        data-motion={above ? 'pop-up' : 'pop'}
        data-state={state}
        inert={state === 'exit'}
        className={styles.popover}
        style={
          {
            ...floatingStyles,
            width,
            transformOrigin: `${caretX === undefined ? '50%' : `${caretX + 9}px`} ${above ? '100%' : '0'}`,
          } as CSSProperties
        }
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            onClose();
          }
          keepTabInside(e, refs.floating.current);
        }}
      >
        <svg
          ref={caretRef}
          aria-hidden="true"
          className={[styles.caret, above && styles.caretBelow].filter(Boolean).join(' ')}
          width="18"
          height="10"
          viewBox="0 0 18 10"
          style={{ left: caretX ?? 0 }}
        >
          <path d="M0 10 L9 1 L18 10" />
        </svg>
        <div className={styles.step}>
          <div className={styles.header}>
            {onBack && (
              <Button
                variant="secondary"
                iconOnly
                aria-label="Back"
                icon={<Icon name="back" />}
                onClick={onBack}
              />
            )}
            <div className={styles.title}>
              <span className={styles.caption}>{caption}</span>
              <span lang="ar" className={styles.word}>
                {title}
              </span>
            </div>
            <Button
              variant="ghost"
              iconOnly
              aria-label="Close"
              icon={<Icon name="close" />}
              className={styles.close}
              onClick={onClose}
            />
          </div>
          {children}
        </div>
      </div>
    </FloatingPortal>
  );
}
