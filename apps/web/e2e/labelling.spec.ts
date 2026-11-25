import { expect, type Page, test } from '@playwright/test';

// The labelling flow (docs/HANDOFF-labelling-flow.md §7), on /preview/split: the sample sentence
// split into its six parts, nothing labelled, nothing saved.
const host = (p: Page) => p.getByTestId('diagram-host');
const tile = (p: Page, t: string) =>
  host(p)
    .locator('button[data-part-id]')
    .filter({ hasText: new RegExp(`^${t}$`) });
const dialog = (p: Page, step: 'type' | 'role', word: string) =>
  p.getByRole('dialog', { name: `Choose the ${step} of ${word}` });
const TYPE = { اسم: 'اسم noun', فعل: 'فعل verb', حرف: 'حرف particle' } as const;
const pickType = (p: Page, t: keyof typeof TYPE) =>
  p.getByRole('dialog').getByRole('button', { name: TYPE[t], exact: true }).click();
const pickRole = (p: Page, r: string) =>
  p.getByRole('dialog').getByRole('button', { name: r, exact: true }).click();
const live = (p: Page) => p.locator('[aria-live="polite"]').last();

/** [part, type, role, the part that opens next] in reading order. */
const PLAN: [string, keyof typeof TYPE, string, string | null][] = [
  ['ذَهَبْ', 'فعل', 'فعل', 'تُ'],
  ['تُ', 'اسم', 'فاعل', 'مِنَ'],
  ['مِنَ', 'حرف', 'حرف جر', 'البَيْتِ'],
  ['البَيْتِ', 'اسم', 'مجرور', 'إِلَى'],
  ['إِلَى', 'حرف', 'حرف جر', 'المَسْجِدِ'],
  ['المَسْجِدِ', 'اسم', 'مجرور', null],
];

async function labelAll(p: Page) {
  await tile(p, 'ذَهَبْ').click();
  for (const [, type, role, next] of PLAN) {
    await pickType(p, type);
    await pickRole(p, role);
    if (next) await expect(dialog(p, 'type', next)).toBeVisible({ timeout: 400 });
  }
  await expect(p.getByRole('dialog')).toHaveCount(0);
}

test.beforeEach(async ({ page: p }) => {
  await p.goto('/preview/split');
  // A cut alone is not an analysis: nothing is labelled yet.
  await expect(p.getByText('Not started')).toBeVisible();
  await expect(p.getByText('5 words · 6 parts')).toBeVisible();
});

test('1 · the sentence is labelled in 13 clicks, each next part opening by itself', async ({
  page: p,
}) => {
  await labelAll(p);
  await expect(p.getByRole('dialog')).toHaveCount(0);
  await expect(p.getByText('6 of 6 parts labelled')).toBeVisible();
  await expect(live(p)).toContainText('All parts labelled');
});

test("2 · the i'rab grows with the labels, one line per labelled part", async ({ page: p }) => {
  await labelAll(p);
  const lines = p.getByRole('list', { name: "I'rab, word by word" }).locator('li');
  await expect(lines).toHaveCount(6);
  await expect(lines.nth(0)).toHaveText('ذَهَبْ: فعل.');
  await expect(lines.nth(1)).toHaveText('تُ: اسم، فاعل.');
  await expect(lines.nth(2)).toHaveText('مِنَ: حرف جر.');
  await expect(lines.nth(3)).toHaveText('البَيْتِ: اسم مجرور.');
});

test('3 · Esc closes the popover and returns focus to the part', async ({ page: p }) => {
  await tile(p, 'مِنَ').click();
  await expect(dialog(p, 'type', 'مِنَ')).toBeVisible();
  await p.keyboard.press('Escape');
  await expect(p.getByRole('dialog')).toHaveCount(0);
  await expect(tile(p, 'مِنَ')).toHaveAttribute('aria-label', 'مِنَ');
  await expect(tile(p, 'مِنَ')).toBeFocused();
});

test('4 · Back returns to the type step and leaves the type alone', async ({ page: p }) => {
  await tile(p, 'ذَهَبْ').click();
  await pickType(p, 'فعل');
  await expect(dialog(p, 'role', 'ذَهَبْ')).toBeVisible();
  await p.getByRole('button', { name: 'Back to the type' }).click();
  await expect(dialog(p, 'type', 'ذَهَبْ')).toBeVisible();
  await expect(tile(p, 'ذَهَبْ')).toHaveAttribute('aria-label', 'ذَهَبْ, فعل');
});

