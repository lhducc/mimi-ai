import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { pickHeaderStore } from './helpers';

const BACKEND = process.env.E2E_BACKEND ?? 'http://localhost:8080';
const ADMIN_KEY = process.env.SANDBOX_ADMIN_KEY ?? 'local-dev-admin-key';

async function resetSandbox(request: APIRequestContext) {
  const res = await request.post(`${BACKEND}/api/v1/admin/reset`, { headers: { 'X-Admin-Key': ADMIN_KEY } });
  expect(res.ok()).toBeTruthy();
}

async function addProduct(page: Page, productId: string, size?: RegExp, options: RegExp[] = []) {
  await page.getByTestId(`product-${productId}`).click();
  const dialog = page.getByRole('dialog');
  if (size) await dialog.locator('label').filter({ hasText: size }).click();
  for (const o of options) await dialog.locator('label').filter({ hasText: o }).click();
  await dialog.getByRole('button', { name: /Thêm vào giỏ/ }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

/** Ô nhập mã ưu đãi trong giỏ (khác nút "Áp dụng" của khung gợi ý ưu đãi). */
const promoForm = (page: Page) => page.locator('form').filter({ has: page.getByLabel('Mã ưu đãi') });

async function fillCustomer(page: Page) {
  await page.getByLabel('Họ tên').fill('Minh MiMi');
  await page.getByLabel('Số điện thoại').fill('0901234567');
}

test.beforeEach(async ({ request }) => {
  await resetSandbox(request);
});

test('đặt món tự đến lấy: menu → giỏ → thanh toán → đơn tự chuyển tới Hoàn tất', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Demo Sandbox').first()).toBeVisible();

  // Trang Thực đơn chỉ có khối danh mục; vào "Cà Phê" để thấy các dòng sản phẩm.
  await page.getByTestId('category-ca-phe').click();
  await expect(page).toHaveURL(/\/thuc-don\/ca-phe$/);
  await expect(page.getByRole('heading', { name: 'Cà Phê Truyền Thống' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Cà Phê Kem', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Dòng sản phẩm khác' })).toBeVisible();

  await addProduct(page, 'ca-phe-sua-da', /Lớn \(L\)/, [/Ít đá/, /Shot cà phê thêm/]);
  await expect(page.locator('.cart-button .badge')).toHaveText('1');

  await page.getByRole('link', { name: /Giỏ hàng/ }).click();
  await expect(page.getByText('Cà Phê Sữa Đá', { exact: true })).toBeVisible();
  await expect(page.getByText('Ít đá · 100% đường (bình thường) · Shot cà phê thêm')).toBeVisible();
  // L = 45.000đ + shot cà phê 15.000đ
  await expect(page.locator('dd.total')).toHaveText('60.000đ');

  await fillCustomer(page);
  await page.getByRole('button', { name: 'Đặt hàng & thanh toán' }).click();

  await expect(page).toHaveURL(/\/thanh-toan\/.+\?token=/);
  await expect(page.locator('.pay-amount')).toHaveText('60.000đ');
  await page.getByRole('button', { name: 'Xác nhận thanh toán' }).click();
  await expect(page.getByTestId('payment-status')).toHaveText('Thành công');

  await expect(page).toHaveURL(/\/don-hang\/.+/);
  await expect(page.getByText('Thanh toán: Đã thanh toán')).toBeVisible();
  // Backend tự chuyển trạng thái mỗi 3s (SANDBOX_PROGRESS_STEP_SECONDS=3), trang polling 4s.
  await expect(page.getByTestId('order-status')).toHaveText('Hoàn tất', { timeout: 40_000 });

  // Sau khi đặt, giỏ hàng mới trống.
  await expect(page.locator('.cart-button .badge')).toHaveText('0');
});

test('giao hàng: thiếu địa chỉ bị chặn, thanh toán thất bại rồi thử lại thành công', async ({ page }) => {
  await page.goto('/thuc-don/tra-trai-cay');
  await pickHeaderStore(page, 'hl-ly-thuong-kiet');
  await addProduct(page, 'tra-dao-thach', /Vừa \(M\)/);
  await page.getByRole('link', { name: /Giỏ hàng/ }).click();

  await page.getByRole('button', { name: 'Giao hàng' }).click();
  await expect(page.getByText('Chưa có địa chỉ giao hàng.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Đặt hàng & thanh toán' })).toBeDisabled();

  await page.getByRole('button', { name: 'Chọn địa chỉ giao hàng' }).click();
  await page.getByRole('button', { name: 'Làng Đại học (Thủ Đức)' }).click();
  await page.getByRole('button', { name: 'Dùng địa chỉ này' }).click();
  await expect(page.getByText(/vượt bán kính giao/)).toBeVisible();

  await page.getByRole('button', { name: 'Đổi sang địa chỉ khác' }).click();
  await page.getByRole('button', { name: 'Trường ĐH Bách Khoa (Q.10)' }).click();
  await page.getByRole('button', { name: 'Dùng địa chỉ này' }).click();
  await expect(page.getByText(/Khoảng cách: [0-9]\.\d km/)).toBeVisible();
  // 55.000đ + phí giao 15.000đ
  await expect(page.locator('dd.total')).toHaveText('70.000đ');

  await fillCustomer(page);
  await page.getByRole('button', { name: 'Đặt hàng & thanh toán' }).click();
  await page.getByRole('button', { name: 'Giả lập thanh toán thất bại' }).click();
  await expect(page.getByTestId('payment-status')).toHaveText('Thất bại');

  await expect(page).toHaveURL(/\/don-hang\/.+/);
  await expect(page.getByTestId('order-status')).toHaveText('Chờ thanh toán');
  await expect(page.getByText('Thanh toán: Thất bại')).toBeVisible();

  await page.getByRole('button', { name: 'Thử thanh toán lại' }).click();
  await page.getByRole('button', { name: 'Xác nhận thanh toán' }).click();
  await expect(page).toHaveURL(/\/don-hang\/.+/);
  await expect(page.getByText('Thanh toán: Đã thanh toán')).toBeVisible();
  await expect(page.getByText(/Giao tới: 268 Lý Thường Kiệt/)).toBeVisible();
});

