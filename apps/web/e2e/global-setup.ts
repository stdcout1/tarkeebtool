import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/** Migrate, seed and empty the test database before the run (never the dev database). */
export default function globalSetup() {
  const cwd = fileURLToPath(new URL('../../..', import.meta.url));
  const env = { ...process.env, DATABASE_URL: process.env.TEST_DATABASE_URL };
  for (const script of ['db:migrate', 'db:seed']) execSync(`npm run ${script}`, { cwd, env });
  execSync('npm run reset-test -w @tarkeeb/db', { cwd, env });
}