test('5 · a labelled part only selects; its role chip reopens the role step', async ({
  page: p,
}) => {
  await tile(p, 'ذَهَبْ').click();
  await pickType(p, 'فعل');
  await pickRole(p, 'فعل');
  await expect(dialog(p, 'type', 'تُ')).toBeVisible();
  await p.keyboard.press('Escape');
  await tile(p, 'ذَهَبْ').click();
  await expect(p.getByRole('dialog')).toHaveCount(0);
  await expect(tile(p, 'ذَهَبْ')).toHaveAttribute('aria-pressed', 'true');
  await host(p).getByRole('button', { name: 'Role for ذَهَبْ: فعل' }).click();
  await expect(dialog(p, 'role', 'ذَهَبْ')).toBeVisible();
});

test('6 · undo removes the role, keeps the type and closes the popover', async ({ page: p }) => {
  await tile(p, 'ذَهَبْ').click();
  await pickType(p, 'فعل');
  await pickRole(p, 'فعل');
  await expect(dialog(p, 'type', 'تُ')).toBeVisible();
  await p.keyboard.press('Control+z');
  await expect(p.getByRole('dialog')).toHaveCount(0);
  await expect(tile(p, 'ذَهَبْ')).toHaveAttribute('aria-label', 'ذَهَبْ, فعل');
});

test('7 · a click during the advance wins over the advance', async ({ page: p }) => {
  await tile(p, 'ذَهَبْ').click();
  await pickType(p, 'فعل');
  await pickRole(p, 'فعل');
  // Forced: the click must land inside the 180 ms advance, without waiting for animations to settle.
  await tile(p, 'مِنَ').click({ timeout: 150, force: true });
  await expect(dialog(p, 'type', 'مِنَ')).toBeVisible();
  await p.waitForTimeout(400);
  await expect(dialog(p, 'type', 'مِنَ')).toBeVisible();
  await expect(dialog(p, 'type', 'تُ')).toHaveCount(0);
});

test('8 · the whole sentence can be labelled from the keyboard', async ({ page: p }) => {
  await tile(p, 'ذَهَبْ').focus();
  await p.keyboard.press('Enter');
  // [part, type key, role search]: Tab from the chips reaches the search field; Shift+Tab comes
  // back to the first matching chip.
  const steps: [string, string, string][] = [
    ['ذَهَبْ', '2', 'fiil'],
    ['تُ', '1', 'fail'],
    ['مِنَ', '3', 'harf_jarr'],
    ['البَيْتِ', '1', 'majrur'],
    ['إِلَى', '3', 'harf_jarr'],
    ['المَسْجِدِ', '1', 'majrur'],
  ];
  for (const [word, key, role] of steps) {
    await expect(dialog(p, 'type', word)).toBeVisible();
    await p.keyboard.press(key);
    const d = dialog(p, 'role', word);
    await expect(d).toBeVisible();
    // Wait for each focus hand-off: first chip → search field → first matching chip.
    await expect(d.locator('[data-role-chip]').first()).toBeFocused();
    await p.keyboard.press('Tab');
    await expect(d.getByRole('searchbox')).toBeFocused();
    await p.keyboard.type(role);
    await expect(d.getByRole('searchbox')).toHaveValue(role);
    await p.keyboard.press('Shift+Tab');
    await expect(d.locator('[data-role-chip]').first()).toBeFocused();
    await p.keyboard.press('Enter');
  }
  await expect(p.getByText('6 of 6 parts labelled')).toBeVisible();
  await expect(tile(p, 'المَسْجِدِ')).toHaveAttribute('aria-label', 'المَسْجِدِ, اسم, مجرور');
});

test('9 · reduced motion: fades only, instant close, instant advance', async ({ page: p }) => {
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await tile(p, 'ذَهَبْ').click();
  const d = dialog(p, 'type', 'ذَهَبْ');
  await expect(d).toBeVisible();
  const anim = await d.evaluate((el) => {
    const cs = getComputedStyle(el);
    return [cs.animationName, cs.animationDuration];
  });
  expect(anim).toEqual(['fade-in', '0.1s']);
  await p.keyboard.press('Escape');
  await expect(p.getByRole('dialog')).toHaveCount(0, { timeout: 50 });
  await tile(p, 'ذَهَبْ').click();
  await pickType(p, 'فعل');
  await pickRole(p, 'فعل');
  await expect(dialog(p, 'type', 'تُ')).toBeVisible({ timeout: 150 });
});

test('10 · screenshots of frames A, B and C', async ({ page: p }) => {
  await tile(p, 'ذَهَبْ').click();
  await p.waitForTimeout(300);
  await p.screenshot({ path: 'test-results/flow-A-type.png' });
  await pickType(p, 'فعل');
  await p.waitForTimeout(450);
  await p.screenshot({ path: 'test-results/flow-B-role.png' });
  await pickRole(p, 'فعل');
  await p.waitForTimeout(450);
  await p.screenshot({ path: 'test-results/flow-C-next.png' });
});
