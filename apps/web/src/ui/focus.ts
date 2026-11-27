import type { KeyboardEvent } from 'react';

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
