import { createHash, randomBytes } from 'node:crypto';
import { type Database, sessions, users } from '@tarkeeb/db';
import { and, eq, lt } from 'drizzle-orm';
import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';

export interface User {
  id: string;
  username: string;
}

/** Routes behind `requireUser` read the signed-in learner with `c.get('user')`. */
export type AuthEnv = { Variables: { user: User } };

export const SESSION_COOKIE = 'tarkeeb_session';
const DAY_MS = 24 * 60 * 60 * 1000;
/** A session lasts 30 days from its last renewal… */
const LIFETIME_MS = 30 * DAY_MS;
/** …and is renewed when it is used with fewer than 15 days left, so active learners stay in. */
const RENEW_WITHIN_MS = 15 * DAY_MS;

/** Only a hash of the token is stored: a copy of the table can't be used as cookies. */
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

const isHttps = (c: Context) =>
  new URL(c.req.url).protocol === 'https:' || c.req.header('x-forwarded-proto') === 'https';

/**
 * HttpOnly (no script can read it) and SameSite=Lax: other sites' pages can't send it with a
 * POST, PUT or DELETE, which is the API's defence against cross-site requests.
 */
function writeCookie(c: Context, token: string, expires: Date) {
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: isHttps(c),
    path: '/',
    expires,
  });
}

const clearCookie = (c: Context) => deleteCookie(c, SESSION_COOKIE, { path: '/' });

/** Signs the browser in as `userId`: a new session and its cookie. */
export async function startSession(db: Database, c: Context, userId: string) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + LIFETIME_MS);
  // Tidy up this learner's expired sessions while we're here.
  await db
    .delete(sessions)
    .where(and(eq(sessions.userId, userId), lt(sessions.expiresAt, new Date())));
  await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt });
  writeCookie(c, token, expiresAt);
}

/** Signs the browser out: its session row and its cookie go. */
export async function endSession(db: Database, c: Context) {
  const token = getCookie(c, SESSION_COOKIE);
  if (token) await db.delete(sessions).where(eq(sessions.id, hashToken(token)));
  clearCookie(c);
}

/** The learner this request's cookie belongs to, or null (renewing the session if due). */
export async function currentUser(db: Database, c: Context): Promise<User | null> {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) return null;
  const id = hashToken(token);
  const [row] = await db
    .select({ userId: users.id, username: users.username, expiresAt: sessions.expiresAt })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(eq(sessions.id, id));
  const now = Date.now();
  if (!row?.username || row.expiresAt.getTime() <= now) {
    if (row) await db.delete(sessions).where(eq(sessions.id, id));
    clearCookie(c);
    return null;
  }
  if (row.expiresAt.getTime() - now < RENEW_WITHIN_MS) {
    const expiresAt = new Date(now + LIFETIME_MS);
    await db.update(sessions).set({ expiresAt }).where(eq(sessions.id, id));
    writeCookie(c, token, expiresAt);
  }
  return { id: row.userId, username: row.username };
}

/** 401 unless signed in; otherwise the learner is `c.get('user')`. */
export function requireUser(db: Database) {
  return createMiddleware<AuthEnv>(async (c, next) => {
    const user = await currentUser(db, c);
    if (!user) return c.json({ error: 'Not signed in' }, 401);
    c.set('user', user);
    await next();
  });
}
