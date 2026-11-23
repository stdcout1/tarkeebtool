import { expect, type Page, test } from '@playwright/test';

// Classifying a phrase and linking it both ways, on the complete sample (nothing is saved).
const host = (p: Page) => p.getByTestId('diagram-host');
const tile = (p: Page, t: string) =>
  host(p)
    .locator('button[aria-pressed][lang=ar]')
    .filter({ hasText: new RegExp(`^${t}$`) });
const dialog = (p: Page) => p.getByRole('dialog', { name: /phrase/ });

test('classify a phrase, give it a role and link a word to it', async ({ page: p }) => {
  const errors: string[] = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('/preview/sample-1');
  await expect(p.getByText('Complete', { exact: true })).toBeVisible();

  // The two guessed جار ومجرور phrases: clicking a label opens its kind with the guess pressed.
  const pp = host(p).getByRole('button', { name: /^Phrase جار ومجرور: مِنَ البَيْتِ/ });
  await pp.click();
  await expect(dialog(p)).toBeVisible();
  await expect(dialog(p).getByRole('button', { name: /^جار ومجرور/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await p.keyboard.press('Escape');
  await expect(dialog(p)).toHaveCount(0);
  await expect(pp).toBeFocused();

  // A new phrase that can't be guessed opens on the kind step; 1 picks مركب إضافي, then a role.
  await p.keyboard.press('p');
  await tile(p, 'ذَهَبْ').click();
  await tile(p, 'تُ').click();
  await expect(dialog(p)).toHaveAccessibleName(/kind of the phrase/);
  await expect(host(p).getByRole('button', { name: /^Phrase مركب؟/ })).toBeVisible();
  await expect(dialog(p).getByRole('button', { name: /^مركب إضافي/ })).toBeFocused();
  await p.keyboard.press('1');
  await expect(dialog(p)).toHaveAccessibleName(/role of the phrase/);
  await dialog(p).getByRole('button', { name: 'فاعل', exact: true }).click();
  await expect(dialog(p)).toHaveCount(0);
  const poss = host(p).getByRole('button', { name: /^Phrase مركب إضافي · فاعل/ });
  await expect(poss).toBeVisible();

  // Word → phrase: Connect from a part to the phrase label draws a link into the phrase.
  await p.keyboard.press('c');
  await tile(p, 'المَسْجِدِ').click();
  await poss.click();
  await p.keyboard.press('v');
  const possId = await poss.getAttribute('data-phrase-label');
  await expect(host(p).locator(`[data-head="${possId}"]`)).toHaveText('مجرور');
  await p.screenshot({ path: 'test-results/phrases-linked.png', fullPage: true });

  // Its label reopens the kind step; Back from the role step returns to it.
  await poss.click();
  await expect(dialog(p).getByRole('button', { name: /^مركب إضافي/ })).toBeFocused();
  await p.keyboard.press('1');
  await dialog(p).getByRole('button', { name: 'Back to the kind' }).click();
  // A شبه جملة kind drops the role.
  await dialog(p)
    .getByRole('button', { name: /^شبه جملة ظرفية/ })
    .click();
  await expect(
    host(p).getByRole('button', { name: /^Phrase شبه جملة ظرفية: ذَهَبْ تُ/ }),
  ).toBeVisible();
  await p.screenshot({ path: 'test-results/phrases.png', fullPage: true });
  expect(errors).toEqual([]);
});
