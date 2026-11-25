import { sql } from 'drizzle-orm';
import { createDb } from './client.ts';
import { databaseUrl } from './env.ts';

/**
 * Empty the learner's data (analyses and vocab) so e2e starts clean. Books and sentences stay.
 * Refuses to run on anything but a `_test` database, so it can never wipe your work.
 */
const url = new URL(databaseUrl());
if (!url.pathname.endsWith('_test')) {
  throw new Error(`Refusing to reset ${url.pathname.slice(1)}: only *_test databases are reset.`);
}
const { db, client } = createDb();
await db.execute(
  sql`TRUNCATE analysis_ops, analyses, vocab_occurrences, vocab_isms, vocab_verbs, vocab_particles, user_terms, analysis_notes`,
);
await client.end();
console.log(`reset ${url.pathname.slice(1)}`);
