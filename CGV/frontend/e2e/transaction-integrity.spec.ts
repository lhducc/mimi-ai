import { expect, request, test } from '@playwright/test';
const D = process.env.E2E_DOMAIN!; const API = process.env.E2E_BASE_URL!;
const ctx = async (u: string) => { const c = await request.newContext({ baseURL: API }); expect((await c.post('/api/auth/login', { data: { email: `${u}@${D}`, password: 'Demo@12345' } })).ok()).toBeTruthy(); return c; };
const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(Date.now() + 3 * 86400000));
async function pick(c: any, n = 1) { const shows = await (await c.get(`/api/showtimes?date=${day}`)).json(); const s = shows[Math.floor(Math.random() * shows.length)]; const map = await (await c.get(`/api/showtimes/${s.id}/seats`)).json(); return { show: s.id, seats: map.seats.filter((x: any) => x.state === 'AVAILABLE').slice(0, n).map((x: any) => x.id) }; }
test('two browsers: same seat only one wins; same customer keeps one hold', async () => {
  const a = await ctx('customer'), b = await ctx('staff'); const p = await pick(a, 2);
  const hold = (c: any, s: number) => c.post('/api/bookings/hold', { data: { showtimeId: p.show, seatIds: [s] } });
  const r = await Promise.all([hold(a, p.seats[0]), hold(b, p.seats[0])]); expect(r.map((x) => x.status()).sort()).toEqual([201, 409]);
  const t = await Promise.all([hold(a, p.seats[1]), hold(a, p.seats[1])]); expect(t.filter((x) => x.status() === 201).length).toBeGreaterThan(0);
  const mine = (await (await a.get('/api/my/bookings')).json()).filter((x: any) => x.showtimeId === p.show && x.status === 'PENDING_PAYMENT'); expect(mine).toHaveLength(1);
});
test('checkout hides the simulator when it is off and cancel returns the seat', async ({ page }) => {
  await page.route('**/api/demo-payments/config', (r) => r.fulfill({ json: { enabled: false } }));
  const c = page.context().request; await c.post(`${API}/api/auth/login`, { data: { email: `customer@${D}`, password: 'Demo@12345' } });
  const p = await pick(await ctx('customer')); const b = await (await c.post(`${API}/api/bookings/hold`, { data: { showtimeId: p.show, seatIds: p.seats } })).json();
  await page.goto(D.includes('lotte') ? `/booking/payment?booking=${b.id}` : `/checkout?booking=${b.id}`);
  await expect(page.getByTestId('momo-pay')).toBeVisible(); await expect(page.getByText('Mô phỏng thanh toán thành công')).toHaveCount(0);
  await page.screenshot({ path: `test-results/checkout-off.png`, fullPage: true });
  await page.getByRole('button', { name: 'Huỷ & trả ghế' }).click();
  await expect.poll(async () => (await (await c.get(`${API}/api/bookings/${b.id}`)).json()).status).toBe('CANCELLED');
});
test('admin opens reconciliation, customer is refused', async ({ page }) => {
  expect((await (await ctx('customer')).get('/api/admin/payments/reconciliation')).status()).toBe(403);
  await page.context().request.post(`${API}/api/auth/login`, { data: { email: `admin@${D}`, password: 'Demo@12345' } });
  await page.route('**/api/admin/payments/reconciliation?*', (r) => r.fulfill({ json: { items: [{ orderId: 'X1', transId: '9', bookingId: 1, reference: 'REF1', cinemaName: 'C', amount: 1000, paidAmount: null, status: 'NOT_APPLIED', bookingStatus: 'EXPIRED', reason: 'hết hạn', refundable: true, createdAt: new Date().toISOString(), resolvedAt: null }], total: 1, page: 0, size: 20 } }));
  for (const w of [1440, 390]) { await page.setViewportSize({ width: w, height: 800 }); await page.goto('/admin/reconciliation'); await expect(page.getByRole('heading', { name: 'Đối soát thanh toán' })).toBeVisible(); await expect(page.getByRole('button', { name: 'Ghi nhận đã hoàn' })).toBeVisible(); await page.screenshot({ path: `test-results/recon-${w}.png` }); }
});
