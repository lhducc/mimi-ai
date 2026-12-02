import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { ACCOUNTS, loginAs } from './helpers';

// Mục 11 của api-v2-contract: gợi ý ưu đãi, bán chạy/đặt lại, lọc cửa hàng, hẹn giờ, dùng điểm, thông báo.
const BACKEND = process.env.E2E_BACKEND ?? 'http://localhost:8080';
const ADMIN_KEY = process.env.SANDBOX_ADMIN_KEY ?? 'local-dev-admin-key';

test.beforeEach(async ({ request }) => {
  const res = await request.post(`${BACKEND}/api/v1/admin/reset`, { headers: { 'X-Admin-Key': ADMIN_KEY } });
  expect(res.ok()).toBeTruthy();
});

async function addProduct(page: Page, productId: string, size = /Nhỏ \(S\)/) {
  await page.getByTestId(`product-${productId}`).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: size }).click();
  await dialog.getByRole('button', { name: /Thêm vào giỏ/ }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

/** Thêm một món vào giỏ rồi mở trang giỏ. */
async function cartWith(page: Page, qty = 1) {
  await page.goto('/thuc-don/tra');
  await addProduct(page, 'tra-sen-hat-sen'); // 45.000đ
  await page.getByRole('link', { name: /Giỏ hàng/ }).click();
  for (let i = 1; i < qty; i++) {
    await page.getByRole('button', { name: 'Tăng' }).click();
    await expect(page.locator('.small-qty span')).toHaveText(String(i + 1));
  }
}

async function payAndFinish(page: Page) {
  await page.getByLabel('Họ tên').fill('Minh MiMi');
  await page.getByLabel('Số điện thoại').fill('0901234567');
  await page.getByRole('button', { name: 'Đặt hàng & thanh toán' }).click();
  await expect(page).toHaveURL(/\/thanh-toan\/.+\?token=/);
  await page.getByRole('button', { name: 'Xác nhận thanh toán' }).click();
  await expect(page.getByTestId('payment-status')).toHaveText('Thành công');
  await expect(page).toHaveURL(/\/don-hang\/.+/);
}

/** Endpoint mới có thể chưa có khi backend đang được mở rộng song song: chờ tối đa 60s rồi báo rõ. */
async function waitForEndpoint(request: APIRequestContext, path: string, token?: string) {
  const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
  await expect
    .poll(async () => (await request.get(`${BACKEND}${path}`, { headers })).status(), {
      message: `endpoint ${path} chưa có (404)`,
      timeout: 60_000,
    })
    .not.toBe(404);
}

async function customerToken(request: APIRequestContext) {
  const res = await request.post(`${BACKEND}/api/v1/auth/login`, { data: ACCOUNTS.customer });
  return ((await res.json()) as { token: string }).token;
}

const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysFromNow = (n: number) => new Date(Date.now() + n * 86_400_000);

test('ghi chú đơn tối đa 255 ký tự có bộ đếm', async ({ page }) => {
  await cartWith(page);
  await page.getByTestId('order-note').fill('a'.repeat(300));
  await expect(page.getByTestId('note-count')).toHaveText('255/255');
});

test('gợi ý ưu đãi trong giỏ: dòng "Thêm … để giảm …" rồi áp dụng mã tốt nhất bằng một chạm', async ({ page }) => {
  await cartWith(page);
  // 1 ly 45.000đ: chưa đủ ngưỡng của các mã lớn nên có upsell
  const upsell = page.getByTestId('promo-upsell');
  await expect(upsell).toBeVisible({ timeout: 15_000 });
  await expect(upsell.locator('li').first()).toContainText(/Thêm .*đ để giảm .*đ/);

  // Tăng số lượng cho tới khi có mã dùng được ngay
  for (let i = 2; i <= 4; i++) {
    await page.getByRole('button', { name: 'Tăng' }).click();
    await expect(page.locator('.small-qty span')).toHaveText(String(i));
  }
  const best = page.getByTestId('promo-best');
  await expect(best).toBeVisible();
  const code = (await best.locator('.promo-code').innerText()).trim();
  await page.getByTestId('promo-best-apply').click();
  await expect(page.locator('.promo-applied')).toContainText(code);
  await expect(page.locator('dd.discount').first()).toBeVisible();
});

test('trang thực đơn: Món bán chạy, và Đặt lại + Món bạn hay đặt cho khách đã đăng nhập', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('trending-strip')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('trending-strip').getByRole('heading', { name: 'Món bán chạy' })).toBeVisible();
  await expect(page.getByTestId('reorder-row')).toHaveCount(0); // khách vãng lai không có

  await loginAs(page, ACCOUNTS.customer.phone, ACCOUNTS.customer.password, '/');
  await expect(page.getByTestId('reorder-row')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('favorites-strip')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Món bạn hay đặt' })).toBeVisible();
  const card = page.getByTestId('reorder-card').first();
  await expect(card).toContainText(/\d{6}-[A-Z]{3}\d{4}|HL-/);
  await card.getByTestId('reorder-btn').click();
  await expect(page).toHaveURL(/\/gio-hang$/);
  await expect(page.locator('.cart-list li').first()).toBeVisible();
  await expect(page.locator('.cart-button .badge')).not.toHaveText('0');
});

