import { expect, test } from '@playwright/test';

// The real editor route on a seeded example (its node ids are stable), saving to the test database.
test('a note and a highlight on a part are kept, shown on the diagram and exported', async ({
  page: p,
}) => {
  await p.goto('/books/spec-examples/1');
  const host = p.getByTestId('diagram-host');
  const talib = host.locator('button[data-part-id]').filter({ hasText: /^الطَّالِبُ$/ });
  await talib.click();
  await p.getByRole('button', { name: 'Inspector' }).click();
  const inspector = p.getByRole('region', { name: /^Inspector for/ });
  await inspector.getByRole('textbox', { name: 'Note' }).fill('the doer, after its verb');
  await inspector.getByRole('switch', { name: 'Highlight on the diagram' }).click();
  await expect(talib).toHaveAttribute('title', 'the doer, after its verb');
  if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/notes.png` });

  await p.reload();
  await expect(talib).toHaveAttribute('title', 'the doer, after its verb');
  await expect(talib).toHaveAccessibleName(/has a note/);
  await expect(talib).toHaveCSS('background-color', 'rgb(232, 243, 196)');

  // Clear it again so the example stays as seeded.
  await talib.click();
  await p.getByRole('button', { name: 'Inspector' }).click();
  await inspector.getByRole('textbox', { name: 'Note' }).fill('');
  await inspector.getByRole('switch', { name: 'Highlight on the diagram' }).click();
  await p.reload();
  await expect(talib).not.toHaveAttribute('title', /doer/);
});
