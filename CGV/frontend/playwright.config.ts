import { defineConfig, devices } from '@playwright/test';

// Expects backend (embedded profile) and Vite dev server already running locally. See README.
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 }, // first login pays BCrypt + JIT warm-up on a cold backend
  fullyParallel: false,
  workers: 1, // tests share one local backend and seeded data; parallel logins race the rate limiter and seat holds
  use: { baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5181', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /responsive/ },
  ],
});
