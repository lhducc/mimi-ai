import { defineConfig, devices } from '@playwright/test';

// Expects backend (embedded profile) and Vite dev server already running locally. See README.
export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  // Live provider smoke tests only run when asked: E2E_LIVE=1 npx playwright test --project=live
  testIgnore: process.env.E2E_LIVE ? [] : ['**/*.live.spec.ts'],
  timeout: 60_000,
  expect: { timeout: 15_000 }, // cold backend, same as CGV
  fullyParallel: false,
  use: { baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5183', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } }, testIgnore: /responsive/ },
    { name: 'responsive', use: { ...devices['Desktop Chrome'] }, testMatch: /responsive/ },
    { name: 'live', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } }, testMatch: /\.live\.spec\.ts$/ },
  ],
});
