import { defineConfig, devices } from '@playwright/test';
import { LEARNER_STATE } from './e2e/learner.ts';

// Browsers come from devenv (PLAYWRIGHT_BROWSERS_PATH = pkgs.playwright-driver.browsers);
// keep @playwright/test pinned to the same version as nixpkgs' playwright-driver.
//
// e2e never touches your dev servers or data: it starts its own API (:8788) and web (:5174)
// against the devenv test database (TEST_DATABASE_URL), migrated, seeded and emptied first.

const testDb = process.env.TEST_DATABASE_URL;
if (!testDb) {
  throw new Error('TEST_DATABASE_URL is not set. Run e2e inside the devenv shell.');
}
// Worktrees set their own (scripts/worktree-setup.sh), so parallel runs don't collide.
const API_PORT = process.env.E2E_API_PORT ?? '8788';
const WEB_PORT = process.env.E2E_WEB_PORT ?? '5174';
const root = '../..';

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  globalSetup: './e2e/global-setup.ts',
  // Specs that save share one test database: run them one at a time.
  workers: 1,
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    viewport: { width: 1440, height: 1320 },
  },
  projects: [
    // Signs up the e2e learner once the servers are up; every spec starts signed in as them.
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'chromium',
      testIgnore: /phone\//,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 1320 },
        storageState: LEARNER_STATE,
      },
      dependencies: ['setup'],
    },
    // Phones (docs/mobile-plan.md) run only e2e/phone/: the narrowest common Android width in
    // Chromium, and an iPhone in WebKit (Safari's engine). `npm run e2e:phone` runs just these.
    {
      name: 'phone',
      testMatch: /phone\/.*\.spec\.ts/,
      use: { ...devices['Galaxy S8'], storageState: LEARNER_STATE },
      dependencies: ['setup'],
    },
    {
      name: 'iphone',
      testMatch: /phone\/.*\.spec\.ts/,
      use: { ...devices['iPhone 14'], storageState: LEARNER_STATE },
      dependencies: ['setup'],
    },
  ],
  webServer: [
    {
      command: 'npm start -w @tarkeeb/api',
      cwd: root,
      env: { DATABASE_URL: testDb, API_PORT },
      url: `http://localhost:${API_PORT}/api/health`,
      reuseExistingServer: false,
    },
    {
      command: 'npm run dev -w @tarkeeb/web',
      cwd: root,
      env: { API_PORT, WEB_PORT },
      url: `http://localhost:${WEB_PORT}`,
      reuseExistingServer: false,
    },
  ],
});
