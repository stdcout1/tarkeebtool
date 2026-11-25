import { expect, test } from '@playwright/test';

test('a custom role from My terms appears in the role menu, marked custom', async ({ page: p }) => {
  await p.goto('/terms?kind=role&ar=دور مخصوص');
  const form = p.getByRole('form', { name: 'Term' });
  await expect(form.getByRole('textbox', { name: 'Arabic name' })).toHaveValue('دور مخصوص');
  await form.getByRole('textbox', { name: 'English' }).fill('custom test');
  await form.getByRole('combobox', { name: 'Case (position)' }).selectOption('jarr');
  await form.getByRole('button', { name: 'Add term' }).click();
  const list = p.getByRole('region', { name: 'Custom terms' });
  await expect(list.getByText('user/role/custom_test')).toBeVisible();
  if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/terms.png` });

  await p.goto('/preview/examples/ex01');
  const host = p.getByTestId('diagram-host');
  await host.getByRole('button', { name: /^Role for الطَّالِبُ/ }).click();
  const dialog = p.getByRole('dialog');
  await dialog.getByRole('searchbox').fill('مخصوص');
  await dialog.locator('[data-role-chip]').filter({ hasText: 'دور مخصوص' }).click();
  await expect(host.getByRole('button', { name: 'Role for الطَّالِبُ: دور مخصوص' })).toBeVisible();

  // Clean up for the next run.
  await p.goto('/terms');
  await p.getByRole('button', { name: 'Delete دور مخصوص' }).click();
  await expect(p.getByText('user/role/custom_test')).toHaveCount(0);
});
