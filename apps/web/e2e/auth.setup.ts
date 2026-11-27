import { expect, test as setup } from '@playwright/test';
import { LEARNER, LEARNER_STATE } from './learner.ts';

setup('sign up the e2e learner', async ({ request }) => {
  const res = await request.post('/api/auth/signup', { data: LEARNER });
  expect(res.status()).toBe(201);
  await request.storageState({ path: LEARNER_STATE });
});
