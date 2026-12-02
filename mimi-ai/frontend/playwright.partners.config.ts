import { defineConfig } from '@playwright/test'

// Requires MiMi QA backend and isolated Highlands/FUTA H2 sandboxes; see docs.
export default defineConfig({
  testDir: './tests',
  outputDir: './test-results/partners',
  testMatch: 'partners-live.spec.ts',
  workers: 1,
  timeout: 60000,
  reporter: [['list']],
  use: {
    baseURL: process.env.MIMI_PARTNER_QA_URL ?? 'http://127.0.0.1:5176',
    channel: 'chrome',
    headless: true,
    timezoneId: 'Asia/Ho_Chi_Minh',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 1000 } } },
    {
      name: 'mobile',
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
})
