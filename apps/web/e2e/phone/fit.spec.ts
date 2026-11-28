import { expect, type Page, test } from '@playwright/test';
import { open, ROUTES } from './routes.ts';

/**
 * At phone width no page is wider than the screen (a phone browser zooms out to show it all), and
 * no field is under 16px (iOS zooms in when one is focused). Pages at rest: menus and sheets get
 * their own checks as they are built (docs/mobile-plan.md).
 */

/** How wide the page is, and what sticks out past the screen's edge (for the failure message). */
function measure(page: Page) {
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

/** Visible text fields under 16px. */
function smallFields(page: Page) {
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

for (const { name, path } of ROUTES) {
  test(`${name} fits the screen`, async ({ page }) => {
    await open(page, path);
    const { width, sticksOut } = await measure(page);
    expect(width, `sticks out: ${sticksOut.join(', ')}`).toBeLessThanOrEqual(
      page.viewportSize()?.width ?? 0,
    );
    expect(await smallFields(page)).toEqual([]);
  });
}

test.describe('signed out', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('sign-in fits the screen', async ({ page }) => {
    await open(page, '/');
    await expect(page.getByRole('button', { name: 'Sign in' }).last()).toBeVisible();
    const { width, sticksOut } = await measure(page);
    expect(width, `sticks out: ${sticksOut.join(', ')}`).toBeLessThanOrEqual(
      page.viewportSize()?.width ?? 0,
    );
    expect(await smallFields(page)).toEqual([]);
  });
});
