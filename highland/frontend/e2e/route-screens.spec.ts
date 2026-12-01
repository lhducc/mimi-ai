import { expect, test, type Page } from '@playwright/test';
import { ACCOUNTS, loginAs } from './helpers';

// Chụp giỏ (tự đến lấy / giao hàng), theo dõi đơn, bản đồ admin ở desktop và iPhone 13 vào test-results/route-shots.
// Chạy: $env:SHOTS=1; $env:E2E_BACKEND='http://localhost:8088'; npx playwright test e2e/route-screens.spec.ts --project=chromium
// MOCK_ROUTE=1: nếu API chưa trả `route`, chèn một đường gấp khúc giả vào phản hồi để xem giao diện.
const BACKEND = process.env.E2E_BACKEND ?? 'http://localhost:8080';
const ADMIN_KEY = process.env.SANDBOX_ADMIN_KEY ?? 'local-dev-admin-key';

type LL = [number, number];
const lshape = (a: LL, b: LL): LL[] => {
  const pts: LL[] = [];
  const corner: LL = [a[0], b[1]];
  for (let i = 0; i <= 12; i++) pts.push([a[0] + ((corner[0] - a[0]) * i) / 12, a[1] + ((corner[1] - a[1]) * i) / 12]);
  for (let i = 1; i <= 12; i++) pts.push([corner[0] + ((b[0] - corner[0]) * i) / 12, corner[1] + ((b[1] - corner[1]) * i) / 12]);
  return pts;
};

async function mockRoutes(page: Page, stores: Record<string, LL>) {
  await page.route(/\/api\/v1\/beverage\/carts\/[^/]+$/, async (route) => {
    const res = await route.fetch();
    const j = await res.json().catch(() => null);
    if (j?.delivery && !j.delivery.route && j.delivery_address && j.store && stores[j.store.id]) {
      j.delivery.route = lshape(stores[j.store.id], [j.delivery_address.latitude, j.delivery_address.longitude]);
      j.delivery.duration_minutes = 14;
      j.delivery.route_source = 'OSRM';
    }
    await route.fulfill({ response: res, json: j });
  });
  await page.route(/\/beverage\/orders\/[^/]+\/tracking/, async (route) => {
    const res = await route.fetch();
    const j = await res.json().catch(() => null);
    const d = j?.delivery;
    if (d && !j.route) {
      const r = lshape([d.pickup.latitude, d.pickup.longitude], [d.dropoff.latitude, d.dropoff.longitude]);
      j.route = r;
      j.eta_minutes = 9;
      const mid = r[Math.floor(r.length * 0.4)];
      if (d.status === 'PICKED_UP') j.shipper_location = { latitude: mid[0], longitude: mid[1], updated_at: new Date().toISOString() };
    }
    await route.fulfill({ response: res, json: j });
  });
}

for (const [tag, viewport] of [['desktop', { width: 1440, height: 900 }], ['iphone13', { width: 390, height: 844 }]] as const) {
  test(`chụp bản đồ ${tag}`, async ({ page, request, context }) => {
    test.skip(!process.env.SHOTS, 'Đặt SHOTS=1 để chụp');
    test.setTimeout(240_000);
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 10.7725, longitude: 106.698 });
    await request.post(`${BACKEND}/api/v1/admin/reset`, { headers: { 'X-Admin-Key': ADMIN_KEY } });
    const stores = Object.fromEntries(
      ((await (await request.get(`${BACKEND}/api/v1/beverage/stores`)).json()) as { id: string; latitude: number; longitude: number }[]).map((s) => [s.id, [s.latitude, s.longitude] as LL]),
    );
    if (process.env.MOCK_ROUTE) await mockRoutes(page, stores);
    const shot = async (name: string, fullPage = false) => {
      await page.waitForLoadState('networkidle').catch(() => {});
      await page.waitForTimeout(2500);
      await page.screenshot({ path: `test-results/route-shots/${tag}-${name}.png`, fullPage });
    };
    await page.setViewportSize(viewport);

    await page.goto('/thuc-don/tra');
    await page.getByTestId('product-tra-dao-thach').click();
    await page.getByRole('dialog').getByRole('button', { name: /Vừa \(M\)/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: /Thêm vào giỏ/ }).click();
    await page.getByRole('link', { name: /Giỏ hàng/ }).click();
    await expect(page.getByTestId('store-picker')).toBeVisible();
    await shot('cart-pickup', true);

    await page.getByRole('button', { name: 'Giao hàng' }).click();
    await page.getByRole('button', { name: /Chọn địa chỉ giao hàng|Đổi sang địa chỉ khác/ }).click();
    await page.getByRole('button', { name: 'Trường ĐH Bách Khoa (Q.10)' }).click();
    await page.getByRole('button', { name: 'Dùng địa chỉ này' }).click();
    await expect(page.getByTestId('delivery-route')).toBeVisible();
    await page.getByTestId('delivery-route').scrollIntoViewIfNeeded();
    await shot('cart-delivery', true);

    await page.getByLabel('Họ tên').fill('Minh MiMi');
    await page.getByLabel('Số điện thoại').fill('0901234567');
    await page.getByRole('button', { name: 'Đặt hàng & thanh toán' }).click();
    await page.getByRole('button', { name: 'Xác nhận thanh toán' }).click();
    await expect(page).toHaveURL(/\/don-hang\/.+/);
    const orderId = page.url().split('/don-hang/')[1];
    await expect(page.getByTestId('shipper-card')).toBeVisible({ timeout: 90_000 });
    const r = await request.post(`${BACKEND}/api/v1/admin/orders/${orderId}/simulate-shipper`, { headers: { 'X-Admin-Key': ADMIN_KEY }, data: { action: 'pickup' } });
    expect(r.ok()).toBeTruthy();
    await expect(page.getByTestId('delivery-status')).toContainText(/Đang giao|đang giao/, { timeout: 15_000 });
    await page.getByTestId('tracking').scrollIntoViewIfNeeded();
    await shot('tracking', true);
    const tr = await (await request.get(`${BACKEND}/api/v1/beverage/orders/${orderId}/tracking`)).json();
    console.log(tag, 'tracking.route =', tr.route ? `${tr.route.length} điểm` : 'KHÔNG CÓ', 'eta =', tr.eta_minutes);

    await page.evaluate(() => localStorage.clear());
    await loginAs(page, ACCOUNTS.admin.phone, ACCOUNTS.admin.password, '/admin/');
    await page.goto('/admin/live');
    await expect(page.getByTestId('live-map')).toBeVisible();
    await shot('admin-live', true);
  });
}