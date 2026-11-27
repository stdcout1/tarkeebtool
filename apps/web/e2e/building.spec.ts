import { expect, type Page, test } from '@playwright/test';

// Building a tarkīb in the editor (spec §13.2) on the bare practice sentence; nothing is saved.
const host = (p: Page) => p.getByTestId('diagram-host');
const tile = (p: Page, t: string) =>
  host(p)
    .locator('button[data-part-id]')
    .filter({ hasText: new RegExp(`^${t.replace(/[()]/g, '\\$&')}$`) });
const groupLabel = (p: Page, label: RegExp) => host(p).getByRole('button', { name: label });
const TYPE = { اسم: 'اسم noun', فعل: 'فعل verb', حرف: 'حرف particle' } as const;

async function label(p: Page, word: string, type: keyof typeof TYPE, role: string) {
  await tile(p, word).click();
  const d = p.getByRole('dialog');
  // isVisible() does not wait: let the popover open first, then see which step it is on.
  await expect(d).toBeVisible();
  if (await d.getByRole('button', { name: TYPE[type], exact: true }).isVisible()) {
    await d.getByRole('button', { name: TYPE[type], exact: true }).click();
  }
  await d.getByRole('button', { name: role, exact: true }).click();
  await expect(p.getByRole('dialog'))
    .toHaveCount(0, { timeout: 2000 })
    .catch(() => {});
  await p.keyboard.press('Escape');
}

async function group(p: Page, words: string[], construction: string, role: string | null) {
  await p.keyboard.press('g');
  for (const w of words) await tile(p, w).click();
  await p.keyboard.press('Enter');
  const d = p.getByRole('dialog', { name: /^Choose the construction of the group/ });
  await d.getByRole('button', { name: construction, exact: true }).click();
  const r = p.getByRole('dialog', { name: /^Choose the role of the group/ });
  if (role) await r.getByRole('button', { name: role, exact: true }).click();
  else await p.keyboard.press('Escape');
  await p.keyboard.press('v');
}

