import { expect, test } from '@playwright/test';

test('a group collapses into one tile and expands again', async ({ page: p }) => {
  await p.goto('/preview/examples/ex01');
  const host = p.getByTestId('diagram-host');
  await host.getByRole('button', { name: 'Collapse group مركب إضافي' }).click();

  const folded = host.getByRole('button', { name: /^Collapsed group كِتَابَ النَّحْوِ/ });
  await expect(folded).toBeVisible();
  await expect(host.locator('button[data-part-id]')).toHaveCount(2);
  await expect(host.getByRole('button', { name: /^Group مركب إضافي/ })).toHaveCount(0);
  if (process.env.SHOTS) {
    await p.waitForTimeout(400);
    await host.screenshot({ path: `${process.env.SHOTS}/collapsed.png` });
  }

  // The tile acts as its group: Select opens the group's popover.
  await folded.click();
  await expect(p.getByRole('dialog')).toBeVisible();
  await p.keyboard.press('Escape');

  // "-" toggles the selected group; the corner button expands too.
  await p.keyboard.press('-');
  await expect(host.locator('button[data-part-id]')).toHaveCount(4);
  await host.getByRole('button', { name: /^Group مركب إضافي/ }).click();
  await p.keyboard.press('Escape');
  await p.keyboard.press('-');
  await host.getByRole('button', { name: 'Expand group مركب إضافي' }).click();
  await expect(host.locator('button[data-part-id]')).toHaveCount(4);
});
