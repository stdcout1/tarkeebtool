import { defineConfig, devices } from '@playwright/test';

// On NixOS, Playwright's downloaded browsers don't run; point at a Nix-provided Chromium with
// PLAYWRIGHT_CHROMIUM_PATH=/nix/store/…/chrome (see docs/decisions.md).
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH;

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
        launchOptions: { executablePath },
      },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
});
