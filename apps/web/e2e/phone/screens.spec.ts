import { test } from '@playwright/test';
import { open, ROUTES } from './routes.ts';

/**
 * Screenshots of every page at a phone, a tablet and a phone on its side, for review and for the
 * design canvas's Mobile page. Only with SHOTS=<folder>, and only in the `phone` project:
 *   SHOTS=/tmp/shots npm run e2e:phone -w @tarkeeb/web -- screens
 */
const SIZES = [
  { width: 390, height: 844 },
  { width: 820, height: 1180 },
  { width: 844, height: 390 },
];

test('screenshots', async ({ page }, info) => {
  test.skip(!process.env.SHOTS || info.project.name !== 'phone', 'SHOTS=<folder> to take them');
  test.setTimeout(120_000);
  for (const size of SIZES) {
    await page.setViewportSize(size);
    for (const { name, path } of ROUTES) {
      await open(page, path);
      await page.screenshot({
        path: `${process.env.SHOTS}/${name}-${size.width}x${size.height}.png`,
      });
    }
  }
});
