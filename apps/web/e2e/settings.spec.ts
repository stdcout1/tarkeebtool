import { expect, type Page, test } from '@playwright/test';

const host = (p: Page) => p.getByTestId('diagram-host');
const tile = (p: Page, t: string) =>
  host(p)
    .locator('button[aria-pressed][lang=ar]')
    .filter({ hasText: new RegExp(`^${t}$`) });

/** Leave the sentence at a point where the v1 rule suggests البَيْتِ → مِنَ. */
async function setUp(p: Page) {
  await p.goto('/preview/blank');
  await tile(p, 'مِنَ').click();
  await p.getByRole('button', { name: 'حرف', exact: true }).click();
  await p.getByRole('dialog').getByRole('button', { name: 'حرف جر', exact: true }).click();
  await tile(p, 'البَيْتِ').click();
  await p.getByRole('button', { name: 'اسم', exact: true }).click();
}

test('suggestions are off by default; turning them on in Settings sticks', async ({ page: p }) => {
  await setUp(p);
  await expect(p.getByRole('dialog').getByText('Suggested')).toHaveCount(0);
  await p.keyboard.press('Escape');

  await p.getByRole('button', { name: 'Settings' }).click();
  const sw = p.getByRole('switch', { name: 'Suggestions' });
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  await p.keyboard.press('Escape');
  await expect(host(p).getByText('suggested · Enter')).toBeVisible();

  // The setting is kept in this browser.
  await setUp(p);
  await expect(p.getByRole('dialog').getByText('Suggested')).toBeVisible();
});

test('the info button opens a modal that Escape closes', async ({ page: p }) => {
  await p.goto('/preview/blank');
  await p.getByRole('button', { name: 'How Tarkeeb works' }).click();
  const modal = p.getByRole('dialog', { name: 'How Tarkeeb works' });
  await expect(modal).toBeVisible();
  await expect(modal.getByText('مرفوع')).toBeVisible();
  await p.screenshot({ path: 'test-results/info-modal.png' });
  await p.keyboard.press('Escape');
  await expect(modal).toHaveCount(0);
});
