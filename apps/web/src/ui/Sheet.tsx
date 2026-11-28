import {
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { create } from 'zustand';
import { Button } from './Button.tsx';
import { keepTabInside } from './focus.ts';
import { Icon } from './Icon.tsx';
import { DUR, prefersReducedMotion, SHEET_CLOSE_AT, SHEET_FLICK } from './motion.ts';
import styles from './Sheet.module.css';

/**
 * The bottom sheet (docs/HANDOFF-mobile.md §4a, §4g; phase 4). On a phone every menu is a sheet,
 * one at a time, over the action bar; on its side it docks beside the rail. The label flow's
 * menus share one non-modal sheet (the diagram stays tappable): the editor keeps the frame up
 * (`Sheet` + `SheetSlot`) and each menu renders its content into it (`SheetContent`), so the
 * content swaps in place while the sheet stays put. ⋯ is a modal sheet with a scrim.
 *
 * Closing: ×, a drag down (1:1, closes past ⅓ or on a flick, else snaps back), the phone's Back
 * (a history entry stands for the sheet), Esc.
 */

// ---------------------------------------------------------------- the phone's Back

/** Dismiss callbacks of the sheets that are up, the newest last. */
const up: (() => void)[] = [];
const KEY = 'tarkeebSheet';
let pushed = false;
let ignorePops = 0;
let scheduled = false;
let listening = false;

/** One history entry stands for "a sheet is up". Settled once per tick, so a sheet that closes
 * and another that opens in the same moment (or React's double effects) keep the one entry. */
function reconcile() {
  if (scheduled) return;
  scheduled = true;
  queueMicrotask(() => {
    scheduled = false;
    const state = window.history.state as Record<string, unknown> | null;
    if (up.length && !pushed) {
      // The router's own state is kept, so it still knows where it is.
      window.history.pushState({ ...(state ?? {}), [KEY]: true }, '');
      pushed = true;
    } else if (!up.length && pushed) {
      pushed = false;
      if (state?.[KEY]) {
        ignorePops++;
        window.history.back();
      }
    }
  });
}

function listen() {
  if (listening) return;
  listening = true;
  window.addEventListener('popstate', () => {
    if (ignorePops) {
      ignorePops--;
      return;
    }
    const state = window.history.state as Record<string, unknown> | null;
    if (pushed && !state?.[KEY]) {
      pushed = false;
      up.at(-1)?.();
    }
  });
}

/** While `active`, the phone's Back (and the browser's) calls `dismiss` instead of leaving. */
export function useBackDismiss(active: boolean, dismiss: () => void) {
  const fn = useRef(dismiss);
  fn.current = dismiss;
  useEffect(() => {
    if (!active) return;
    listen();
    const entry = () => fn.current();
    up.push(entry);
    reconcile();
    return () => {
      const i = up.indexOf(entry);
      if (i >= 0) up.splice(i, 1);
      reconcile();
    };
  }, [active]);
}

// ---------------------------------------------------------------- the frame

export interface SheetProps {
  /** Presence: up, or playing its exit. */
  state: 'enter' | 'exit';
  /** A scrim, and focus kept inside: ⋯ (and phase 5's full-height sheets). The label flow's
   * menus are non-modal: the diagram stays tappable (rule 11). */
  modal?: boolean;
  /** On its side: docked beside the rail, from the rail's side. */
  side?: boolean;
  /** The dialog's name (modal sheets; a non-modal sheet's content names itself). */
  label?: string;
  /** A drag down, the phone's Back, Esc and the scrim (modal). */
  onDismiss: () => void;
  /** The height it covers at the bottom of the screen (0 docked or once gone), for the diagram
   * to keep the cursor above it and the page to scroll clear of it. */
  onCover?: (px: number) => void;
  className?: string;
  children: ReactNode;
}

const translate = (side: boolean, px: string) => (side ? `translateX(${px})` : `translateY(${px})`);

export function Sheet({
  state,
  modal = false,
  side = false,
  label,
  onDismiss,
  onCover,
  className,
  children,
}: SheetProps) {
  const ref = useRef<HTMLDivElement>(null);
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;
  useBackDismiss(state === 'enter', () => dismiss.current());

  // ---- dragging (§4g): the grip and the header follow the finger 1:1, never above rest. Native
  // listeners: the editor's menus are portalled into the sheet, so React's events from them never
  // reach this frame.
  const settle = useRef(0);
  const clear = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.removeAttribute('data-drag');
    el.style.transition = '';
    el.style.transform = '';
  }, []);
  const live = state === 'enter';
  useEffect(() => {
    const el = ref.current;
    if (!el || !live) return;
    let d: {
      id: number;
      start: number;
      size: number;
      last: number;
      t: number;
      v: number;
      moved: number;
    } | null = null;
    const at = (e: PointerEvent) => (side ? e.clientX : e.clientY);
    const down = (e: PointerEvent) => {
      const t = e.target as Element;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (!t.closest('[data-sheet-drag]') || t.closest('button, a, input, [role="option"]')) return;
      window.clearTimeout(settle.current);
      const p = at(e);
      d = {
        id: e.pointerId,
        start: p,
        size: side ? el.offsetWidth : el.offsetHeight,
        last: p,
        t: e.timeStamp,
        v: 0,
        moved: 0,
      };
      el.setPointerCapture?.(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!d || e.pointerId !== d.id) return;
      const p = at(e);
      d.v = (p - d.last) / Math.max(1, e.timeStamp - d.t);
      d.last = p;
      d.t = e.timeStamp;
      d.moved = Math.max(0, p - d.start);
      el.setAttribute('data-drag', 'follow');
      el.style.transition = 'none';
      el.style.transform = translate(side, `${d.moved}px`);
    };
    const up = (e: PointerEvent) => {
      if (!d || e.pointerId !== d.id) return;
      const { moved, size, v } = d;
      d = null;
      if (el.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId);
      if (moved < 1) {
        clear();
        return;
      }
      if (e.type !== 'pointercancel' && (moved > size * SHEET_CLOSE_AT || v > SHEET_FLICK)) {
        // Closes from where it is (150, exit), not from its resting place.
        el.setAttribute('data-drag', 'close');
        el.style.transition = 'transform var(--dur-brisk) var(--ease-exit)';
        el.style.transform = translate(side, '100%');
        dismiss.current();
        return;
      }
      el.setAttribute('data-drag', 'snap');
      el.style.transition = 'transform var(--dur-normal) var(--ease-standard)';
      el.style.transform = translate(side, '0px');
      settle.current = window.setTimeout(clear, prefersReducedMotion() ? 0 : DUR.normal);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, [live, side, clear]);
  useEffect(() => () => window.clearTimeout(settle.current), []);
  // Reopened while a drag-close was still playing: back to rest, sliding in again.
  useLayoutEffect(() => {
    if (state === 'enter' && ref.current?.getAttribute('data-drag') === 'close') clear();
  }, [state, clear]);

  // ---- the height it covers, for following the cursor (§4h) and the page's padding.
  const cover = useRef(onCover);
  cover.current = onCover;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !cover.current) return;
    const report = () => cover.current?.(side ? 0 : el.offsetHeight);
    report();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(report);
    ro.observe(el);
    return () => {
      ro.disconnect();
      cover.current?.(0);
    };
  }, [side]);

  // ---- a modal sheet takes focus (unless its content already did) and keeps Tab inside.
  useEffect(() => {
    const el = ref.current;
    if (!modal || !el || el.contains(document.activeElement)) return;
    const first = el.querySelector<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), [tabindex="0"]',
    );
    (first ?? el).focus({ preventScroll: true });
  }, [modal]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!modal) return;
    if (e.key === 'Escape') {
      e.stopPropagation();
      dismiss.current();
    }
    keepTabInside(e, ref.current);
  };

  const motion = side ? 'sheet-side' : 'sheet';
  return createPortal(
    <>
      {modal && (
        // biome-ignore lint/a11y/noStaticElementInteractions: the scrim is a pointer convenience; Esc, Back and × close it too.
        // biome-ignore lint/a11y/useKeyWithClickEvents: as above.
        <div
          className={styles.scrim}
          data-motion="scrim"
          data-state={state}
          onClick={() => dismiss.current()}
        />
      )}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the grip drags the sheet (a pointer gesture); × and Back close it from the keyboard. */}
      <div
        ref={ref}
        // A modal sheet is the dialog; a non-modal one holds the dialogs of its menus.
        {...(modal
          ? { role: 'dialog', 'aria-modal': true, 'aria-label': label, tabIndex: -1 }
          : {})}
        data-sheet=""
        data-motion={motion}
        data-state={state}
        data-side={side || undefined}
        data-modal={modal || undefined}
        inert={state === 'exit'}
        className={[styles.sheet, className].filter(Boolean).join(' ')}
        onKeyDown={onKeyDown}
      >
        <div className={styles.grip} data-sheet-drag="" aria-hidden="true">
          <span className={styles.handle} />
        </div>
        {children}
      </div>
    </>,
    document.body,
  );
}

