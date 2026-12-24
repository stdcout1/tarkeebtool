import { sql } from 'drizzle-orm';
import { createDb } from './client.ts';
import { databaseUrl } from './env.ts';
import { users } from './schema.ts';

/**
 * Remove every account and its work (analyses, notes, vocab, custom terms, sessions, practice), and
 * every class, so tests start clean. Shared content (books, sentences, worked answers, the course,
 * ideas, words) stays. It can't TRUNCATE users: shared content points at them (who published or
 * verified it), so that would have to empty the content too. Deleting an account removes its work
 * and clears those columns. Refuses to run on anything but
 * a `_test` database, so it can never wipe your work.
 */
const url = new URL(databaseUrl());
if (!url.pathname.endsWith('_test')) {
  throw new Error(`Refusing to reset ${url.pathname.slice(1)}: only *_test databases are reset.`);
}
const { db, client } = createDb();
await db.execute(sql`TRUNCATE audit_log, class_members, class_releases, classes`);
await db.delete(users);
await client.end();
console.log(`reset ${url.pathname.slice(1)}`);
