import { defineConfig, devices } from '@playwright/test';

// Browsers come from devenv (PLAYWRIGHT_BROWSERS_PATH = pkgs.playwright-driver.browsers);
// keep @playwright/test pinned to the same version as nixpkgs' playwright-driver.

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173',
    viewport: { width: 1440, height: 1320 },
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 1320 },
      },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
});
