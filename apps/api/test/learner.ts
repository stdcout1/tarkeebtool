import { randomUUID } from 'node:crypto';
import type { createApp } from '../src/app.ts';

type App = ReturnType<typeof createApp>;

export const PASSWORD = 'a long enough password';

export const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

/** The `name=value` part of a response's session cookie. */
export const sessionCookie = (res: Response) => res.headers.get('set-cookie')?.split(';')[0] ?? '';

/**
 * A new account, signed in: `request` is `app.request` with its session cookie. Each call makes
 * a fresh username, so tests never share a learner's work.
 */
export async function signUp(app: App, username = `learner_${randomUUID().slice(0, 8)}`) {
  const res = await app.request('/api/auth/signup', json('POST', { username, password: PASSWORD }));
  if (res.status !== 201) throw new Error(`sign-up failed: ${res.status} ${await res.text()}`);
  const { user } = (await res.json()) as { user: { id: string; username: string } };
  const cookie = sessionCookie(res);
  const request = (path: string, init: RequestInit = {}) =>
    app.request(path, { ...init, headers: { ...(init.headers as object), cookie } });
  return { user, cookie, request };
}
