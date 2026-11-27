import { type KeyboardEvent, useState } from 'react';

const TABBABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keeps Tab inside a non-modal popover while it is open (labelling flow v2: "popovers keep Tab
 * inside themselves"): from the last control Tab wraps to the first, and back. Esc and outside
 * clicks still close it, and focus returns to the cursor.
 */
export function keepTabInside(e: KeyboardEvent, root: HTMLElement | null) {
  if (e.key !== 'Tab' || !root) return;
  const items = [...root.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (el) => !el.closest('[inert]'),
  );
  const first = items[0];
  const last = items.at(-1);
  if (!first || !last) return;
  // Focus may sit on the popover itself (or a non-tabbable part of it): it counts as before all.
  const i = items.indexOf(document.activeElement as HTMLElement);
  if (e.shiftKey && i <= 0) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (i === -1 || i === items.length - 1)) {
    e.preventDefault();
    first.focus();
  }
}

/** A text field (or select): there letters type, so no single-key shortcut may fire. */
export const isField = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement &&
  (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

/** What had focus when a panel, card or menu opened (read once, on its first render). */
export function useOpener(): HTMLElement | null {
  const [opener] = useState(() =>
    typeof document === 'undefined' ? null : (document.activeElement as HTMLElement | null),
  );
  return opener;
}

/** Focus goes back to the opener if it can take it, else `fallback` decides. */
export function giveBack(opener: HTMLElement | null, fallback?: () => void) {
  const usable =
    opener &&
    opener !== document.body &&
    opener.isConnected &&
    !opener.closest('[inert]') &&
    !(opener as HTMLButtonElement).disabled;
  if (usable) opener.focus({ preventScroll: true });
  else fallback?.();
}

/**
 * Esc in a panel or card (the inspector, notes, a vocab entry, the term form): in a field it only
 * leaves the field (focus goes to the panel, and the field commits as on blur); elsewhere it
 * closes the panel, and `close` gives focus back to what opened it. The root needs tabIndex -1.
 */
export function panelEscape(e: KeyboardEvent, root: HTMLElement | null, close: () => void) {
  if (e.key !== 'Escape' || e.defaultPrevented) return;
  e.preventDefault();
  e.stopPropagation();
  if (isField(e.target) && root && e.target !== root) {
    root.focus({ preventScroll: true });
    return;
  }
  close();
}
