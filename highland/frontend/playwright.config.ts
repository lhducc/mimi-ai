import { defineConfig, devices } from '@playwright/test';

// Một app trên một cổng (5173): khách `/`, admin `/admin/`, shipper `/shipper/`.
// Backend thật ở 8080 (java -jar backend/target/bamboobean-sandbox-0.1.0-SNAPSHOT.jar). Các spec reset chung một backend nên workers: 1.
export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  outputDir: 'test-results/pw',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
    locale: 'vi-VN',
  },
  projects: [
    { name: 'chromium', testIgnore: /shipper\//, use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'shipper-mobile', testMatch: /shipper\/.*\.spec\.ts/, use: { ...devices['iPhone 13'], browserName: 'chromium' } },
  ],
  webServer: [
    // E2E_BACKEND (vd http://localhost:8088 qua Docker): dùng backend có sẵn, không tự chạy jar.
    ...(process.env.E2E_BACKEND ? [] : [{
      command: 'java -jar ../backend/target/bamboobean-sandbox-0.1.0-SNAPSHOT.jar',
      url: 'http://localhost:8080/actuator/health',
      reuseExistingServer: true,
      timeout: 180_000,
      env: {
        SANDBOX_ENFORCE_OPENING_HOURS: 'false',
        SANDBOX_PROGRESS_STEP_SECONDS: '3',
        SANDBOX_ADMIN_KEY: process.env.SANDBOX_ADMIN_KEY ?? 'local-dev-admin-key',
      },
    }]),
    {
      command: 'npm run dev -- --strictPort',
      url: 'http://localhost:5173',
      reuseExistingServer: true,
      timeout: 60_000,
    },
  ],
});