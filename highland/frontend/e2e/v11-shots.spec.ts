import { test, expect, type Page } from '@playwright/test';
import { ACCOUNTS, loginAs } from './helpers';
import { installMocksV11 } from './mockV11';

// Ảnh chụp giao diện mục 11 (desktop + iPhone 13) vào test-results/.
// Chạy: $env:SHOTS=1; npx playwright test e2e/v11-shots.spec.ts --project=chromium   (thêm MOCK_V11=1 nếu backend chưa có endpoint mới)
const BACKEND = process.env.E2E_BACKEND ?? 'http://localhost:8080';
const ADMIN_KEY = process.env.SANDBOX_ADMIN_KEY ?? 'local-dev-admin-key';
const pad = (n: number) => String(n).padStart(2, '0');

for (const [tag, viewport] of [['desktop', { width: 1440, height: 900 }], ['iphone13', { width: 390, height: 844 }]] as const) {
  test(`ảnh chụp mục 11 ${tag}`, async ({ page, request }) => {
    test.skip(!process.env.SHOTS, 'Đặt SHOTS=1 để chụp');
    test.setTimeout(180_000);
    await request.post(`${BACKEND}/api/v1/admin/reset`, { headers: { 'X-Admin-Key': ADMIN_KEY } });
    if (process.env.MOCK_V11) await installMocksV11(page);
    await page.setViewportSize(viewport);
    const shot = async (name: string, fullPage = true) => {
      await page.waitForLoadState('networkidle').catch(() => {});
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `test-results/v11-${tag}-${name}.png`, fullPage });
    };

    await loginAs(page, ACCOUNTS.customer.phone, ACCOUNTS.customer.password, '/');
    await expect(page.getByTestId('trending-strip')).toBeVisible({ timeout: 20_000 });
    await shot('menu');

    // thông báo
    await expect(page.getByTestId('bell-count')).toBeVisible({ timeout: 20_000 });
    await page.getByTestId('bell').click();
    await expect(page.getByTestId('bell-item').first()).toBeVisible();
    await shot('notifications', false);
    await page.getByTestId('bell').click();

    // cửa hàng + bộ lọc, ngay trên đầu trang
    await page.goto('/');
    await page.getByTestId('store-chip').click();
    const pop = page.getByTestId('store-pop');
    await expect(pop.locator('[data-testid^="pick-store-"]').first()).toBeVisible();
    const city = pop.getByLabel('Thành phố');
    await expect.poll(async () => city.locator('option').count()).toBeGreaterThan(1);
    await city.selectOption({ index: 1 });
    await pop.getByRole('button', { name: 'Đang mở cửa' }).click();
    await shot('stores');
    await pop.getByRole('button', { name: 'Đóng' }).click();

    // giỏ: gợi ý ưu đãi + hẹn giờ + dùng điểm
    await page.goto('/thuc-don/tra');
    await page.getByTestId('product-tra-sen-hat-sen').click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: /Nhỏ \(S\)/ }).click();
    await dialog.getByRole('button', { name: /Thêm vào giỏ/ }).click();
    await page.getByRole('link', { name: /Giỏ hàng/ }).click();
    await page.getByRole('button', { name: 'Tăng' }).click();
    await expect(page.locator('.small-qty span')).toHaveText('2');
    await expect(page.getByTestId('promo-suggest')).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: 'Hẹn giờ' }).click();
    const d = new Date(Date.now() + 86_400_000);
    await page.getByLabel('Ngày nhận').fill(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
    await page.getByLabel('Giờ nhận').fill('10:00');
    await page.getByTestId('schedule-apply').click();
    await expect(page.getByTestId('schedule-set')).toBeVisible();
    await page.getByTestId('points-input').fill('1000');
    await page.getByTestId('points-apply').click();
    await expect(page.getByTestId('points-line')).toBeVisible();
    await page.getByLabel('Mã ưu đãi').scrollIntoViewIfNeeded();
    await shot('cart');
    await shot('cart-viewport', false);

    // giao hàng: địa điểm gần đây
    await page.getByRole('button', { name: 'Giao hàng' }).click();
    await page.getByTestId('recent-locations').scrollIntoViewIfNeeded().catch(() => {});
    await shot('cart-delivery');
  });
}

export type _Unused = Page;