test('cửa hàng: bộ chọn ngay trên đầu trang — tìm kiếm, thành phố/quận, đang mở cửa, giao hàng/tự đến lấy', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('store-chip').click();
  const pop = page.getByTestId('store-pop');
  await expect(pop).toBeVisible();

  const rows = pop.locator('[data-testid^="pick-store-"]');
  await expect(rows.first()).toBeVisible();
  const total = await rows.count();
  expect(total).toBeGreaterThan(3);
  await expect(rows.first()).toContainText(/Đang mở cửa|Đóng cửa/);

  // tìm không dấu
  await pop.getByLabel('Tìm kiếm').fill('nguyen hue');
  await expect(rows.first()).toContainText('Nguyễn Huệ');
  expect(await rows.count()).toBeLessThan(total);
  await pop.getByLabel('Tìm kiếm').fill('');
  await expect(rows).toHaveCount(total);

  // thành phố, quận
  const citySel = pop.getByLabel('Thành phố');
  await expect.poll(async () => citySel.locator('option').count()).toBeGreaterThan(1);
  await citySel.selectOption({ index: 1 });
  const districtSel = pop.getByLabel('Quận/huyện');
  await expect.poll(async () => districtSel.locator('option').count()).toBeGreaterThan(1);
  await districtSel.selectOption({ index: 1 });
  const district = await districtSel.inputValue();
  await expect(rows.first()).toBeVisible();
  await expect(rows.first()).toContainText(district);
  expect(await rows.count()).toBeLessThan(total);
  await citySel.selectOption('');

  // chip
  await pop.getByRole('button', { name: 'Đang mở cửa', exact: true }).click();
  await expect(pop.getByRole('button', { name: 'Đang mở cửa', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await pop.getByRole('button', { name: 'Giao hàng', exact: true }).click();
  await expect(pop.getByRole('button', { name: 'Giao hàng', exact: true })).toHaveAttribute('aria-pressed', 'true');
  // hl-cong-hoa không giao hàng (seed): chờ danh sách lọc xong rồi mới đọc dòng đầu.
  await expect(pop.getByTestId('pick-store-hl-cong-hoa')).toHaveCount(0);
  await expect(rows.first()).toBeVisible();
  await expect(pop.locator('[data-testid^="pick-store-"] .ok-text')).toHaveCount(await rows.count());

  // chọn một quán: bảng đóng lại và tên quán hiện trên thanh đầu trang
  const firstId = (await rows.first().getAttribute('data-testid'))!;
  const picked = pop.getByTestId(firstId);
  const name = (await picked.locator('strong').innerText()).trim();
  await picked.click();
  await expect(pop).toBeHidden();
  await expect(page.getByTestId('store-chip')).toContainText(name);
});

test('giỏ hàng: bộ chọn quán tự đến lấy dùng cùng bộ lọc', async ({ page }) => {
  await cartWith(page);
  const rows = page.locator('[data-testid^="pick-store-"]');
  await expect(rows.first()).toBeVisible();
  const pickTotal = await rows.count();
  await page.getByTestId('store-picker').getByLabel('Tìm kiếm').fill('nguyen hue');
  await expect(rows).toHaveCount(1);
  expect(pickTotal).toBeGreaterThan(1);
});

test('hẹn giờ: báo lỗi tiếng Việt cho 3 mã lỗi, đặt giờ hợp lệ rồi hiện giờ hẹn ở đơn và danh sách đơn', async ({ page }) => {
  await loginAs(page, ACCOUNTS.customer.phone, ACCOUNTS.customer.password, '/');
  await cartWith(page);
  await page.getByRole('button', { name: 'Hẹn giờ' }).click();
  const set = async (date: string, time: string) => {
    await page.getByLabel('Ngày nhận').fill(date);
    await page.getByLabel('Giờ nhận').fill(time);
    await page.getByTestId('schedule-apply').click();
  };
  const now = new Date();
  const soon = new Date(now.getTime() + 5 * 60_000);
  soon.setMinutes(Math.ceil(soon.getMinutes() / 5) * 5);
  await set(ymd(soon), `${pad(soon.getHours())}:${pad(soon.getMinutes())}`);
  await expect(page.getByTestId('schedule-error')).toContainText('ít nhất 15 phút');

  await set(ymd(daysFromNow(10)), '10:00');
  await expect(page.getByTestId('schedule-error')).toContainText('trong vòng 7 ngày');

  await set(ymd(daysFromNow(1)), '03:00');
  await expect(page.getByTestId('schedule-error')).toContainText('không mở cửa');

  await set(ymd(daysFromNow(1)), '10:00');
  await expect(page.getByTestId('schedule-set')).toContainText('Hẹn nhận lúc');

  await payAndFinish(page);
  await expect(page.getByTestId('order-scheduled')).toContainText('10:00');
  await page.goto('/don-hang');
  await expect(page.getByTestId('row-scheduled').first()).toContainText('10:00');
});

test('dùng điểm: bước 100, giới hạn 50%, dòng giảm trong tổng và trên đơn', async ({ page }) => {
  await loginAs(page, ACCOUNTS.customer.phone, ACCOUNTS.customer.password, '/');
  await cartWith(page, 2); // 90.000đ
  const box = page.getByTestId('points-redeem');
  await expect(box).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('points-available')).toContainText(/\d/);
  await expect(page.locator('dd.total')).toHaveText('90.000đ');

  // Nhiều hơn số điểm đang có -> thông báo lỗi tiếng Việt từ backend. Backend kiểm "không đủ điểm" trước giới
  // hạn 50%; khách seed chỉ có ~1.700 điểm (< 50% của 90.000đ) nên giới hạn 50% được test ở backend (MimiSection11Test).
  await page.getByTestId('points-input').fill('60000');
  await page.getByTestId('points-apply').click();
  await expect(page.getByTestId('points-error')).toContainText('không đủ điểm');

  await page.getByTestId('points-input').fill('1000');
  await page.getByTestId('points-apply').click();
  await expect(page.getByTestId('points-line')).toHaveText('−1.000đ');
  await expect(page.locator('dd.total')).toHaveText('89.000đ');

  await payAndFinish(page);
  await expect(page.locator('.order dl')).toContainText('Dùng điểm');
  await expect(page.locator('.order dd.total')).toHaveText('89.000đ');
});

test('chuông thông báo: số chưa đọc, danh sách, đánh dấu đã đọc từng cái và tất cả; khách vãng lai không có chuông', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.getByTestId('bell')).toHaveCount(0);

  await waitForEndpoint(request, '/api/v1/me/notifications', await customerToken(request));
  await loginAs(page, ACCOUNTS.customer.phone, ACCOUNTS.customer.password, '/');
  await cartWith(page);
  await payAndFinish(page); // thanh toán thành công sinh thông báo
  await expect(page.getByTestId('bell-count')).toBeVisible({ timeout: 25_000 });
  await page.getByTestId('bell').click();
  const items = page.getByTestId('bell-item');
  await expect(items.first()).toBeVisible();
  await expect(items.first().getByRole('link', { name: /Xem đơn/ })).toBeVisible();
  const before = Number(((await page.getByTestId('bell-count').innerText()).replace('+', '')) || 0);

  if (before > 1) {
    await page.getByTestId('bell-read-one').first().click();
    await expect(page.getByTestId('bell-count')).not.toHaveText(String(before === 10 ? '9+' : before));
  }
  await page.getByTestId('bell-read-all').click();
  await expect(page.getByTestId('bell-count')).toHaveCount(0);
  // Sau khi tải lại, trạng thái đã đọc được giữ ở backend
  await page.reload();
  await expect(page.getByTestId('bell')).toBeVisible();
  await expect(page.getByTestId('bell-count')).toHaveCount(0);
});
