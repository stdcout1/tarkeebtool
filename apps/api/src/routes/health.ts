import type { Database } from '@tarkeeb/db';
import { sql } from 'drizzle-orm';
import { Hono } from 'hono';

export function healthRoutes(db: Database) {
  return new Hono().get('/', async (c) => {
    await db.execute(sql`select 1`);
    return c.json({ ok: true, db: 'up' });
  });
}
