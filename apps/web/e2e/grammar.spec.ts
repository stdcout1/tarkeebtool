import { readFile } from 'node:fs/promises';
import { type Download, expect, type Page, test } from '@playwright/test';

// The Grammar map (docs/decisions.md, "Interactive grammar graph"): public, families fold and
// open in place, a construction opens its own view, Back returns, and "Download SVG" gives the
// original drawing of the whole view.

const shot = async (p: Page, name: string) => {
  if (!process.env.SHOTS) return;
  await p.waitForTimeout(700);
  await p.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
};
const node = (p: Page, id: string) =>
  p.locator(`.react-flow__node[data-id="${id}"] button`).first();
const svgOf = async (d: Download) => readFile((await d.path()) as string, 'utf8');

test.describe('signed out', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('the grammar map is public; every other page still asks to sign in', async ({ page: p }) => {
    await p.goto('/grammar');
    await expect(p.getByRole('heading', { level: 1, name: 'Grammar map' })).toBeVisible();
    await expect(node(p, 'cx/jumla_ismiyya')).toBeVisible();
    // Families start folded, each one click away from its roles.
    await expect(node(p, 'fam/umda')).toHaveAttribute('aria-expanded', 'false');
    await shot(p, 'grammar-map');

    await p.goto('/');
    await expect(p.getByRole('form', { name: 'Sign in' })).toBeVisible();
  });
});

test('a family opens in place; a construction opens its own view; Back returns', async ({
  page: p,
}) => {
  await p.goto('/grammar');
  await p.evaluate(() => sessionStorage.clear());
  await p.reload();
  await expect(node(p, 'fam/umda')).toBeVisible();
  await expect(node(p, 'role/mubtada')).toHaveCount(0);

  await node(p, 'fam/umda').click();
  await expect(node(p, 'role/mubtada')).toBeVisible();
  await expect(p.getByRole('button', { name: /Click to hide its roles/ }).first()).toBeVisible();
  await shot(p, 'grammar-family-open');

  await node(p, 'cx/jumla_ismiyya').click();
  await expect(p).toHaveURL(/\/grammar\/cx\/jumla_ismiyya$/);
  await expect(p.getByRole('heading', { level: 2, name: /nominal sentence/ })).toBeVisible();
  await expect(node(p, 'role/mubtada')).toBeVisible();
  await expect(node(p, 'role/khabar')).toBeVisible();
  await expect(p.getByRole('region', { name: /Also allowed here/ })).toBeVisible();
  await shot(p, 'grammar-construction');

  await p.goBack();
  await expect(p).toHaveURL(/\/grammar$/);
  // The map comes back as it was left: the family still open.
  await expect(node(p, 'role/mubtada')).toBeVisible();
});

test('the key shows from the start; the canvas goes full screen and back', async ({ page: p }) => {
  await p.goto('/grammar');
  await expect(p.getByText('a role family, folded (click to open)')).toBeVisible();
  await expect(p.getByRole('button', { name: 'Hide the key' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await expect(node(p, 'fam/umda')).toBeVisible();
  await p.getByRole('button', { name: 'Full screen' }).click();
  await expect.poll(() => p.evaluate(() => document.fullscreenElement !== null)).toBe(true);
  await expect(node(p, 'fam/umda')).toBeVisible();
  await p.getByRole('button', { name: 'Leave full screen' }).click();
  await expect.poll(() => p.evaluate(() => document.fullscreenElement === null)).toBe(true);
  await expect(p.getByRole('button', { name: 'Full screen' })).toBeVisible();
});

test('Download SVG is the whole view, every family drawn, with Amiri inside', async ({
  page: p,
}) => {
  await p.goto('/grammar');
  await p.evaluate(() => sessionStorage.clear());
  await p.reload();
  await expect(node(p, 'fam/umda')).toBeVisible();
  const map = p.waitForEvent('download');
  await p.getByRole('button', { name: 'Download SVG' }).click();
  const mapFile = await map;
  expect(mapFile.suggestedFilename()).toBe('grammar.svg');
  const mapSvg = await svgOf(mapFile);
  expect(mapSvg.startsWith('<svg')).toBe(true);
  expect(mapSvg).toContain('@font-face');
  expect(mapSvg).not.toContain('var(--');
  // Folded on screen, drawn in the file.
  expect(mapSvg).toContain('<title>role/mubtada');
  expect(mapSvg).toMatch(/href="http[^"]*\/grammar\/cx\/jumla_ismiyya"/);

  await p.goto('/grammar/cx/jumla_ismiyya');
  const one = p.waitForEvent('download');
  await p.getByRole('button', { name: 'Download SVG' }).click();
  const oneFile = await one;
  expect(oneFile.suggestedFilename()).toBe('jumla_ismiyya.svg');
  expect(await svgOf(oneFile)).toContain('Also allowed here');
});

test('a learner’s own terms join the graph', async ({ page: p }) => {
  const term = {
    id: 'user/role/e2e_grammar',
    kind: 'role',
    ar: 'دور تجريبي',
    en: 'e2e grammar role',
    family: 'fam/umda',
    case: 'rafa',
    parents: ['cx/jumla_ismiyya'],
  };
  expect((await p.request.put('/api/terms', { data: term })).ok()).toBe(true);
  try {
    await p.goto('/grammar/cx/jumla_ismiyya');
    await expect(node(p, 'user/role/e2e_grammar')).toBeVisible();
    await expect(node(p, 'user/role/e2e_grammar')).toContainText('e2e grammar role');
  } finally {
    await p.request.delete('/api/terms/role/e2e_grammar');
  }
});

test('an address with no construction says so', async ({ page: p }) => {
  await p.goto('/grammar/cx/no_such_thing');
  await expect(
    p.getByRole('heading', { name: 'There is no construction at this address' }),
  ).toBeVisible();
  await p.getByRole('link', { name: 'Open the map' }).click();
  await expect(p).toHaveURL(/\/grammar$/);
});
