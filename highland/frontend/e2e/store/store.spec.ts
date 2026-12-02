import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { ACCOUNTS, loginAs } from '../helpers';
import { BACKEND, resetAndOffline } from '../shipper/helpers';

async function tokenOf(page: Page) {
  return page.evaluate(() => localStorage.getItem('hl_token'));
}

/** Tạo đơn TỰ LẤY đã thanh toán cho đúng cửa hàng của tài khoản quán (khách đã đăng nhập để xem được đơn). */
async function paidPickupOrder(request: APIRequestContext, storeId: string, note?: string) {
  const login = await (
    await request.post(`${BACKEND}/api/v1/auth/login`, { data: { phone: ACCOUNTS.customer.phone, password: ACCOUNTS.customer.password } })
  ).json();
  const h = { Authorization: `Bearer ${login.token}` };
  const sid = `store-e2e-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const cart = await (
    await request.post(`${BACKEND}/api/v1/beverage/carts`, { headers: h, data: { store_id: storeId, fulfillment_type: 'PICKUP', session_id: sid } })
  ).json();
  const withItem = await (
    await request.post(`${BACKEND}/api/v1/beverage/carts/${cart.id}/items`, {
      headers: h,
      data: { product_id: 'tra-sen-hat-sen', size: 'L', options: ['sugar-50', 'ice-less'], quantity: 2, note },
    })
  ).json();
  const orderRes = await request.post(`${BACKEND}/api/v1/beverage/orders`, {
    headers: { ...h, 'Idempotency-Key': `o-${sid}` },
    data: { cart_id: cart.id, customer: { name: 'Khách E2E', phone: '0912345678' }, expected_total: withItem.pricing.total },
  });
  expect(orderRes.status(), await orderRes.text()).toBe(201);
  const order = await orderRes.json();
  const payment = await (
    await request.post(`${BACKEND}/api/v1/payments`, { headers: { ...h, 'Idempotency-Key': `p-${sid}` }, data: { reference_type: 'BEVERAGE_ORDER', reference_id: order.id } })
  ).json();
  const token = payment.checkout_token ?? new URL(payment.checkout_url).searchParams.get('token');
  const sim = await request.post(`${BACKEND}/api/v1/sandbox/payments/${payment.id}/simulate`, {
    headers: h,
    data: { result: 'SUCCESS', checkout_token: token },
  });
  expect(sim.ok(), await sim.text()).toBeTruthy();
  return order as { id: string; code: string };
}

async function storeSession(page: Page, request: APIRequestContext) {
  await resetAndOffline(request);
  await loginAs(page, ACCOUNTS.store.phone, ACCOUNTS.store.password, '/quan/');
  const me = await (await request.get(`${BACKEND}/api/v1/store/me`, { headers: { Authorization: `Bearer ${await tokenOf(page)}` } })).json();
  await expect(page.getByTestId('store-name')).toHaveText(me.store.name);
  await expect(page.getByTestId('duty-toggle')).toHaveAttribute('aria-pressed', 'true');
  return me.store.id as string;
}

test.describe('màn hình quán /quan/', () => {
  test('nhận đơn, pha xong và khách thấy trạng thái mới', async ({ page, request, browser }) => {
    const storeId = await storeSession(page, request);
    const order = await paidPickupOrder(request, storeId, 'ít đá');

    const card = page.getByTestId('order-card').filter({ hasText: order.code });
    await expect(page.getByTestId('col-new').locator(card)).toBeVisible({ timeout: 15_000 });
    await expect(card).toContainText('Khách E2E');
    await expect(card).toContainText('Tự lấy');
    await expect(card).toContainText('ít đá');
    await expect(card.getByTestId('order-timer')).toBeVisible();

    await card.getByRole('button', { name: 'Nhận đơn' }).click();
    await expect(page.getByTestId('col-preparing').locator(card)).toBeVisible({ timeout: 15_000 });
    await card.getByRole('button', { name: 'Pha xong' }).click();
    await expect(page.getByTestId('col-ready').locator(card)).toBeVisible({ timeout: 15_000 });

    // Khách mở trang đơn của mình trong phiên khác.
    const ctx = await browser.newContext({ baseURL: 'http://localhost:5175', locale: 'vi-VN' });
    const customer = await ctx.newPage();
    await loginAs(customer, ACCOUNTS.customer.phone, ACCOUNTS.customer.password, '/');
    await customer.goto(`/don-hang/${order.id}`);
    await expect(customer.getByTestId('order-status')).toContainText('Sẵn sàng');
    await ctx.close();
  });

  test('từ chối đơn với lý do và đơn bị hủy', async ({ page, request }) => {
    const storeId = await storeSession(page, request);
    const order = await paidPickupOrder(request, storeId);
    const card = page.getByTestId('order-card').filter({ hasText: order.code });
    await expect(card).toBeVisible({ timeout: 15_000 });

    await card.getByRole('button', { name: 'Từ chối' }).click();
    const modal = page.getByTestId('reject-modal');
    await expect(modal).toBeVisible();
    await modal.getByRole('radio', { name: 'Quá tải' }).click();
    await page.getByTestId('reject-confirm').click();
    await expect(card).toHaveCount(0, { timeout: 15_000 });

    const res = await request.get(`${BACKEND}/api/v1/beverage/orders/${order.id}`);
    expect((await res.json()).status).toBe('CANCELLED');
  });

  test('mất mạng: hiện nhãn đỏ và giữ nguyên đơn đang hiện', async ({ page, request }) => {
    const storeId = await storeSession(page, request);
    const order = await paidPickupOrder(request, storeId);
    const card = page.getByTestId('order-card').filter({ hasText: order.code });
    await expect(card).toBeVisible({ timeout: 15_000 });

    await page.route('**/api/v1/store/**', (r) => r.abort('failed'));
    await expect(page.getByTestId('net-badge')).toContainText('Mất kết nối', { timeout: 15_000 });
    await expect(card).toBeVisible();
    await page.unroute('**/api/v1/store/**');
    await expect(page.getByTestId('net-badge')).toContainText('Trực tuyến', { timeout: 15_000 });
  });

  test('chuyển Nghỉ / Đang trực và tắt tiếng', async ({ page, request }) => {
    await storeSession(page, request);
    const duty = page.getByTestId('duty-toggle');
    await duty.click();
    await expect(duty).toHaveAttribute('aria-pressed', 'false');
    await expect(duty).toHaveText('Nghỉ');
    await duty.click();
    await expect(duty).toHaveText('Đang trực');
    const mute = page.getByTestId('mute-toggle');
    await mute.click();
    await expect(mute).toHaveAttribute('aria-pressed', 'true');
  });

  test('báo hết món từ menu rồi bán lại', async ({ page, request }) => {
    await storeSession(page, request);
    await page.getByTestId('menu-soldout').click();
    const modal = page.getByTestId('soldout-modal');
    await modal.getByPlaceholder('Tìm món…').fill('Trà Sen Hạt Sen');
    const row = modal.locator('li').first();
    await row.getByRole('button', { name: 'Báo hết' }).click();
    await expect(row.getByRole('button', { name: 'Bán lại' })).toBeVisible();
    await row.getByRole('button', { name: 'Bán lại' }).click();
    await expect(row.getByRole('button', { name: 'Báo hết' })).toBeVisible();
  });

  test('đăng xuất xóa token dùng chung', async ({ page, request }) => {
    await storeSession(page, request);
    await page.getByTestId('logout').click();
    await expect(page).toHaveURL(/\/dang-nhap/);
    expect(await tokenOf(page)).toBeNull();
  });

  test('chưa đăng nhập: /quan/ chuyển về /dang-nhap?next', async ({ page }) => {
    await page.goto('/quan/');
    await expect(page).toHaveURL(/\/dang-nhap\?next=%2Fquan%2F/);
  });
});

test.describe('ảnh chụp màn hình quán', () => {
  const sizes = [
    { name: 'tablet-1280x800', viewport: { width: 1280, height: 800 } },
    { name: 'desktop-1440x900', viewport: { width: 1440, height: 900 } },
    { name: 'iphone13-390x844', viewport: { width: 390, height: 844 } },
  ];
  test('chụp ở tablet, desktop, iPhone 13', async ({ page, request }) => {
    const storeId = await storeSession(page, request);
    const a = await paidPickupOrder(request, storeId, 'ít đá, nhiều trân châu');
    const b = await paidPickupOrder(request, storeId);
    await paidPickupOrder(request, storeId);
    const cardA = page.getByTestId('order-card').filter({ hasText: a.code });
    await expect(cardA).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('count-new')).toHaveText('3', { timeout: 15_000 });
    await cardA.getByRole('button', { name: 'Nhận đơn' }).click();
    const cardB = page.getByTestId('order-card').filter({ hasText: b.code });
    await expect(page.getByTestId('col-preparing').locator(cardA)).toBeVisible({ timeout: 15_000 });
    await cardB.getByRole('button', { name: 'Nhận đơn' }).click();
    await expect(page.getByTestId('col-preparing').locator(cardB)).toBeVisible({ timeout: 15_000 });
    await cardB.getByRole('button', { name: 'Pha xong' }).click();
    await expect(page.getByTestId('col-ready').locator(cardB)).toBeVisible({ timeout: 15_000 });
    for (const s of sizes) {
      await page.setViewportSize(s.viewport);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `test-results/store-${s.name}.png`, fullPage: s.name.startsWith('iphone') });
    }
    await page.setViewportSize(sizes[0].viewport);
    const first = page.getByTestId('col-new').getByRole('button', { name: 'Từ chối' }).first();
    await first.click();
    await page.getByTestId('reject-modal').screenshot({ path: 'test-results/store-reject-modal.png' });
  });
});