test('split, label, group, relate and imply, then read the tarkīb', async ({ page: p }) => {
  const errors: string[] = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('/preview/blank');
  await expect(p.getByText('Not started')).toBeVisible();

  // Split ذَهَبْتُ (the last letter is preselected; Enter cuts it off).
  await tile(p, 'ذَهَبْتُ').click();
  await p.keyboard.press('s');
  await p.keyboard.press('Enter');
  await p.keyboard.press('Escape');
  await p.keyboard.press('v');
  await expect(tile(p, 'ذَهَبْ')).toBeVisible();

  await label(p, 'ذَهَبْ', 'فعل', 'فعل');
  await label(p, 'تُ', 'اسم', 'فاعل');
  await label(p, 'مِنَ', 'حرف', 'حرف جر');
  await label(p, 'البَيْتِ', 'اسم', 'مجرور');
  await label(p, 'إِلَى', 'حرف', 'حرف جر');
  await label(p, 'المَسْجِدِ', 'اسم', 'مجرور');
  await expect(p.getByText('6 of 6 parts labelled')).toBeVisible();

  // Two جار ومجرور groups, each the متعلق of the clause; then the clause itself.
  await group(p, ['مِنَ', 'البَيْتِ'], 'جار ومجرور', 'متعلِّق');
  await group(p, ['المَسْجِدِ', 'إِلَى'], 'جار ومجرور', 'متعلِّق');
  await expect(groupLabel(p, /^Group جار ومجرور, متعلِّق/)).toHaveCount(2);
  await groupLabel(p, /^Group التركيب؟/).click();
  await p.getByRole('dialog').getByRole('button', { name: 'جملة فعلية', exact: true }).click();
  await p.getByRole('dialog').getByRole('button', { name: 'جملة ابتدائية', exact: true }).click();
  await expect(groupLabel(p, /^Group جملة فعلية خبرية, جملة ابتدائية/)).toBeVisible();
  await expect(p.getByText('Complete', { exact: true })).toBeVisible();

  await p.getByRole('tab', { name: /Tarkib/ }).click();
  const tarkib = p.getByRole('list', { name: 'Tarkib, bottom-up' }).locator('li');
  await expect(tarkib.last()).toHaveText(
    'The فعل along with its فاعل and متعلِّق and متعلِّق join up to become a جملة فعلية خبرية.',
  );
  await p.getByRole('tab', { name: /I'rab/ }).click();

  // Implicit (H): an elided word after إِلَى, then Erase removes it and Undo brings it back.
  await p.keyboard.press('h');
  await tile(p, 'المَسْجِدِ').click();
  const imp = p.getByRole('dialog', { name: /^Add an implicit word/ });
  await imp.getByRole('textbox', { name: /Its text/ }).fill('كائن');
  await imp.getByRole('button', { name: 'Add' }).click();
  await expect(tile(p, '(كائن)')).toBeVisible();
  await p.keyboard.press('e');
  await tile(p, '(كائن)').click();
  await expect(tile(p, '(كائن)')).toHaveCount(0);
  await p.keyboard.press('Control+z');
  await expect(tile(p, '(كائن)')).toBeVisible();

  // Relate (R): تُ → ذَهَبْ as مرجع الضمير; the arc is drawn at once.
  await p.keyboard.press('r');
  await tile(p, 'تُ').click();
  await tile(p, 'ذَهَبْ').click();
  await p
    .getByRole('dialog', { name: /^Relation from/ })
    .getByRole('button', { name: 'مرجع الضمير' })
    .click();
  await expect(host(p).locator('[data-relation]')).toHaveCount(1);

  // Erase a group's label: it is ungrouped; Undo restores it.
  await p.keyboard.press('e');
  await groupLabel(p, /^Group جار ومجرور, متعلِّق/)
    .first()
    .click();
  await expect(groupLabel(p, /^Group جار ومجرور/)).toHaveCount(1);
  await p.keyboard.press('Control+z');
  await expect(groupLabel(p, /^Group جار ومجرور/)).toHaveCount(2);

  await p.keyboard.press('v');
  await p.screenshot({ path: 'test-results/building.png', fullPage: true });
  expect(errors).toEqual([]);
});

test('the inspector: class, attributes, position override and an advisory override', async ({
  page: p,
}) => {
  await p.goto('/preview/examples/ex01');
  await tile(p, 'الطَّالِبُ').click();
  await p.getByRole('button', { name: 'Inspector' }).click();
  const ins = p.getByRole('region', { name: 'Inspector for الطَّالِبُ' });
  await ins.getByRole('combobox', { name: 'Class' }).selectOption({ label: '  علم' });
  await expect(tile(p, 'الطَّالِبُ')).toHaveAttribute('aria-label', 'الطَّالِبُ, علم, فاعل');
  await ins.getByRole('combobox', { name: /^Position/ }).selectOption({ label: 'نصب' });
  // Fit is advice: a role the registry doesn't list here is kept, and noted.
  await ins.getByRole('button', { name: 'فاعل' }).first().click();
  const role = p.getByRole('dialog', { name: /role of الطَّالِبُ/ });
  await role.getByRole('searchbox').fill('mudaf_ilayh');
  await role.getByRole('button', { name: 'مضاف إليه', exact: true }).click();
  await expect(ins.getByText(/does not list مضاف إليه/)).toBeVisible();
  await ins.getByRole('button', { name: 'I mean this' }).first().click();
  await expect(ins.getByText(/Overridden/).first()).toBeVisible();
  await p.screenshot({ path: 'test-results/inspector.png', fullPage: true });
});

test('top-down: a construction first, its slots, then the words that fill them', async ({
  page: p,
}) => {
  await p.goto('/preview/blank');
  await expect(tile(p, 'مِنَ')).toBeVisible();
  await p.keyboard.press('g');
  await tile(p, 'مِنَ').click();
  await tile(p, 'البَيْتِ').click();
  await p.keyboard.press('Enter');
  await p
    .getByRole('dialog', { name: /^Choose the construction of the group/ })
    .getByRole('button', { name: 'جار ومجرور', exact: true })
    .click();
  await p.keyboard.press('Escape');
  await p.keyboard.press('v');
  await p.getByRole('button', { name: 'Inspector' }).click();
  const ins = p.getByRole('region', { name: /^Inspector for/ });
  await ins.getByRole('button', { name: /Add the missing required slots/ }).click();
  const hole = (r: string) => host(p).getByRole('button', { name: `Empty slot: ${r}` });
  await expect(hole('حرف جر')).toBeVisible();
  await hole('حرف جر').click();
  await tile(p, 'مِنَ').click();
  await hole('مجرور').click();
  await tile(p, 'البَيْتِ').click();
  await expect(host(p).locator('[data-hole]')).toHaveCount(0);
  await expect(host(p).getByRole('button', { name: 'Role for مِنَ: حرف جر' })).toBeVisible();
  await expect(host(p).getByRole('button', { name: 'Role for البَيْتِ: مجرور' })).toBeVisible();
  await p.screenshot({ path: 'test-results/top-down.png', fullPage: true });
});

test('a preset builds a standard analysis with its implied words', async ({ page: p }) => {
  await p.goto('/preview/blank');
  await expect(tile(p, 'المَسْجِدِ')).toBeVisible();
  await p.keyboard.press('g');
  await tile(p, 'المَسْجِدِ').click();
  await p.getByRole('button', { name: 'Preset…' }).click();
  const d = p.getByRole('dialog', { name: 'Apply a preset to the picked parts' });
  // Presets needing two parts are disabled for one pick.
  await expect(d.getByRole('button', { name: 'خبر شبه جملة متعلق بمحذوف (اسم)' })).toBeDisabled();
  await d.getByRole('button', { name: 'التحذير' }).click();
  await expect(tile(p, '(احذر)')).toBeVisible();
  await expect(host(p).getByRole('button', { name: 'Role for المَسْجِدِ: مفعول به' })).toBeVisible();
  await expect(host(p).getByRole('button', { name: /^Group جملة فعلية/ })).toBeVisible();
});
