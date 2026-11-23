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
  ['ذَهَبْ', 'فعل', 'فعل ماضٍ', 'تُ'],
  ['تُ', 'اسم', 'فاعل', 'مِنَ'],
  ['مِنَ', 'حرف', 'حرف جر', 'البَيْتِ'],
  ['البَيْتِ', 'اسم', 'اسم مجرور', 'إِلَى'],
  ['إِلَى', 'حرف', 'حرف جر', 'المَسْجِدِ'],
  ['المَسْجِدِ', 'اسم', 'اسم مجرور', null],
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
  await expect(p.getByText('0 of 6 parts labelled')).toBeVisible();
});

test('1 · the sentence is labelled in 13 clicks, each next part opening by itself', async ({
  page: p,
}) => {
  await labelAll(p);
  await expect(p.getByRole('dialog')).toHaveCount(0);
  await expect(p.getByText('6 of 6 parts labelled')).toBeVisible();
  await expect(live(p)).toContainText('All parts labelled');
});

test("2 · the i'rab: labels first, then the lines that name the head once linked", async ({
  page: p,
}) => {
  await labelAll(p);
  const lines = p.locator('ol[lang="ar"] > li');
  await expect(lines).toHaveCount(6);
  const expected = [
    'ذَهَبْ: فعل ماضٍ مبني على السكون لاتصاله بتاء الفاعل.',
    'تُ: ضمير متصل مبني على الضم في محل رفع فاعل.',
    'مِنَ: حرف جر مبني على السكون، وحُرِّك بالفتح لالتقاء الساكنين، لا محل له من الإعراب.',
    'البَيْتِ: اسم مجرور بـ«مِن» وعلامة جره الكسرة الظاهرة على آخره.',
    'إِلَى: حرف جر مبني على السكون، لا محل له من الإعراب.',
    'المَسْجِدِ: اسم مجرور بـ«إلى» وعلامة جره الكسرة الظاهرة على آخره.',
  ];
  for (const i of [0, 1, 2, 4]) await expect(lines.nth(i)).toHaveText(expected[i] as string);
  // Connect (C) gives the مجرور their heads; then all six match docs/HANDOFF.md §11.
  await p.keyboard.press('c');
  for (const [dep, head] of [
    ['تُ', 'ذَهَبْ'],
    ['البَيْتِ', 'مِنَ'],
    ['المَسْجِدِ', 'إِلَى'],
  ] as const) {
    await tile(p, dep).click();
    await tile(p, head).click();
  }
  for (const [i, text] of expected.entries()) await expect(lines.nth(i)).toHaveText(text);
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
  await pickRole(p, 'فعل ماضٍ');
  await expect(dialog(p, 'type', 'تُ')).toBeVisible();
  await p.keyboard.press('Escape');
  await tile(p, 'ذَهَبْ').click();
  await expect(p.getByRole('dialog')).toHaveCount(0);
  await expect(tile(p, 'ذَهَبْ')).toHaveAttribute('aria-pressed', 'true');
  await host(p).getByRole('button', { name: 'Role for ذَهَبْ: فعل ماضٍ' }).click();
  await expect(dialog(p, 'role', 'ذَهَبْ')).toBeVisible();
});

test('6 · undo removes the role, keeps the type and closes the popover', async ({ page: p }) => {
  await tile(p, 'ذَهَبْ').click();
  await pickType(p, 'فعل');
  await pickRole(p, 'فعل ماضٍ');
  await expect(dialog(p, 'type', 'تُ')).toBeVisible();
  await p.keyboard.press('Control+z');
  await expect(p.getByRole('dialog')).toHaveCount(0);
  await expect(tile(p, 'ذَهَبْ')).toHaveAttribute('aria-label', 'ذَهَبْ, فعل');
});

test('7 · a click during the advance wins over the advance', async ({ page: p }) => {
  await tile(p, 'ذَهَبْ').click();
  await pickType(p, 'فعل');
  await pickRole(p, 'فعل ماضٍ');
  await tile(p, 'مِنَ').click({ timeout: 150 });
  await expect(dialog(p, 'type', 'مِنَ')).toBeVisible();
  await p.waitForTimeout(400);
  await expect(dialog(p, 'type', 'مِنَ')).toBeVisible();
  await expect(dialog(p, 'type', 'تُ')).toHaveCount(0);
});

test('8 · the whole sentence can be labelled from the keyboard', async ({ page: p }) => {
  await tile(p, 'ذَهَبْ').focus();
  await p.keyboard.press('Enter');
  // [part, type key, ← presses to reach the role in reading order]
  const steps: [string, string, number][] = [
    ['ذَهَبْ', '2', 0], // فعل ماضٍ
    ['تُ', '1', 0], // فاعل
    ['مِنَ', '3', 0], // حرف جر
    ['البَيْتِ', '1', 7], // اسم مجرور: past the 4 مرفوع and 3 منصوب roles
    ['إِلَى', '3', 0],
    ['المَسْجِدِ', '1', 7],
  ];
  for (const [word, key, lefts] of steps) {
    await expect(dialog(p, 'type', word)).toBeVisible();
    await p.keyboard.press(key);
    await expect(dialog(p, 'role', word)).toBeVisible();
    for (let i = 0; i < lefts; i++) await p.keyboard.press('ArrowLeft');
    await p.keyboard.press('Enter');
  }
  await expect(p.getByText('6 of 6 parts labelled')).toBeVisible();
  await expect(tile(p, 'المَسْجِدِ')).toHaveAttribute('aria-label', 'المَسْجِدِ, اسم, اسم مجرور');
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
  await pickRole(p, 'فعل ماضٍ');
  await expect(dialog(p, 'type', 'تُ')).toBeVisible({ timeout: 150 });
});

test('10 · screenshots of frames A, B and C', async ({ page: p }) => {
  await tile(p, 'ذَهَبْ').click();
  await p.waitForTimeout(300);
  await p.screenshot({ path: 'test-results/flow-A-type.png' });
  await pickType(p, 'فعل');
  await p.waitForTimeout(450);
  await p.screenshot({ path: 'test-results/flow-B-role.png' });
  await pickRole(p, 'فعل ماضٍ');
  await p.waitForTimeout(450);
  await p.screenshot({ path: 'test-results/flow-C-next.png' });
});
