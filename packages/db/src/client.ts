import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { databaseUrl } from './env.ts';
import * as schema from './schema.ts';

export type Database = ReturnType<typeof createDb>['db'];

export function createDb(url: string = databaseUrl()) {
  const client = postgres(url, { max: 10 });
  const db = drizzle(client, { schema });
  return { db, client };
}
