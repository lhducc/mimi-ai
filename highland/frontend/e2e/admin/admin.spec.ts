import { expect, test, type Page } from '@playwright/test';
import { loginAs } from '../helpers';

const API = (process.env.E2E_BACKEND ?? 'http://localhost:8080') + '/api/v1';

async function login(page: Page) {
  await loginAs(page, '0900000001', 'admin123', '/admin/');
  await expect(page.getByTestId('sidebar')).toBeVisible();
}

async function adminToken() {
  const r = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: '0900000001', password: 'admin123' }) });
  return (await r.json()).token as string;
}

test('đăng nhập chung: sai mật khẩu báo lỗi, ADMIN vào /admin/', async ({ page }) => {
  await page.goto('/admin/');
  await expect(page).toHaveURL(/\/dang-nhap\?next=/);
  await page.getByLabel('Số điện thoại').fill('0900000001');
  await page.getByLabel('Mật khẩu').fill('sai-mat-khau');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await login(page);
  await expect(page.getByRole('heading', { name: 'Bảng điều khiển' })).toBeVisible();
});

test('đăng xuất xóa phiên chung và về /dang-nhap', async ({ page }) => {
  await login(page);
  await page.getByTestId('logout').click();
  await expect(page).toHaveURL(/\/dang-nhap/);
  expect(await page.evaluate(() => localStorage.getItem('hl_token'))).toBeNull();
  await page.goto('/admin/');
  await expect(page).toHaveURL(/\/dang-nhap/);
});
test('dashboard tải KPI và biểu đồ', async ({ page }) => {
  await login(page);
  await expect(page.getByTestId('dashboard-ready')).toBeVisible();
  await expect(page.getByText('Doanh thu', { exact: true }).first()).toBeVisible();
  await expect(page.locator('svg[aria-label="Doanh thu theo ngày"], .state').first()).toBeVisible();
});

test('sản phẩm: tạo, sửa, xóa', async ({ page }) => {
  await login(page);
  await page.goto('/admin/products');
  await expect(page.getByTestId('products-table')).toBeVisible();
  const name = `Test E2E ${Date.now()}`;
  await page.getByTestId('new-product').click();
  await page.getByTestId('product-save').click(); // validate
  await expect(page.getByText('Nhập tên sản phẩm')).toBeVisible();
  await page.getByTestId('product-name').fill(name);
  await page.getByTestId('product-category').selectOption({ index: 1 });
  await page.getByTestId('product-price').fill('45000');
  await page.getByTestId('product-save').click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByTestId('product-search').fill(name);
  const row = page.locator('tbody tr', { hasText: name });
  await expect(row).toHaveCount(1);

  await row.getByRole('button', { name: 'Sửa' }).click();
  await page.getByTestId('product-name').fill(`${name} sửa`);
  await page.getByTestId('product-price').fill('52000');
  await page.getByTestId('product-save').click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.getByTestId('product-search').fill(`${name} sửa`);
  const row2 = page.locator('tbody tr', { hasText: `${name} sửa` });
  await expect(row2).toContainText('52.000');

  await row2.getByRole('button', { name: 'Xóa' }).click();
  await page.getByTestId('confirm-ok').click();
  await expect(page.locator('tbody tr', { hasText: `${name} sửa` })).toHaveCount(0);
});

test('khuyến mãi: tạo mã mới', async ({ page }) => {
  await login(page);
  await page.goto('/admin/promotions');
  await expect(page.getByTestId('promos-table')).toBeVisible();
  const code = `E2E${Date.now().toString().slice(-6)}`;
  await page.getByTestId('new-promo').click();
  await page.getByTestId('promo-code').fill(code);
  await page.getByTestId('promo-title').fill('Khuyến mãi e2e');
  await page.getByTestId('promo-type').selectOption('FIXED');
  await page.getByTestId('promo-amount').fill('15000');
  await page.getByTestId('promo-save').click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByTestId(`promo-row-${code}`)).toBeVisible();
  await page.getByTestId(`promo-row-${code}`).getByRole('button', { name: 'Xóa' }).click();
  await page.getByTestId('confirm-ok').click();
  await expect(page.getByTestId(`promo-row-${code}`)).toHaveCount(0);
});

