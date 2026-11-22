import { defineConfig } from 'vitest/config';

// The API tests run against the devenv *test* database (TEST_DATABASE_URL), never your dev data.
// They share one database (and the same practice sentence), so files run serially.
const url = process.env.TEST_DATABASE_URL;
if (!url) {
  throw new Error(
    'TEST_DATABASE_URL is not set. It comes from devenv.nix; run the tests inside the devenv shell.',
  );
}

export default defineConfig({
  test: { fileParallelism: false, env: { DATABASE_URL: url } },
});
