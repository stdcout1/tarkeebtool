import { zValidator } from '@hono/zod-validator';
import { type Database, users } from '@tarkeeb/db';
import { isNull, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import { dummyHash, hashPassword, verifyPassword } from '../auth/password.ts';
import { currentUser, endSession, startSession } from '../auth/session.ts';
import { plainError } from '../validation.ts';

const Username = z
  .string()
  .trim()
  .min(3, 'A username needs at least 3 characters')
  .max(32, 'A username has at most 32 characters')
  .regex(/^[\p{L}\p{N}_.-]+$/u, 'A username uses only letters, digits and _ . -');
const Password = z
  .string()
  .min(8, 'A password needs at least 8 characters')
  .max(1024, 'A password has at most 1024 characters');

const SignUp = z.object({ username: Username, password: Password });
/** Signing in checks nothing about the shape, so a rule change never locks anyone out. */
const SignIn = z.object({
  username: z.string().trim().min(1, 'Enter your username').max(256),
  password: z.string().min(1, 'Enter your password').max(1024),
});

const byUsername = (username: string) => sql`lower(${users.username}) = lower(${username})`;

/** Postgres unique_violation, through drizzle's error wrapper if there is one. */
const isUniqueViolation = (e: unknown) => {
  const err = e as { code?: string; cause?: { code?: string } };
  return err.code === '23505' || err.cause?.code === '23505';
};

export function authRoutes(db: Database) {
  return (
    new Hono()
      // Who is signed in: always 200, `user` is null when no one is.
      .get('/me', async (c) => c.json({ user: await currentUser(db, c) }))
      .post('/signup', zValidator('json', SignUp, plainError('account')), async (c) => {
        const { username, password } = c.req.valid('json');
        const passwordHash = await hashPassword(password);
        try {
          const user = await db.transaction(async (tx) => {
            // The first account takes over the work saved before accounts existed (0006).
            const [claimed] = await tx
              .update(users)
              .set({ username, passwordHash })
              .where(isNull(users.username))
              .returning({ id: users.id, username: users.username });
            if (claimed) return claimed;
            const [created] = await tx
              .insert(users)
              .values({ username, passwordHash })
              .returning({ id: users.id, username: users.username });
            return created;
          });
          if (!user) throw new Error('sign-up returned nothing');
          await startSession(db, c, user.id);
          return c.json({ user }, 201);
        } catch (e) {
          if (isUniqueViolation(e)) {
            return c.json(
              { error: 'That username is taken', message: 'That username is taken' },
              409,
            );
          }
          throw e;
        }
      })
      .post('/login', zValidator('json', SignIn, plainError('sign-in')), async (c) => {
        const { username, password } = c.req.valid('json');
        const [user] = await db.select().from(users).where(byUsername(username));
        // Check a password either way, so an unknown username is no faster than a wrong password.
        const ok = await verifyPassword(password, user?.passwordHash ?? (await dummyHash()));
        if (!user?.username || !ok) {
          const message = 'Wrong username or password';
          return c.json({ error: message, message }, 401);
        }
        await startSession(db, c, user.id);
        return c.json({ user: { id: user.id, username: user.username } });
      })
      .post('/logout', async (c) => {
        await endSession(db, c);
        return c.body(null, 204);
      })
  );
}
