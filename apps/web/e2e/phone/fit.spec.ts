import { expect, test } from '@playwright/test';
import { measure, smallFields } from './checks.ts';
import { open, ROUTES } from './routes.ts';

/**
 * At phone width no page is wider than the screen (a phone browser zooms out to show it all), and
 * no field is under 16px (iOS zooms in when one is focused). Pages at rest: menus and sheets get
 * their own checks as they are built (docs/mobile-plan.md).
 */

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
