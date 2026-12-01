import { expect, test, type Page } from '@playwright/test';

/** CGV commerce flows: ticket types, vouchers (valid + invalid), loyalty points, refund, membership and promotions pages. */
const PASSWORD = 'Demo@12345';

async function login(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mật khẩu').fill(PASSWORD);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page.getByRole('button', { name: 'Đăng nhập' })).toHaveCount(0);
}

/** Opens the first bookable showtime at least 2 days ahead (so it is refundable) and holds `count` adjacent standard seats. */
async function holdSeats(page: Page, count: number) {
  // A showtime 3 days ahead, so it stays refundable (refunds close 60 minutes before start).
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(Date.now() + 3 * 86400000));
  const shows = await page.request.get(`/api/showtimes?date=${day}`).then((r) => r.json()) as { id: number; capacity: number; booked: number }[];
  const show = shows.find((s) => s.capacity - s.booked > 30)!;
  await page.goto(`/showtimes/${show.id}/seats`);
  await expect(page.getByRole('grid', { name: 'Sơ đồ ghế' })).toBeVisible();
  const free = page.getByRole('gridcell', { name: /Ghế thường.*còn trống/ });
  for (let i = 0; i < count; i++) await free.nth(20).click();
  await expect(page.getByRole('gridcell', { name: /đang chọn/ })).toHaveCount(count);
  await page.getByRole('button', { name: 'Giữ ghế & tiếp tục' }).click();
  await expect(page.getByRole('heading', { name: 'Xác nhận đơn' })).toBeVisible();
}

const money = async (page: Page) => Number((await page.getByTestId('total').innerText()).replace(/\D/g, ''));

test('promotions and membership tiers are public', async ({ page }) => {
  await page.goto('/promotions');
  await expect(page.getByRole('heading', { name: /Giảm 20%/ })).toBeVisible();
  await expect(page.getByText('EXPIRED10')).toHaveCount(0); // non-public / expired codes are hidden
  await page.goto('/membership');
  for (const tier of ['Lumi Member', 'Lumi Silver', 'Lumi Gold', 'Lumi Platinum']) await expect(page.getByRole('cell', { name: tier })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Đăng nhập' }).first()).toBeVisible();
});

test('ticket type + invalid and valid voucher + payment earns points + refund reverses them', async ({ page }) => {
  // Fresh account each run: per-user voucher limits and point balances must not depend on earlier runs.
  await page.goto('/register');
  await page.getByLabel('Họ tên').fill('Khách E2E');
  await page.getByLabel('Email').fill(`e2e-${Date.now()}@cgv.local`);
  await page.getByLabel(/Mật khẩu/).fill(PASSWORD);
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click();
  await expect(page.getByRole('link', { name: 'Đăng nhập' })).toHaveCount(0);
  await page.goto('/membership');
  const pointsBefore = Number(await page.getByTestId('points').innerText());

  await holdSeats(page, 3); // three seats always pass CGV20's 150,000đ minimum
  const full = await money(page);

  // ticket type: one student seat (−20%) lowers the total
  await page.getByRole('combobox', { name: /Loại vé ghế/ }).first().selectOption('STUDENT');
  await expect.poll(() => money(page)).toBeLessThan(full);
  const afterType = await money(page);

  // invalid voucher -> server reason, total unchanged
  await page.getByLabel('Mã voucher').fill('KHONGCO');
  await page.getByRole('button', { name: 'Áp dụng' }).click();
  await expect(page.getByTestId('voucher-error')).toHaveText('Mã voucher không tồn tại');
  await page.getByLabel('Mã voucher').fill('EXPIRED10');
  await page.getByRole('button', { name: 'Áp dụng' }).click();
  await expect(page.getByTestId('voucher-error')).toHaveText('Voucher đã hết hạn');
  expect(await money(page)).toBe(afterType);

  // valid voucher
  await page.getByLabel('Mã voucher').fill('cgv20');
  await page.getByRole('button', { name: 'Áp dụng' }).click();
  await expect(page.getByTestId('voucher-applied')).toContainText('CGV20');
  await expect.poll(() => money(page)).toBeLessThan(afterType);

  await page.getByRole('button', { name: 'Mô phỏng thanh toán thành công' }).click();
  await expect(page.getByText('✓ Đặt vé thành công')).toBeVisible();
  const ref = (await page.getByText(/Mã đơn LM/).innerText()).match(/LM[A-Z0-9]+/)![0];

  await page.goto('/membership');
  await expect.poll(async () => Number(await page.getByTestId('points').innerText())).toBeGreaterThan(pointsBefore);
  await expect(page.getByRole('cell', { name: new RegExp(`Tích điểm đơn ${ref}`) })).toBeVisible();

  // refund from booking history
  await page.goto('/my-tickets');
  await page.getByRole('tab', { name: 'Lịch sử đơn' }).click();
  const row = page.getByRole('row', { name: new RegExp(ref) });
  page.once('dialog', (d) => d.accept());
  await row.getByRole('button', { name: 'Hoàn vé' }).click();
  await expect(row.getByText('Đã hoàn tiền')).toBeVisible();

  await page.goto('/membership');
  await expect.poll(async () => Number(await page.getByTestId('points').innerText())).toBe(pointsBefore);
  await expect(page.getByRole('cell', { name: new RegExp(`Thu hồi điểm tích luỹ, đơn ${ref}`) })).toBeVisible();
});

test('points can be spent at checkout and cannot exceed the balance', async ({ page }) => {
  await login(page, 'customer02@cgv.local');
  await holdSeats(page, 1);
  const balanceText = (await page.locator('label[for="points"]').textContent()) ?? '';
  const balance = Number(balanceText.match(/có (\d+) điểm/)![1]);
  test.skip(balance === 0, 'seeded customer has no points');
  const before = await money(page);
  await page.getByLabel(/Dùng điểm/).fill(String(balance + 1));
  await page.getByRole('button', { name: 'Dùng', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: /điểm/ })).toBeVisible();
  await page.getByLabel(/Dùng điểm/).fill('1');
  await page.getByRole('button', { name: 'Dùng', exact: true }).click();
  await expect.poll(() => money(page)).toBe(before - 1000);
});

test('admin can see vouchers and their usage', async ({ page }) => {
  await login(page, 'admin@cgv.local');
  await page.goto('/admin/vouchers');
  await expect(page.getByRole('cell', { name: 'CGV20' })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'LIMIT1' })).toBeVisible();
});