async function createDeliveryOrderReady(): Promise<string> {
  const J = { 'Content-Type': 'application/json' };
  const post = async (path: string, body: unknown, extra: Record<string, string> = {}, method = 'POST') => {
    const r = await fetch(`${API}${path}`, { method, headers: { ...J, ...extra }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`${method} ${path} -> ${r.status} ${await r.text()}`);
    return r.json();
  };
  const sid = { 'X-Session-Id': `e2e-admin-${Date.now()}` };
  const cart = await post('/beverage/carts', { store_id: 'hl-ly-thuong-kiet', fulfillment_type: 'DELIVERY' }, sid);
  await post(`/beverage/carts/${cart.id}`, {
    fulfillment_type: 'DELIVERY',
    delivery_address: { address_line: '268 Lý Thường Kiệt, Quận 10', latitude: 10.7731, longitude: 106.6602, note: 'e2e' },
  }, sid, 'PATCH');
  await post(`/beverage/carts/${cart.id}/items`, { product_id: 'tra-sen-hat-sen', size: 'M', options: ['sugar-50', 'ice-less'], quantity: 1 }, sid);
  const cur = await (await fetch(`${API}/beverage/carts/${cart.id}`, { headers: sid })).json();
  const order = await post('/beverage/orders', { cart_id: cart.id, customer: { name: 'Khách E2E Admin', phone: '0912345679' }, expected_total: cur.pricing.total }, { ...sid, 'Idempotency-Key': `e2e-${Date.now()}` });
  const pay = await post('/payments', { reference_type: 'BEVERAGE_ORDER', reference_id: order.id }, { ...sid, 'Idempotency-Key': `e2e-pay-${Date.now()}` });
  await post(`/sandbox/payments/${pay.id}/simulate`, { result: 'SUCCESS', checkout_token: pay.checkout_token });
  const token = await adminToken();
  const H = { Authorization: `Bearer ${token}` };
  for (let i = 0; i < 8; i++) {
    const o = await (await fetch(`${API}/admin/orders/${order.id}`, { headers: H })).json();
    if (o.status === 'READY_FOR_PICKUP' || o.status === 'DELIVERING') return order.code as string;
    await fetch(`${API}/admin/orders/${order.id}/advance`, { method: 'POST', headers: H });
    await new Promise((r) => setTimeout(r, 400));
  }
  return order.code as string;
}

test('đơn giao hàng: gán shipper', async ({ page }) => {
  const code = await createDeliveryOrderReady();
  await login(page);
  await page.goto('/admin/orders');
  await page.getByTestId('order-search').fill(code);
  await page.getByTestId(`order-row-${code}`).click();
  await expect(page.getByTestId('order-detail')).toBeVisible();
  await page.getByTestId('assign-shipper').click();
  await page.getByTestId('shipper-options').locator('label').first().click();
  await page.getByTestId('assign-confirm').click();
  await expect(page.getByTestId('delivery-section')).toContainText(/Đã nhận đơn|Đã lấy hàng|Đã giao/);
  await expect(page.getByTestId('delivery-section')).not.toContainText('Chưa có shipper');
});


test('mọi trang chính hiển thị không lỗi', async ({ page }) => {
  await login(page);
  for (const [path, heading] of [
    ['/orders', 'Đơn hàng'], ['/live', 'Bản đồ giao hàng'], ['/categories', 'Danh mục'], ['/option-groups', 'Topping & tùy chọn'],
    ['/stores', 'Cửa hàng'], ['/shippers', 'Shipper'], ['/customers', 'Khách hàng'], ['/reviews', 'Đánh giá'], ['/settings', 'Cài đặt'], ['/demo', 'Công cụ demo'],
  ]) {
    await page.goto('/admin' + path);
    await expect(page.getByRole('heading', { name: heading, exact: true }).first()).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
  }
});