test('mã ưu đãi: hiển thị trên Thực đơn, chưa đủ điều kiện bị từ chối, đủ điều kiện được giảm', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('promo-HLSANDBOX5')).toContainText('NHẬP MÃ: HLSANDBOX5');
  await expect(page.getByRole('link', { name: /Xem tất cả khuyến mãi/ })).toBeVisible();

  await page.goto('/thuc-don/tra-trai-cay');
  await addProduct(page, 'tra-sen-hat-sen', /Nhỏ \(S\)/); // 45.000đ
  await page.getByRole('link', { name: /Giỏ hàng/ }).click();
  await page.getByLabel('Mã ưu đãi').fill('hlsandbox5');
  await promoForm(page).getByRole('button', { name: 'Áp dụng' }).click();
  await expect(page.getByTestId('promo-error')).toContainText(/tạm tính từ|giá trị tối thiểu/);

  await page.getByLabel('Mã ưu đãi').fill('KHONGTONTAI');
  await promoForm(page).getByRole('button', { name: 'Áp dụng' }).click();
  await expect(page.getByTestId('promo-error')).toContainText('Mã ưu đãi không tồn tại');
  await page.getByLabel('Mã ưu đãi').fill('hlsandbox5');

  await page.getByRole('button', { name: 'Tăng' }).first().click();
  await page.getByRole('button', { name: 'Tăng' }).first().click(); // 3 ly = 135.000đ
  await expect(page.locator('dd').first()).toHaveText('135.000đ');
  await promoForm(page).getByRole('button', { name: 'Áp dụng' }).click();
  await expect(page.getByText('đã được áp dụng')).toBeVisible();
  await expect(page.locator('dd.discount')).toHaveText('−6.750đ');
  await expect(page.locator('dd.total')).toHaveText('128.250đ');
});

