import { readFileSync } from 'node:fs';
import { sql } from 'drizzle-orm';
import { afterAll, beforeAll } from 'vitest';
import { createDb, type Database } from '../src/client.ts';

const migrations = new URL('../migrations/', import.meta.url);
const journal = JSON.parse(readFileSync(new URL('meta/_journal.json', migrations), 'utf8')) as {
  entries: { idx: number; tag: string }[];
};

/** Runs migrations `from`…`to` (their numbers, both included), as the migrator would. */
export async function migrateRange(db: Database, from: number, to = Number.POSITIVE_INFINITY) {
  for (const { idx, tag } of journal.entries) {
    if (idx < from || idx > to) continue;
    const file = readFileSync(new URL(`${tag}.sql`, migrations), 'utf8');
    for (const statement of file.split('--> statement-breakpoint')) {
      await db.execute(sql.raw(statement));
    }
  }
}

/**
 * An empty `public` schema on the test database's Postgres, for tests that need real tables. All of
 * it happens in one transaction that is rolled back at the end of the file: the test database's own
 * tables are only renamed out of the way meanwhile, so nothing is created, kept or lost.
 */
export function scratchDatabase(): () => Database {
  let scratch: Database;
  let finish = () => {};
  let ended: Promise<unknown>;

  beforeAll(async () => {
    const url = process.env.TEST_DATABASE_URL;
    if (!url || !new URL(url).pathname.endsWith('_test')) {
      throw new Error('TEST_DATABASE_URL must name a *_test database (it comes from devenv.nix).');
    }
    const { db, client } = createDb(url);
    const done = new Error('done');
    await new Promise<void>((ready, failed) => {
      ended = db
        .transaction(async (tx) => {
          // One file at a time: two transactions can't rename the schema at once.
          await tx.execute(sql`select pg_advisory_xact_lock(hashtext('tarkeeb scratch schema'))`);
          await tx.execute(sql`alter schema public rename to set_aside`);
          await tx.execute(sql`create schema public`);
          // A nested `transaction` on it is a savepoint, so nothing in a test can commit.
          scratch = tx as unknown as Database;
          const release = new Promise<void>((resolve) => {
            finish = resolve;
          });
          ready();
          await release;
          throw done;
        })
        .catch((error) => {
          if (error !== done) failed(error);
        })
        .finally(() => client.end());
    });
  });
  afterAll(async () => {
    finish();
    await ended;
  });
  return () => scratch;
}