/** A sheet's header row (§4a): Back where the step has one, a caption over the word (Amiri 24
 * 700), Close. It is part of the drag zone, its buttons aside. */
export function SheetHead({
  kicker,
  title,
  onBack,
  backLabel = 'Back',
  onClose,
}: {
  kicker: ReactNode;
  title?: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  onClose: () => void;
}) {
  return (
    <div className={styles.head} data-sheet-drag="">
      {onBack && (
        <Button
          variant="ghost"
          iconOnly
          aria-label={backLabel}
          icon={<Icon name="back" />}
          className={styles.back}
          onClick={onBack}
        />
      )}
      <div className={styles.title}>
        <span className={styles.kicker}>{kicker}</span>
        {title !== undefined && (
          <span lang="ar" dir="rtl" className={styles.word}>
            {title}
          </span>
        )}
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
  );
}

// ---------------------------------------------------------------- the editor's shared sheet

/** Where the editor's sheet takes content, and whether it was already up when a content came. */
const useHost = create<{ slot: HTMLElement | null; up: boolean }>(() => ({
  slot: null,
  up: false,
}));

/** The body of the editor's one non-modal sheet: the label flow's menus render into it. */
export function SheetSlot({ state }: { state: 'enter' | 'exit' }) {
  const setSlot = useCallback((el: HTMLDivElement | null) => useHost.setState({ slot: el }), []);
  // "Up" from the commit after it arrived: content that comes later swaps in (fades), content
  // that came with it rides in with the sheet.
  useEffect(() => {
    useHost.setState({ up: state === 'enter' });
  }, [state]);
  useEffect(() => () => useHost.setState({ up: false }), []);
  return <div ref={setSlot} className={styles.slot} />;
}

