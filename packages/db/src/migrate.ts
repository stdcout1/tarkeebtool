/**
 * Applies the pending migrations in packages/db/migrations, for deployments (the server runs it
 * before the API starts; docs/deployment.md). It uses drizzle-orm's migrator, which keeps the
 * same journal table as `drizzle-kit migrate` (`drizzle.__drizzle_migrations`), so the two can
 * be mixed and production doesn't ship drizzle-kit. Locally, keep using `npm run db:migrate`.
 */
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { databaseUrl } from './env.ts';

const migrationsFolder = fileURLToPath(new URL('../migrations', import.meta.url));
const client = postgres(databaseUrl(), { max: 1, onnotice: () => {} });
try {
  await migrate(drizzle(client), { migrationsFolder });
  console.log('migrations applied');
} finally {
  await client.end();
}
