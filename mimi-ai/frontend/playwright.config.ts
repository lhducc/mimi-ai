import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testIgnore: ['pwa.spec.ts', 'partners-live.spec.ts'],
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:5173',
    viewport: { width: 1440, height: 1000 },
    channel: 'chrome',
    headless: true,
    trace: 'retain-on-failure',
  },
  webServer: process.env.MIMI_CALENDAR_E2E_URL
    ? undefined
    : {
        command: 'node ../node_modules/vite/bin/vite.js --host 127.0.0.1',
        url: 'http://127.0.0.1:5173',
        reuseExistingServer: !process.env.CI,
      },
})
