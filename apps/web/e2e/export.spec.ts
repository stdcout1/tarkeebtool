import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('Export offers the diagram as SVG and the generated text', async ({ page: p }) => {
  await p.goto('/preview/examples/ex01');
  await p.getByRole('button', { name: 'Export' }).click();
  const menu = p.getByRole('menu', { name: 'Export' });
  await expect(menu.getByRole('menuitem')).toHaveCount(4);
  if (process.env.SHOTS) {
    await p.waitForTimeout(400);
    await p.screenshot({ path: `${process.env.SHOTS}/export-menu.png` });
  }

  const svgDownload = p.waitForEvent('download');
  await menu.getByRole('menuitem', { name: /Diagram/ }).click();
  const svgFile = await svgDownload;
  expect(svgFile.suggestedFilename()).toMatch(/\.svg$/);
  const svg = await readFile((await svgFile.path()) as string, 'utf8');
  expect(svg).toContain('<svg');
  expect(svg).toContain('@font-face');
  expect(svg).not.toContain('var(--');
  if (process.env.SHOTS) {
    await p.setContent(svg.replace(/^<svg/, '<svg id="x"'));
    await p.locator('#x').screenshot({ path: `${process.env.SHOTS}/export.png` });
    await p.goto('/preview/examples/ex01');
  }

  await p.getByRole('button', { name: 'Export' }).click();
  const textDownload = p.waitForEvent('download');
  await p.getByRole('menuitem', { name: /Generated text/ }).click();
  const text = await readFile((await (await textDownload).path()) as string, 'utf8');
  expect(text).toContain('الإعراب');
});
