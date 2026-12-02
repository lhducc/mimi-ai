import { expect, test, type Page } from '@playwright/test';
import { pickHeaderStore } from './helpers';
const BACKEND = process.env.E2E_BACKEND ?? 'http://localhost:8080';
const adminHeaders = { 'X-Admin-Key': process.env.SANDBOX_ADMIN_KEY ?? 'local-dev-admin-key' };

const HCMC_Q1 = { latitude: 10.7725, longitude: 106.698 };

test.beforeEach(async ({ request }) => {
  const res = await request.post(`${BACKEND}/api/v1/admin/reset`, { headers: adminHeaders });
  expect(res.ok()).toBeTruthy();
});

async function addTea(page: Page) {
  await page.goto('/thuc-don/tra-trai-cay');
  await page.getByTestId('product-tra-dao-thach').click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('label').filter({ hasText: /Vừa \(M\)/ }).click();
  await dialog.getByRole('button', { name: /Thêm vào giỏ/ }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('link', { name: /Giỏ hàng/ }).click();
}

test.describe('có vị trí', () => {
  test.use({ geolocation: HCMC_Q1, permissions: ['geolocation'] });

  test('tự đến lấy: danh sách cửa hàng gần nhất, km/phút/mở cửa, chọn đổi cửa hàng của giỏ', async ({ page }) => {
    await addTea(page);
    const picker = page.getByTestId('store-picker');
    await expect(picker).toBeVisible();
    await expect(page.getByTestId('pickup-map')).toBeVisible();
    await expect(picker).toContainText('Khoảng cách tính từ vị trí của bạn');
    const rows = picker.locator('.store-pick-row');
    await expect(rows.first()).toContainText('km');
    await expect(rows.first()).toContainText(/Đang mở cửa|Đóng cửa/);
    // Sắp xếp tăng dần theo km
    const kms = (await rows.locator('b').allTextContents()).map((t) => parseFloat(t));
    expect(kms.length).toBeGreaterThan(3);
    expect([...kms].sort((a, b) => a - b)).toEqual(kms);
    // Bộ chọn trên đầu trang cũng hiện km của quán đang chọn
    await expect(page.getByTestId('store-chip')).toContainText('km');
    // Chọn một cửa hàng khác -> giỏ đổi cửa hàng
    await page.getByTestId('pick-store-hl-ly-thuong-kiet').click();
    await expect(page.getByTestId('pick-store-hl-ly-thuong-kiet')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('store-chip')).toContainText('Lý Thường Kiệt');
  });

  test('bấm "Dùng vị trí của tôi": tự chọn quán gần nhất đang mở; mở trang thì không tự đổi quán', async ({ page }) => {
    await page.goto('/');
    await pickHeaderStore(page, 'hl-landmark-81');
    // Tải lại trang: app tự xin vị trí nhưng KHÔNG được đổi quán khách đã chọn.
    await page.reload();
    await expect(page.getByTestId('store-chip')).toContainText('Landmark 81');

    await page.getByTestId('store-chip').click();
    const pop = page.getByTestId('store-pop');
    await pop.getByTestId('use-my-location').click();
    const msg = pop.getByTestId('nearest-message');
    await expect(msg).toContainText(/Đã chọn quán gần nhất: .+ · \d+\.\d km/);
    const name = ((await msg.innerText()).match(/gần nhất: (.+) · /) ?? [])[1];
    expect(name).toBeTruthy();
    expect(name).not.toBe('Landmark 81');
    await expect(page.getByTestId('store-chip')).toContainText(name!);
    await expect(pop.locator('[aria-pressed="true"]').filter({ hasText: name! })).toHaveCount(1);
    // Ô địa điểm mẫu vẫn hiện khi đã có vị trí GPS.
    await expect(pop.getByTestId('preset-location')).toBeVisible();
  });

  test('giao hàng: bản đồ đường đi, km, phút, phí; theo dõi vẽ route', async ({ page, request }) => {
    await addTea(page);
    await page.getByRole('button', { name: 'Giao hàng' }).click();
    await page.getByRole('button', { name: /Chọn địa chỉ giao hàng|Đổi sang địa chỉ khác/ }).click();
    await page.getByRole('button', { name: 'Trường ĐH Bách Khoa (Q.10)' }).click();
    await page.getByRole('button', { name: 'Dùng địa chỉ này' }).click();
    await expect(page.getByTestId('delivery-route')).toBeVisible();
    await expect(page.getByTestId('delivery-map')).toBeVisible();
    await expect(page.getByTestId('route-km')).toContainText('km');
    await expect(page.getByTestId('route-fee')).toContainText('đ');
    await expect(page.getByTestId('delivery-map').locator('path.leaflet-interactive').first()).toBeAttached();
    await expect(page.getByTestId('delivery-map').locator('.map-pin-store')).toBeVisible();
    await expect(page.getByTestId('delivery-map').locator('.map-pin-dropoff')).toBeVisible();

    // API thật có trả route hay không (ghi nhận, không bắt buộc)
    const cartId = await page.evaluate(() => localStorage.getItem('hl_cart_id'));
    const cart = await (await request.get(`${BACKEND}/api/v1/beverage/carts/${cartId}`)).json();
    console.log('cart.delivery =', JSON.stringify({ ...cart.delivery, route: cart.delivery?.route ? `${cart.delivery.route.length} điểm` : undefined }));
  });
});

test.describe('từ chối vị trí', () => {
  test('chọn địa điểm mẫu: tự chọn quán gần nhất đang mở (bỏ quán tạm đóng)', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('store-chip').click();
    const pop = page.getByTestId('store-pop');
    await pop.getByTestId('preset-location').selectOption({ label: 'Phú Mỹ Hưng (Q.7)' });
    const msg = pop.getByTestId('nearest-message');
    await expect(msg).toContainText('Đã chọn quán gần nhất:');
    // hl-phu-my-hung đang tạm đóng trong seed nên không được chọn dù gần nhất.
    await expect(msg).not.toContainText('Phú Mỹ Hưng ·');
    const name = ((await msg.innerText()).match(/gần nhất: (.+) · /) ?? [])[1]!;
    await expect(page.getByTestId('store-chip')).toContainText(name);
  });

  test('báo tiếng Việt rõ ràng và vẫn chọn được địa điểm mẫu, giao diện không bị chặn', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'geolocation', {
        value: { getCurrentPosition: (_ok: unknown, err: (e: { code: number }) => void) => setTimeout(() => err({ code: 1 }), 50) },
      });
    });
    await addTea(page);
    const picker = page.getByTestId('store-picker');
    await expect(picker).toBeVisible();
    await expect(page.getByTestId('location-message')).toContainText('từ chối');
    await expect(picker.locator('.store-pick-row').first()).toBeVisible();
    await page.getByTestId('preset-location').selectOption({ label: 'Chợ Bến Thành (Q.1)' });
    await expect(picker).toContainText('Khoảng cách tính từ Chợ Bến Thành');
    await expect(picker.locator('.store-pick-row').first()).toContainText('km');
    // Vị trí được lưu lại kèm thời gian
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('hl_user_pos') ?? 'null'));
    expect(saved.source).toBe('preset');
    expect(typeof saved.ts).toBe('number');
  });
});
