import { expect, type Page, test } from '@playwright/test';
import { open } from './routes.ts';

/**
 * Screenshots of the diagram at phone width (phase 3), for review and the canvas's "Built" row:
 * the sentence card in each state. Only with SHOTS=<folder>, only in the `phone` project:
 *   SHOTS=/tmp/shots npm run e2e:phone -w @tarkeeb/web -- screens
 */

const card = (p: Page) => p.getByRole('region', { name: 'Sentence analysis' });
const host = (p: Page) => p.getByTestId('diagram-host');
const scroller = (p: Page) => p.locator('[data-diagram-scroller]');
const settle = (p: Page) => p.waitForTimeout(450); // past every 300 ms move

/** The screen scrolled down to the sentence card (the toolbar above it is phase 2's). */
async function shot(p: Page, name: string) {
  await settle(p);
  const box = await card(p).boundingBox();
  if (!box) throw new Error('no card');
  await p.evaluate((y) => window.scrollBy(0, y), box.y - 8);
  await settle(p);
  await p.screenshot({ path: `${process.env.SHOTS}/diagram-${name}.png` });
}

test('diagram screenshots', async ({ page: p }, info) => {
  test.skip(!process.env.SHOTS || info.project.name !== 'phone', 'SHOTS=<folder> to take them');
  test.setTimeout(120_000);
  await p.setViewportSize({ width: 390, height: 844 });

  // 3a: a short Qiṣaṣ sentence opens on its words (it showed none before).
  await open(p, '/books/qisas/3');
  await shot(p, 'short-390');

  // 3a, 3e: ex01 opens at its first word; the left edge fades (more words that way).
  await open(p, '/preview/examples/ex01');
  await shot(p, 'opens-390');

  // 3c: the cursor followed to مِنَ, centred, its menu open.
  await open(p, '/preview/split');
  await host(p).locator('button[data-part-id]').first().click();
  await p.keyboard.press('2');
  await p.keyboard.press('Enter');
  await p.keyboard.press('1');
  await p.keyboard.type('fa');
  await p.keyboard.press('Enter');
  await expect(p.getByRole('dialog', { name: 'Choose the type of مِنَ' })).toBeVisible();
  await shot(p, 'follows-390');
  await p.keyboard.press('Escape');

  // 3d: ex03 scrolled half way: each construction label in the part of its bracket that shows.
  await open(p, '/preview/examples/ex03');
  await scroller(p).evaluate((el) => {
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  });
  await shot(p, 'labels-390');

  // 3e: the overview.
  await p.locator('[data-overview-toggle]').click();
  await shot(p, 'overview-390');

  // 3d at a tablet's width (standard geometry): ex03 scrolled to its left end.
  await p.setViewportSize({ width: 820, height: 1180 });
  await open(p, '/preview/examples/ex03');
  await scroller(p).evaluate((el) => {
    el.scrollLeft = 0;
  });
  await shot(p, 'labels-820');
});
