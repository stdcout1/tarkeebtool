import { expect, test } from '@playwright/test';

test('golden fixture renders read-only like the "3 · Complete" frame', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/preview/sample-1');
  await page.evaluate(() => document.fonts.ready);

  await expect(page.getByRole('heading', { name: 'Sentence 1' })).toBeVisible();
  await expect(page.getByText('Complete', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Select', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('ol[lang="ar"] > li')).toHaveCount(7);
  await expect(page.locator('ol[lang="ar"] > li').last()).toContainText('متعلقان بالفعل «ذَهَبَ»');

  // Word left edges in the 960px host match the frame (HANDOFF §11 layout check).
  const host = await page.getByTestId('diagram-host').boundingBox();
  const lefts = await page
    .getByTestId('diagram-host')
    .locator('button[lang="ar"][aria-pressed]')
    .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().left));
  expect(host?.width).toBe(960);
  expect(lefts.map((x) => Math.round(x - (host?.x ?? 0)))).toEqual([784, 720, 592, 416, 288, 80]);

  // Toolbar fits on one row at 1440px.
  const header = await page.locator('header').boundingBox();
  expect(header?.height).toBeLessThanOrEqual(61);

  await page.screenshot({ path: 'test-results/preview-sample-1.png', fullPage: true });
  expect(errors).toEqual([]);
});
