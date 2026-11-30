import { test } from '@playwright/test';
import { ACCOUNTS, loginAs } from './helpers';

// Chụp đăng nhập, dashboard admin, trang chủ shipper, trang chủ khách (desktop + mobile) vào test-results/shots-merged.
// Chạy: $env:SHOTS=1; npx playwright test e2e/screenshots.spec.ts --project=chromium
for (const [tag, viewport] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]] as const) {
  test(`chụp màn hình ${tag}`, async ({ page }) => {
    test.skip(!process.env.SHOTS, 'Đặt SHOTS=1 để chụp');
    test.setTimeout(120_000);
    const shot = async (name: string) => {
      await page.waitForLoadState('networkidle').catch(() => {});
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `test-results/shots-merged/${tag}-${name}.png` });
    };
    await page.setViewportSize(viewport);
    await page.goto('/dang-nhap');
    await shot('login');
    await loginAs(page, ACCOUNTS.customer.phone, ACCOUNTS.customer.password, '/');
    await shot('customer-home');
    await page.evaluate(() => localStorage.clear());
    await loginAs(page, ACCOUNTS.admin.phone, ACCOUNTS.admin.password, '/admin/');
    await shot('admin-dashboard');
    await page.evaluate(() => localStorage.clear());
    await loginAs(page, ACCOUNTS.shipper.phone, ACCOUNTS.shipper.password, '/shipper/');
    await shot('shipper-home');
  });
}