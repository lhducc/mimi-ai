import type { Page, Route } from '@playwright/test';

/**
 * Chỉ để xem giao diện khi backend chưa có endpoint mục 11 (MOCK_V11=1). Khi backend đã có đủ thì KHÔNG bật,
 * các spec chạy thẳng vào backend thật.
 */
const json = (route: Route, body: unknown, status = 200) =>
  route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

export async function installMocksV11(page: Page) {
  const notes = [
    { id: 3, type: 'ORDER_READY', title: 'Đơn 291126-UAS1239 đã sẵn sàng', body: 'Mời bạn đến quầy nhận đồ uống.', order_id: 'x1', order_code: '291126-UAS1239', read: false, created_at: new Date().toISOString() },
    { id: 2, type: 'ORDER_PREPARING', title: 'Quán đang pha chế đơn của bạn', body: 'Dự kiến 8 phút.', order_id: 'x1', order_code: '291126-UAS1239', read: false, created_at: new Date(Date.now() - 300_000).toISOString() },
    { id: 1, type: 'PAYMENT_SUCCESS', title: 'Thanh toán thành công', body: null, order_id: 'x1', order_code: '291126-UAS1239', read: true, created_at: new Date(Date.now() - 900_000).toISOString() },
  ];
  await page.route('**/api/v1/beverage/store-areas', (r) =>
    json(r, [
      { city: 'TP. Hồ Chí Minh', districts: ['Quận 1', 'Quận 3', 'Quận 10', 'Bình Thạnh'] },
      { city: 'Hà Nội', districts: ['Hoàn Kiếm', 'Cầu Giấy'] },
    ]),
  );
  await page.route('**/api/v1/beverage/products/trending**', async (r) => {
    const res = await r.fetch({ url: r.request().url().replace(/products\/trending.*/, 'products') });
    const list = (await res.json()) as { id: string }[];
    return json(r, list.slice(0, 8).map((p, i) => ({ ...p, sold_count: 320 - i * 23 })));
  });
  await page.route('**/api/v1/me/suggestions', async (r) => {
    const res = await r.fetch({ url: r.request().url().replace(/me\/suggestions/, 'beverage/products') });
    const list = (await res.json()) as unknown[];
    return json(r, {
      reorder: [
        { order_id: 'a', order_code: '281126-QWE0412', items_summary: '2 × Cà Phê Sữa Đá, 1 × Trà Sen Hạt Sen', total: 125000, store: { id: 'bb-nguyen-hue', name: 'Bamboo Bean Nguyễn Huệ', address: '', is_open_now: true } },
        { order_id: 'b', order_code: '271126-RTY8841', items_summary: '1 × Đá Xay Trà Xanh', total: 59000, store: { id: 'bb-ly-thuong-kiet', name: 'Bamboo Bean Lý Thường Kiệt', address: '', is_open_now: true } },
      ],
      favorites: list.slice(2, 8),
    });
  });
  await page.route('**/api/v1/me/recent-locations**', (r) =>
    json(r, [
      { address_line: '268 Lý Thường Kiệt, Quận 10, TP. Hồ Chí Minh', latitude: 10.7731, longitude: 106.6602, receiver_name: 'Minh', receiver_phone: '0901234567', last_used_at: new Date().toISOString() },
      { address_line: 'Vinhomes Central Park, Bình Thạnh', latitude: 10.7942, longitude: 106.7218, receiver_name: null, receiver_phone: null, last_used_at: new Date().toISOString() },
    ]),
  );
  await page.route('**/api/v1/me/notifications/read-all', (r) => {
    notes.forEach((n) => (n.read = true));
    return r.fulfill({ status: 204 });
  });
  await page.route(/\/api\/v1\/me\/notifications\/\d+\/read$/, (r) => {
    const id = Number(r.request().url().match(/notifications\/(\d+)\/read/)![1]);
    notes.forEach((n) => n.id === id && (n.read = true));
    return r.fulfill({ status: 204 });
  });
  await page.route(/\/api\/v1\/me\/notifications(\?.*)?$/, (r) => json(r, notes));
  await page.route(/\/api\/v1\/beverage\/carts\/[^/]+\/promotions$/, async (r) => {
    const id = r.request().url().match(/carts\/([^/]+)\/promotions/)![1];
    const cart = (await (await r.fetch({ url: r.request().url().replace(/\/promotions$/, '') })).json()) as { pricing: { subtotal: number } };
    const sub = cart.pricing.subtotal;
    void id;
    return json(
      r,
      sub >= 99000
        ? {
            best: { code: 'GIAM20K', title: 'Giảm 20.000đ cho đơn từ 99.000đ', discount: 20000, condition_text: 'Đơn từ 99.000đ' },
            usable: [{ code: 'BBSANDBOX10', title: 'Giảm 10%', discount: 9000, condition_text: null }],
            upsell: [{ code: 'BBSANDBOX20', title: 'Giảm 20%', add_more: 51000, discount_if_reached: 30000, condition_text: 'Đơn từ 150.000đ' }],
          }
        : {
            best: null,
            usable: [],
            upsell: [{ code: 'GIAM20K', title: 'Giảm 20.000đ', add_more: 99000 - sub, discount_if_reached: 20000, condition_text: 'Đơn từ 99.000đ' }],
          },
    );
  });
  // PATCH giỏ với points_to_use / scheduled_at: bỏ hai trường lạ, gọi backend thật rồi gắn kết quả giả.
  const state = { points: 0, scheduled: null as string | null };
  await page.route(/\/api\/v1\/beverage\/carts\/[^/]+$/, async (r) => {
    const req = r.request();
    const decorate = (cart: Record<string, any>) => { // eslint-disable-line @typescript-eslint/no-explicit-any
      cart.pricing = { ...cart.pricing, points_discount: state.points, total: cart.pricing.total - state.points };
      cart.points_available = 1634;
      cart.scheduled_at = state.scheduled;
      return cart;
    };
    if (req.method() === 'PATCH') {
      const body = JSON.parse(req.postData() ?? '{}');
      if ('points_to_use' in body) state.points = body.points_to_use;
      if ('scheduled_at' in body) state.scheduled = body.scheduled_at;
      delete body.points_to_use;
      delete body.scheduled_at;
      const res = await r.fetch({ postData: JSON.stringify(body) });
      return json(r, decorate(await res.json()));
    }
    if (req.method() === 'GET') return json(r, decorate(await (await r.fetch()).json()));
    return r.continue();
  });
}
