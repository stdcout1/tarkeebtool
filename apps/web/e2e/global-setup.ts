import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/**
 * Migrate, empty and seed the test database before the run (never the dev database). The reset
 * removes every account and its work; the seed keeps the books and their starting analyses.
 */
export default function globalSetup() {
  const cwd = fileURLToPath(new URL('../../..', import.meta.url));
  const env = { ...process.env, DATABASE_URL: process.env.TEST_DATABASE_URL };
  execSync('npm run db:migrate', { cwd, env });
  execSync('npm run reset-test -w @tarkeeb/db', { cwd, env });
  execSync('npm run db:seed', { cwd, env });
}
