import { expect, type Page, test } from '@playwright/test';

// Drives the editor through the design's flow on /preview/blank (nothing is saved).
const host = (p: Page) => p.getByTestId('diagram-host');
const tile = (p: Page, t: string) =>
  host(p)
    .locator('button[aria-pressed][lang=ar]')
    .filter({ hasText: new RegExp(`^${t}$`) });
const type = (p: Page, t: string) =>
  p
    .getByRole('toolbar', { name: 'Label the selected word' })
    .getByRole('button', { name: t, exact: true });
const role = (p: Page, r: string) =>
  p.getByRole('dialog').getByRole('button', { name: r, exact: true });

async function label(p: Page, word: string, t: string, r: string) {
  await tile(p, word).click();
  await type(p, t).click();
  await role(p, r).click();
}

test('analyse the sample sentence by hand', async ({ page: p }) => {
  const errors: string[] = [];
  p.on('pageerror', (e) => errors.push(e.message));
  // Suggestions are off by default; this flow uses them.
  await p.addInitScript(() =>
    localStorage.setItem(
      'tarkeeb.settings',
      JSON.stringify({ state: { suggestions: true }, version: 1 }),
    ),
  );
  await p.goto('/preview/blank');
  await expect(p.getByText('Not started')).toBeVisible();
  await expect(p.getByText('splits a word into parts')).toBeVisible();

  // Split (S): the last letter is preselected; Enter cuts it off.
  await tile(p, 'ذَهَبْتُ').click();
  await p.keyboard.press('s');
  await expect(p.getByText('Splitting')).toBeVisible();
  await p.keyboard.press('Enter');
  await p.keyboard.press('Escape');
  await p.keyboard.press('v');
  await expect(tile(p, 'ذَهَبْ')).toBeVisible();
  await expect(tile(p, 'تُ')).toBeVisible();

  // The i'rab grows as you label: nothing before the first role, one line after it.
  const irab = p.locator('ol[lang="ar"] > li');
  await expect(irab).toHaveCount(0);
  await label(p, 'ذَهَبْ', 'فعل', 'فعل ماضٍ');
  await expect(irab).toHaveCount(1);
  await expect(irab.first()).toContainText('ذَهَبْ:');
  await label(p, 'تُ', 'اسم', 'فاعل');
  await p.keyboard.press('c');
  await tile(p, 'تُ').click();
  await tile(p, 'ذَهَبْ').click();
  await p.keyboard.press('v');

  // A noun after a حرف جر: the role popover leads with the suggestion; Enter takes it.
  for (const [jarr, majrur] of [
    ['مِنَ', 'البَيْتِ'],
    ['إِلَى', 'المَسْجِدِ'],
  ]) {
    await label(p, jarr as string, 'حرف', 'حرف جر');
    await tile(p, majrur as string).click();
    await type(p, 'اسم').click();
    await expect(p.getByRole('dialog').getByText('Suggested')).toBeVisible();
    await expect(host(p).getByText('suggested · Enter')).toBeVisible();
    await p.keyboard.press('Enter');
    await expect(host(p).getByText('suggested · Enter')).toHaveCount(0);
  }
  await expect(p.getByText('6 of 6 parts labelled')).toBeVisible();

  // Phrases, then attach both to the verb.
  await p.keyboard.press('p');
  for (const t of ['مِنَ', 'البَيْتِ', 'إِلَى', 'المَسْجِدِ']) await tile(p, t).click();
  await p.keyboard.press('c');
  const phrases = host(p).getByRole('button', { name: 'شبه جملة' });
  await expect(phrases).toHaveCount(2);
  for (const i of [0, 1]) {
    await phrases.nth(i).click();
    await tile(p, 'ذَهَبْ').click();
  }
  await p.keyboard.press('v');

  await expect(p.getByText('Complete', { exact: true })).toBeVisible();
  await expect(irab).toHaveCount(7);
  await expect(irab.last()).toContainText('متعلقان بالفعل «ذَهَبَ»');

  // Undo / redo step through the history.
  await p.keyboard.press('Control+z');
  await expect(p.getByText('Complete', { exact: true })).toHaveCount(0);
  await p.keyboard.press('Control+Shift+z');
  await expect(p.getByText('Complete', { exact: true })).toBeVisible();

  // Erase a link, then undo it.
  await p.keyboard.press('e');
  await host(p).getByRole('button', { name: 'فاعل', exact: true }).click();
  await expect(p.getByText('Complete', { exact: true })).toHaveCount(0);
  await p.keyboard.press('Control+z');
  await expect(p.getByText('Complete', { exact: true })).toBeVisible();

  await p.keyboard.press('v');
  await p.screenshot({ path: 'test-results/editing-complete.png', fullPage: true });

  // Hidden (H): pick a common implied word from the list; undo removes it.
  await p.keyboard.press('h');
  await tile(p, 'ذَهَبْ').click();
  await p.getByRole('dialog').getByRole('button', { name: 'هِيَ', exact: true }).click();
  await expect(host(p).getByText('هِيَ')).toBeVisible();
  await p.keyboard.press('Control+z');
  await expect(host(p).getByText('هِيَ')).toHaveCount(0);
  expect(errors).toEqual([]);
});
