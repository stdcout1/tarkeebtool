import type { Page } from '@playwright/test';

/** How wide the page is, and what sticks out past the screen's edge (for the failure message). */
export function measure(page: Page) {
  const width = page.viewportSize()?.width ?? 0;
  return page.evaluate((width) => {
    const over = (el: Element | null) => !!el && el.getBoundingClientRect().right > width + 1;
    // Inside a scroller of its own (the diagram, the vocab table) it can't widen the page.
    const scrolled = (el: Element | null) => {
      for (let e = el; e && e !== document.body; e = e.parentElement) {
        if (getComputedStyle(e).overflowX !== 'visible') return true;
      }
      return false;
    };
    const name = (el: Element) =>
      `${el.tagName.toLowerCase()}${[...el.classList].map((c) => `.${c}`).join('')}`;
    const outermost = [...document.body.querySelectorAll('*')].filter(
      (el) => over(el) && !over(el.parentElement) && !scrolled(el.parentElement),
    );
    return {
      width: document.documentElement.scrollWidth,
      sticksOut: outermost
        .slice(0, 6)
        .map((el) => `${name(el)} to ${Math.round(el.getBoundingClientRect().right)}px`),
    };
  }, width);
}

/** Visible text fields under 16px (iOS zooms in when one is focused). */
export function smallFields(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('input, select, textarea')]
      .filter((el) => el.getClientRects().length > 0)
      .filter(
        (el) => !['checkbox', 'radio', 'range', 'hidden'].includes(el.getAttribute('type') ?? ''),
      )
      .map((el) => ({
        field:
          el.getAttribute('aria-label') ||
          el.getAttribute('placeholder') ||
          el.getAttribute('name') ||
          el.id ||
          el.tagName,
        px: Number.parseFloat(getComputedStyle(el).fontSize),
      }))
      .filter((f) => f.px < 16),
  );
}

/** Visible controls (menu options included) smaller than 44 × 44, outside the diagram and the
 * grammar map's canvas (drawn to scale; `a11y.spec.ts` holds them to 24 × 24). */
export function smallTargets(page: Page) {
  return page.evaluate(() => {
    const controls =
      'button, a[href], input, select, textarea, [role="button"], [role="tab"], [role="option"]';
    return [...document.querySelectorAll<HTMLElement>(controls)]
      .filter(
        (el) => !el.closest('[data-diagram-scroller], .react-flow, .visually-hidden, [inert]'),
      )
      .filter((el) => el.getClientRects().length > 0)
      .filter((el) => getComputedStyle(el).visibility !== 'hidden')
      .map((el) => {
        // A field inside its <label>: the label is what a finger hits (a tap there focuses it).
        const r = (
          el.matches('input, select, textarea') && el.closest('label')
            ? (el.closest('label') as HTMLElement)
            : el
        ).getBoundingClientRect();
        const name = (el.getAttribute('aria-label') || el.textContent || el.tagName).trim();
        return { name: name.slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) };
      })
      .filter((t) => t.w < 44 || t.h < 44);
  });
}
