import { expect, type Page, test } from '@playwright/test';

// What's new (docs/decisions.md, "What's new"): a browser that has never opened the page sees a
// dot on the Library's link; opening it marks the newest deploy as seen, and the dot goes.
test.use({ storageState: { cookies: [], origins: [] } });

const shot = async (p: Page, name: string) => {
  if (!process.env.SHOTS) return;
  await p.waitForTimeout(600);
  await p.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true });
};
const link = (p: Page) => p.getByRole('link', { name: /^What’s new/ });
// One card per deploy, newest first (src/whats-new/deploys.ts).
const cards = (p: Page) => p.getByRole('main').getByRole('region');

test('Library dot → What’s new → back, and the dot is gone', async ({ page: p }) => {
  const username = `whatsnew_${Date.now().toString(36)}`;
  const res = await p.request.post('/api/auth/signup', {
    data: { username, password: 'a whats-new password' },
  });
  expect(res.status()).toBe(201);

  await p.goto('/');
  await expect(link(p)).toHaveAccessibleName('What’s new (new changes)');
  await shot(p, 'whats-new-library-dot');

  await link(p).click();
  await expect(p).toHaveURL(/\/whats-new$/);
  await expect(p.getByRole('heading', { level: 1, name: 'What’s new' })).toBeVisible();
  // Only the newest is new on a first visit; every card has a title and its changes.
  await expect(cards(p).first().getByText('New', { exact: true })).toBeVisible();
  await expect(p.getByText('New', { exact: true })).toHaveCount(1);
  for (const card of await cards(p).all()) {
    await expect(card.getByRole('heading', { level: 2 })).toBeVisible();
    await expect(card.getByRole('listitem').first()).toBeVisible();
  }
  await expect(p.getByRole('region', { name: 'Tarkeeb is online' })).toBeVisible();
  await shot(p, 'whats-new-page');

  await p.getByRole('link', { name: 'Back to the library' }).click();
  await expect(p.getByRole('heading', { name: 'Welcome', exact: true })).toBeVisible();
  await expect(link(p)).toHaveAccessibleName('What’s new');

  // The next visit has nothing new.
  await p.goto('/whats-new');
  await expect(cards(p).first().getByRole('heading', { level: 2 })).toBeVisible();
  await expect(p.getByText('New', { exact: true })).toHaveCount(0);

  if (process.env.SHOTS) {
    await p.setViewportSize({ width: 390, height: 844 });
    await shot(p, 'whats-new-narrow');
    await p.goto('/');
    await shot(p, 'whats-new-library-narrow');
  }
});
