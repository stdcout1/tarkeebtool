import { expect, test } from '@playwright/test';

// The shortest check that the app works at all: the web app, the API, the database and its seeded
// books. New engineers run it after setup (README), and CI runs it with the rest of the suite.

// Starts signed out (not as the e2e learner).
test.use({ storageState: { cookies: [], origins: [] } });

test('open the Library, sign in and open a line', async ({ page: p, request }) => {
  // A learner of its own, so work saved by other specs can't change what it sees. `request` has
  // its own cookies: the page stays signed out.
  const username = `smoke_${Date.now().toString(36)}`;
  const password = 'a smoke test password';
  const res = await request.post('/api/auth/signup', { data: { username, password } });
  expect(res.status()).toBe(201);

  const errors: string[] = [];
  p.on('pageerror', (e) => errors.push(e.message));

  await p.goto('/');
  const signIn = p.getByRole('form', { name: 'Sign in' });
  await signIn.getByRole('textbox', { name: 'Username' }).fill(username);
  await signIn.getByLabel('Password').fill(password);
  await signIn.getByRole('button', { name: 'Sign in' }).click();

  await expect(p.getByRole('heading', { name: 'Welcome', exact: true })).toBeVisible();
  await p.getByRole('link', { name: /Practice sentences/ }).click();

  await expect(p).toHaveURL(/\/books\/practice-sentences\/1$/);
  await expect(
    p.getByTestId('diagram-host').locator('button[data-part-id]').filter({ hasText: 'المَسْجِدِ' }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
