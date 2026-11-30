import { expect, type APIRequestContext, type Page } from '@playwright/test';

export const BACKEND = process.env.E2E_BACKEND ?? 'http://localhost:8080';
const ADMIN_KEY = process.env.SANDBOX_ADMIN_KEY ?? 'local-dev-admin-key';
const adminHeaders = { 'X-Admin-Key': ADMIN_KEY };

/** Reset demo, tắt mọi shipper để đơn mới nằm ở trạng thái UNASSIGNED (chờ nhận). */
export async function resetAndOffline(request: APIRequestContext) {
  const r = await request.post(`${BACKEND}/api/v1/admin/reset`, { headers: adminHeaders });
  expect(r.ok()).toBeTruthy();
  const list = await request.get(`${BACKEND}/api/v1/admin/shippers`, { headers: adminHeaders });
  if (list.ok()) {
    const body = await list.json();
    const items: { id: string | number }[] = Array.isArray(body) ? body : (body.items ?? []);
    for (const s of items) {
      await request.patch(`${BACKEND}/api/v1/admin/shippers/${s.id}`, { headers: adminHeaders, data: { online: false } });
    }
  }
}

/** Tạo đơn giao hàng qua API khách: cart -> order -> payment -> simulate SUCCESS. Trả về order. */
export async function createDeliveryOrder(request: APIRequestContext) {
  const sid = `shipper-e2e-${Date.now()}`;
  const h = { 'X-Session-Id': sid };
  const cart = await (
    await request.post(`${BACKEND}/api/v1/beverage/carts`, {
      headers: h,
      data: { store_id: 'bb-ly-thuong-kiet', fulfillment_type: 'DELIVERY', session_id: sid },
    })
  ).json();
  const upd = await request.patch(`${BACKEND}/api/v1/beverage/carts/${cart.id}`, {
    headers: h,
    data: {
      fulfillment_type: 'DELIVERY',
      store_id: 'bb-ly-thuong-kiet',
      delivery_address: { address_line: '268 Lý Thường Kiệt, Phường 14, Quận 10', latitude: 10.7731, longitude: 106.6602 },
    },
  });
  expect(upd.ok(), await upd.text()).toBeTruthy();
  const withItem = await (
    await request.post(`${BACKEND}/api/v1/beverage/carts/${cart.id}/items`, {
      headers: h,
      data: { product_id: 'tra-sen-hat-sen', size: 'L', options: ['sugar-50', 'ice-less'], quantity: 1 },
    })
  ).json();
  const orderRes = await request.post(`${BACKEND}/api/v1/beverage/orders`, {
    headers: { ...h, 'Idempotency-Key': `ship-e2e-${sid}` },
    data: { cart_id: cart.id, customer: { name: 'Khách E2E', phone: '0912345678' }, expected_total: withItem.pricing.total },
  });
  expect(orderRes.status(), await orderRes.text()).toBe(201);
  const order = await orderRes.json();
  const payment = await (
    await request.post(`${BACKEND}/api/v1/payments`, {
      headers: { ...h, 'Idempotency-Key': `ship-pay-${sid}` },
      data: { reference_type: 'BEVERAGE_ORDER', reference_id: order.id },
    })
  ).json();
  const token = payment.checkout_token ?? new URL(payment.checkout_url).searchParams.get('token');
  const sim = await request.post(`${BACKEND}/api/v1/sandbox/payments/${payment.id}/simulate`, {
    headers: h,
    data: { result: 'SUCCESS', checkout_token: token },
  });
  expect(sim.ok(), await sim.text()).toBeTruthy();
  return order as { id: string; code: string };
}

export async function waitReady(request: APIRequestContext, orderId: string) {
  await expect
    .poll(async () => (await (await request.get(`${BACKEND}/api/v1/beverage/orders/${orderId}`)).json()).status, {
      timeout: 60_000,
      intervals: [1000],
    })
    .toBe('READY_FOR_PICKUP');
}

export async function login(page: Page) {
  await page.goto('/shipper/');
  await expect(page).toHaveURL(/\/dang-nhap\?next=/);
  await page.getByLabel('Số điện thoại').fill('0900000101');
  await page.getByLabel('Mật khẩu').fill('shipper123');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/shipper\/$/);
  await expect(page.getByTestId('online-toggle')).toBeVisible();
}

/**
 * Tạo đơn rồi chờ READY_FOR_PICKUP. Backend dùng chung có thể bị test khác reset giữa chừng (đơn trả 404),
 * khi đó tạo lại đơn, tối đa 3 lần.
 */
export async function readyDeliveryOrder(request: APIRequestContext) {
  for (let attempt = 1; ; attempt++) {
    const order = await createDeliveryOrder(request);
    const deadline = Date.now() + 60_000;
    while (Date.now() < deadline) {
      const res = await request.get(`${BACKEND}/api/v1/beverage/orders/${order.id}`);
      if (res.status() === 404) break;
      const status = (await res.json()).status;
      if (status === 'READY_FOR_PICKUP' || status === 'DELIVERING') return order;
      await new Promise((r) => setTimeout(r, 1000));
    }
    if (attempt >= 3) throw new Error(`Đơn ${order.code} không tới READY_FOR_PICKUP sau ${attempt} lần`);
  }
}