export interface SheetContentProps {
  /** The dialog's name ("Choose the role of تُ"). */
  label: string;
  /** Presence: the content leaving (a swap, the advance) is inert and fades. */
  state: 'enter' | 'exit';
  kicker: ReactNode;
  title?: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  onClose: () => void;
  ref?: Ref<HTMLDivElement>;
  children: ReactNode;
}

/**
 * One menu's content in the editor's sheet: a non-modal dialog (role="dialog", aria-modal false)
 * with the sheet's header. Esc and × close it; Tab stays inside. On a swap the content leaving is
 * drawn over the one arriving and fades; while the advance waits for the next part it holds the
 * sheet's height (the height never animates, so options don't slide under a finger).
 */
export function SheetContent({
  label,
  state,
  kicker,
  title,
  onBack,
  backLabel,
  onClose,
  ref,
  children,
}: SheetContentProps) {
  const slot = useHost((s) => s.slot);
  const [swap] = useState(() => useHost.getState().up);
  const own = useRef<HTMLDivElement | null>(null);
  const setRef = useCallback(
    (el: HTMLDivElement | null) => {
      own.current = el;
      if (typeof ref === 'function') ref(el);
      else if (ref) ref.current = el;
    },
    [ref],
  );
  if (!slot) return null;
  return createPortal(
    <div
      ref={setRef}
      role="dialog"
      aria-modal="false"
      aria-label={label}
      tabIndex={-1}
      data-sheet-content=""
      data-state={state}
      data-swap={swap || undefined}
      inert={state === 'exit'}
      className={styles.content}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose();
        }
        keepTabInside(e, own.current);
      }}
    >
      <SheetHead
        kicker={kicker}
        title={title}
        onBack={onBack}
        backLabel={backLabel}
        onClose={onClose}
      />
      <div className={styles.body}>{children}</div>
    </div>,
    slot,
  );
}