test('món hết hàng hiển thị Hết hàng và không thêm được', async ({ page }) => {
  await page.goto('/thuc-don/tra-sua');
  const card = page.getByTestId('product-tra-xanh-dau-do');
  await expect(card.getByText('Hết hàng')).toBeVisible();
  await expect(card).toBeDisabled();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('admin tắt món: món trong giỏ bị đánh dấu và chặn đặt hàng', async ({ page, request }) => {
  await page.goto('/thuc-don/banh');
  await addProduct(page, 'banh-chuoi');
  const res = await request.patch(`${BACKEND}/api/v1/admin/products/banh-chuoi`, {
    headers: { 'X-Admin-Key': ADMIN_KEY },
    data: { available: false },
  });
  expect(res.ok()).toBeTruthy();

  await page.getByRole('link', { name: /Giỏ hàng/ }).click();
  await expect(page.getByText('Món này hiện không đặt được.')).toBeVisible();
  await expect(page.getByText(/Bánh Chuối hiện đã hết/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Đặt hàng & thanh toán' })).toBeDisabled();
});

/**
 * Mô phỏng MiMi Agent: gọi API trực tiếp vào backend (không qua giao diện), rồi kiểm tra đơn hiển thị
 * đúng trên website. Chứng minh MiMi và web dùng chung một trạng thái nghiệp vụ.
 */
test('MiMi đặt qua API, đơn hiển thị đúng trên web và admin đẩy trạng thái', async ({ page, request }) => {
  const h = { 'X-Session-Id': 'mimi-demo-session-001' };
  const stores = await (
    await request.get(`${BACKEND}/api/v1/beverage/stores?lat=10.7721&lng=106.6578`, { headers: h })
  ).json();
  expect(stores[0].id).toBe('hl-ly-thuong-kiet');

  const found = await (await request.get(`${BACKEND}/api/v1/beverage/products?q=hat%20sen`)).json();
  expect(found[0].id).toBe('tra-sen-hat-sen');

  const cart = await (
    await request.post(`${BACKEND}/api/v1/beverage/carts`, {
      headers: h,
      data: { store_id: stores[0].id, fulfillment_type: 'PICKUP', session_id: 'mimi-demo-session-001' },
    })
  ).json();
  const withItem = await (
    await request.post(`${BACKEND}/api/v1/beverage/carts/${cart.id}/items`, {
      headers: h,
      data: { product_id: 'tra-sen-hat-sen', size: 'L', options: ['sugar-50', 'ice-less'], quantity: 2 },
    })
  ).json();
  expect(withItem.ready_to_checkout).toBe(true);
  expect(withItem.pricing.total).toBe(130000);

  const idem = `mimi-order-${Date.now()}`;
  const orderRes = await request.post(`${BACKEND}/api/v1/beverage/orders`, {
    headers: { ...h, 'Idempotency-Key': idem },
    data: { cart_id: cart.id, customer: { name: 'Bạn MiMi', phone: '0912345678' }, expected_total: 130000 },
  });
  expect(orderRes.status()).toBe(201);
  const order = await orderRes.json();

  // Gửi lại (giả lập timeout) không tạo đơn thứ hai.
  const replay = await request.post(`${BACKEND}/api/v1/beverage/orders`, {
    headers: { ...h, 'Idempotency-Key': idem },
    data: { cart_id: cart.id, customer: { name: 'Bạn MiMi', phone: '0912345678' }, expected_total: 130000 },
  });
  expect(replay.status()).toBe(200);
  expect((await replay.json()).id).toBe(order.id);

  const payment = await (
    await request.post(`${BACKEND}/api/v1/payments`, {
      headers: { ...h, 'Idempotency-Key': `mimi-pay-${Date.now()}` },
      data: { reference_type: 'BEVERAGE_ORDER', reference_id: order.id },
    })
  ).json();
  expect(payment.amount).toBe(130000);

  // Người dùng mở checkout_url mà MiMi gửi, xác nhận trên cổng thanh toán giả lập.
  await page.goto(new URL(payment.checkout_url).pathname + new URL(payment.checkout_url).search);
  await expect(page.locator('.pay-amount')).toHaveText('130.000đ');
  await page.getByRole('button', { name: 'Xác nhận thanh toán' }).click();
  await expect(page).toHaveURL(new RegExp(`/don-hang/${order.id}`));
  await expect(page.getByRole('heading', { name: `Đơn ${order.code}` })).toBeVisible();
  await expect(page.getByText('2 × Trà Ô Long Hạt Sen')).toBeVisible();
  await expect(page.getByText('Ít đá · 50% đường')).toBeVisible();

  const after = await (await request.get(`${BACKEND}/api/v1/beverage/orders/${order.id}`)).json();
  expect(after.payment_status).toBe('PAID');
  expect(after.latest_payment.status).toBe('SUCCESS');
});

const SEED_PHONE = '0900000201';
const SEED_PASSWORD = 'user123';

async function login(page: Page, phone = SEED_PHONE, password = SEED_PASSWORD) {
  await page.goto('/dang-nhap');
  await page.getByLabel('Số điện thoại').fill(phone);
  await page.getByLabel('Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByTestId('account-menu')).toBeVisible();
}

test('đăng ký, đăng xuất, đăng nhập lại; sai mật khẩu báo lỗi tiếng Việt', async ({ page }) => {
  const phone = '09' + String(Date.now()).slice(-8);
  await page.goto('/dang-ky');
  await page.getByLabel('Họ tên').fill('Khách E2E');
  await page.getByLabel('Số điện thoại').fill(phone);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('matkhau123');
  await page.getByLabel('Nhập lại mật khẩu').fill('matkhau123');
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click();
  await expect(page.getByTestId('account-menu')).toContainText('Khách E2E');

  await page.getByTestId('account-menu').click();
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page.getByRole('link', { name: 'Đăng nhập' })).toBeVisible();

  await page.goto('/dang-nhap');
  await page.getByLabel('Số điện thoại').fill(phone);
  await page.getByLabel('Mật khẩu').fill('saimatkhau');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('không đúng');
  await page.getByLabel('Mật khẩu').fill('matkhau123');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByTestId('account-menu')).toBeVisible();
});

test('sổ địa chỉ: thêm địa chỉ bằng bản đồ/địa chỉ mẫu, đặt mặc định và dùng khi thanh toán', async ({ page }) => {
  await login(page);
  await page.goto('/dia-chi');
  await page.getByRole('button', { name: '+ Thêm địa chỉ' }).click();
  await page.getByLabel('Tên gợi nhớ').fill('Văn phòng E2E');
  await page.getByRole('button', { name: 'Trường ĐH Bách Khoa (Q.10)' }).click();
  await expect(page.getByTestId('picked-address')).toContainText('Lý Thường Kiệt');
  await page.getByRole('button', { name: 'Lưu địa chỉ' }).click();
  await expect(page.getByTestId('address-item').filter({ hasText: 'Văn phòng E2E' })).toBeVisible();

  await page.goto('/thuc-don/tra-trai-cay');
  await addProduct(page, 'tra-dao-thach', /Vừa \(M\)/);
  await page.getByRole('link', { name: /Giỏ hàng/ }).click();
  await page.getByRole('button', { name: 'Giao hàng' }).click();
  await page.getByTestId('saved-addresses').getByRole('button', { name: /Văn phòng E2E/ }).click();
  await expect(page.getByTestId('current-address')).toContainText('Lý Thường Kiệt');
});

test('khuyến mãi có chip trạng thái và điều kiện; ví voucher cần đăng nhập', async ({ page }) => {
  await page.goto('/khuyen-mai');
  const card = page.getByTestId('voucher-HLSANDBOX5');
  await expect(card).toContainText('Đang diễn ra');
  await expect(page.getByText('Sắp diễn ra').first()).toBeVisible();
  await expect(page.getByText('Đã hết hạn').first()).toBeVisible();
  await expect(card.locator('.voucher-cond')).not.toBeEmpty();

  await page.goto('/vi-voucher');
  await expect(page.getByText('Đăng nhập để xem ví voucher', { exact: true })).toBeVisible();
  await expect(page.getByRole('main').getByRole('link', { name: 'Đăng nhập', exact: true })).toHaveAttribute('href', '/dang-nhap?next=/vi-voucher');
  await login(page);
  await page.goto('/vi-voucher');
  await expect(page.locator('.voucher-card').first()).toBeVisible();
});

test('hạng thành viên: thanh tiến độ và lịch sử điểm', async ({ page }) => {
  await login(page);
  await page.goto('/thanh-vien');
  await expect(page.getByTestId('loyalty-tier')).toBeVisible();
  await expect(page.getByRole('progressbar')).toBeVisible();
  await expect(page.getByText('Lịch sử điểm')).toBeVisible();
});

test('cửa hàng: bản đồ và khoảng cách trong bộ chọn trên đầu trang', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('store-chip').click();
  const pop = page.getByTestId('store-pop');
  await expect(pop.getByTestId('pickup-map')).toBeVisible();
  await expect(pop.locator('.map-pin-store').first()).toBeVisible();
  await expect(pop.locator('[data-testid^="pick-store-"]').first()).toBeVisible();
});

test('giao hàng: theo dõi shipper trực tiếp, hoàn tất rồi đánh giá món và shipper', async ({ page, request }) => {
  await login(page);
  await page.goto('/thuc-don/tra-trai-cay');
  await pickHeaderStore(page, 'hl-ly-thuong-kiet');
  await addProduct(page, 'tra-dao-thach', /Vừa \(M\)/);
  await page.getByRole('link', { name: /Giỏ hàng/ }).click();
  await page.getByRole('button', { name: 'Giao hàng' }).click();
  await page.getByRole('button', { name: /Chọn địa chỉ giao hàng|Đổi sang địa chỉ khác/ }).click();
  await page.getByRole('button', { name: 'Trường ĐH Bách Khoa (Q.10)' }).click();
  await page.getByRole('button', { name: 'Dùng địa chỉ này' }).click();
  await expect(page.getByTestId('current-address')).toContainText('Lý Thường Kiệt');
  await fillCustomer(page);
  await page.getByRole('button', { name: 'Đặt hàng & thanh toán' }).click();
  await page.getByRole('button', { name: 'Xác nhận thanh toán' }).click();
  await expect(page).toHaveURL(/\/don-hang\/.+/);
  const orderId = page.url().split('/don-hang/')[1];

  // Backend tự đẩy tới READY_FOR_PICKUP rồi tự gán shipper gần nhất.
  await expect(page.getByTestId('shipper-card')).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId('shipper-name')).not.toBeEmpty();
  await expect(page.getByRole('link', { name: 'Gọi tài xế' })).toHaveAttribute('href', /^tel:/);
  await expect(page.locator('.map-pin-shipper')).toBeVisible();
  await expect(page.getByTestId('timeline')).toContainText(/Đã thanh toán|Đã xác nhận|Chờ|Pha chế|pha chế/);

  for (const action of ['pickup', 'deliver']) {
    const res = await request.post(`${BACKEND}/api/v1/admin/orders/${orderId}/simulate-shipper`, {
      headers: { 'X-Admin-Key': ADMIN_KEY },
      data: { action },
    });
    expect(res.ok()).toBeTruthy();
  }
  await expect(page.getByTestId('order-status')).toHaveText('Hoàn tất', { timeout: 20_000 });

  const form = page.getByTestId('review-form');
  await expect(form).toBeVisible();
  await form.getByRole('radiogroup', { name: /đồ uống/ }).getByRole('radio', { name: '5 sao' }).click();
  await form.getByRole('radiogroup', { name: /tài xế/ }).getByRole('radio', { name: '4 sao' }).click();
  await form.getByLabel('Nhận xét đồ uống').fill('Ngon, giao nhanh');
  await form.getByRole('button', { name: 'Gửi đánh giá' }).click();
  await expect(page.getByTestId('review-done')).toContainText('Cảm ơn bạn đã đánh giá');
});

test('lịch sử đơn và "Đặt lại"', async ({ page }) => {
  await login(page);
  await page.goto('/thuc-don/tra-trai-cay');
  await addProduct(page, 'tra-dao-thach', /Vừa \(M\)/);
  await page.getByRole('link', { name: /Giỏ hàng/ }).click();
  await fillCustomer(page);
  await page.getByRole('button', { name: 'Đặt hàng & thanh toán' }).click();
  await page.getByRole('button', { name: 'Xác nhận thanh toán' }).click();
  await expect(page).toHaveURL(/\/don-hang\/.+/);

  await page.goto('/don-hang');
  await expect(page.getByTestId('order-row').first()).toBeVisible();
  await page.getByTestId('order-row').first().getByRole('button', { name: 'Đặt lại' }).click();
  await expect(page).toHaveURL(/\/gio-hang/);
  await expect(page.getByText('Trà Đào Thạch').first()).toBeVisible();
});


