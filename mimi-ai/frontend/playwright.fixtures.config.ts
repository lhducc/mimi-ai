import { defineConfig } from '@playwright/test'
import base from './playwright.config'

// Regression tests for the previous local flows explicitly opt into fixtures.
export default defineConfig({
  ...base,
  outputDir: './test-results/fixtures',
  use: { ...base.use, baseURL: 'http://127.0.0.1:5180' },
  webServer: {
    command: 'node ../node_modules/vite/bin/vite.js --host=127.0.0.1 --port=5180 --strictPort',
    url: 'http://127.0.0.1:5180',
    reuseExistingServer: false,
    env: { VITE_MIMI_PARTNER_MODE: 'fixture' },
  },
})
