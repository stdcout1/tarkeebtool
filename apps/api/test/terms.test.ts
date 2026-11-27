import { createDb, userTerms } from '@tarkeeb/db';
import { like } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { signUp } from './learner.ts';

// Custom terms (spec §12 user overlays), on the test database.
describe('/api/terms', () => {
  const { db, client } = createDb();
  const app = createApp(db);
  let me: Awaited<ReturnType<typeof signUp>>;
  beforeAll(async () => {
    me = await signUp(app);
  });
  afterAll(() => client.end());
  beforeEach(() => db.delete(userTerms).where(like(userTerms.id, 'user/%/apitest%')));
  const put = (body: unknown) =>
    me.request('/api/terms', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

  it('creates, lists, updates and deletes a custom role', async () => {
    const role = {
      id: 'user/role/apitest_muqsam',
      kind: 'role',
      ar: 'مقسم به',
      family: 'fam/umda',
      case: 'jarr',
      parents: ['cx/jar_majrur'],
    };
    expect((await put(role)).status).toBe(200);
    expect((await put({ ...role, ar: 'المقسم به' })).status).toBe(200);
    const list = (await (await me.request('/api/terms')).json()) as { id: string; ar: string }[];
    expect(list.find((t) => t.id === role.id)?.ar).toBe('المقسم به');
    expect((await me.request('/api/terms/role/apitest_muqsam', { method: 'DELETE' })).status).toBe(
      204,
    );
    expect((await me.request('/api/terms/role/apitest_muqsam', { method: 'DELETE' })).status).toBe(
      404,
    );
  });

  it('refuses ids outside user/, mismatched kinds and roles without a family', async () => {
    expect((await put({ id: 'role/fail', kind: 'role', ar: 'x' })).status).toBe(400);
    expect((await put({ id: 'user/cx/apitest_a', kind: 'role', ar: 'x' })).status).toBe(400);
    expect((await put({ id: 'user/role/apitest_b', kind: 'role', ar: 'x' })).status).toBe(400);
    expect(
      (await put({ id: 'user/class/apitest_c', kind: 'class', ar: 'x', parent: 'class/nope' }))
        .status,
    ).toBe(400);
  });
});
