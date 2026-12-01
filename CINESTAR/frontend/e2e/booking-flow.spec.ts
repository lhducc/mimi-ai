import { readFileSync } from 'node:fs';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { authFile } from './global-setup';

const PASSWORD = 'Demo@12345';

/** Reuses the session saved by global-setup (one real login per account per run). */
async function login(page: Page, email: string) {
  const state = JSON.parse(readFileSync(authFile(email), 'utf8')) as { cookies: Parameters<BrowserContext['addCookies']>[0] };
  await page.context().addCookies(state.cookies);
  await page.goto(email.startsWith('admin') ? '/admin' : '/');
  await expect(page.getByRole('link', { name: 'Đăng nhập' })).toHaveCount(0);
}

/** The real login form (used once, to keep UI login covered). */
async function loginWithForm(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mật khẩu').fill(PASSWORD);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page.getByRole('button', { name: 'Đăng nhập' })).toHaveCount(0);
}

test('customer books, pays (demo), staff redeems once', async ({ page, browser }) => {
  await login(page, 'customer@cinestar.local');

  // Cinema -> date -> movie -> showtime
  await page.goto('/cinemas');
  await page.getByTestId('finder-card').filter({ hasText: 'CINESTAR Campus' }).getByRole('link', { name: 'Xem lịch chiếu' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('CINESTAR Campus');
  await page.getByTestId('cinema-day').nth(1).click();
  await expect(page.getByTestId('cinema-day').nth(1)).toHaveAttribute('aria-pressed', 'true');
  const showtime = page.getByTestId('date-group').locator('a[href^="/showtimes/"]:not([aria-disabled="true"])').first();
  await expect(showtime).toBeVisible();
  await showtime.click();

  // Seat map: pick two available seats
  await expect(page.getByRole('grid', { name: 'Sơ đồ ghế' })).toBeVisible();
  const free = page.getByRole('gridcell', { name: /còn trống/ });
  await free.nth(10).click();
  await free.nth(10).click(); // list shrinks? no — label changes to "đang chọn", so nth(10) is the next free seat
  await expect(page.getByRole('gridcell', { name: /đang chọn/ })).toHaveCount(2);
  await page.getByRole('button', { name: 'Giữ ghế & tiếp tục' }).click();

  // Checkout: add popcorn, then simulated payment
  await expect(page.getByRole('heading', { name: 'Xác nhận đơn' })).toBeVisible();
  const before = await page.getByTestId('total').textContent();
  await page.getByRole('button', { name: 'Thêm Combo Solo' }).click();
  await expect(page.getByTestId('total')).not.toHaveText(before!);
  await page.getByRole('button', { name: 'Mô phỏng thanh toán thành công' }).click();

  // Confirmation with QR tickets
  await expect(page.getByText('Đặt vé thành công')).toBeVisible();
  await expect(page.getByRole('img', { name: /Mã QR vé ghế/ })).toHaveCount(2);
  const code = (await page.locator('p.font-mono').first().textContent())!.trim();
  expect(code).toMatch(/^CINESTAR-/);

  await page.goto('/my-tickets');
  await expect(page.getByText(code)).toBeVisible();

  // Staff verifies and redeems in a separate session
  const staffCtx = await browser.newContext();
  const staff = await staffCtx.newPage();
  await login(staff, 'staff@cinestar.local');
  await staff.goto('/staff/tickets');
  await staff.getByLabel('Mã vé').fill(code);
  await staff.getByRole('button', { name: 'Kiểm tra' }).click();
  await expect(staff.getByTestId('verify-result')).toContainText('Vé hợp lệ');
  await staff.getByRole('button', { name: /Xác nhận cho vào/ }).click();
  await expect(staff.getByTestId('verify-result')).toContainText('Đã soát vé thành công');
  await staff.getByRole('button', { name: 'Kiểm tra' }).click();
  await expect(staff.getByTestId('verify-result')).toContainText('đã được soát trước đó');
  await staffCtx.close();
});

test('customer cannot open admin', async ({ page }) => {
  await loginWithForm(page, 'customer@cinestar.local');
  await page.goto('/admin');
  await expect(page.getByText('Không có quyền truy cập')).toBeVisible();
});

test('admin adds movie, showtime and configures a seat; sees bookings', async ({ page }) => {
  await login(page, 'admin@cinestar.local');
  await expect(page.getByRole('heading', { name: 'Tổng quan' })).toBeVisible();

  const title = `E2E Phim ${Date.now()}`;
  await page.getByRole('navigation', { name: 'Quản trị' }).getByRole('link', { name: 'Phim', exact: true }).click();
  await page.getByRole('button', { name: '+ Thêm phim' }).click();
  await page.getByLabel('Tên phim').fill(title);
  await page.getByLabel('Thời lượng (phút)').fill('95');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByRole('cell', { name: title })).toBeVisible();

  await page.getByRole('link', { name: 'Suất chiếu' }).click();
  await page.getByRole('button', { name: '+ Thêm suất' }).click();
  await page.getByLabel('Phim', { exact: true }).selectOption({ label: `${title} (95′)` });
  const farDate = new Date(Date.now() + (300 + Math.floor(Math.random() * 2000)) * 86400000).toISOString().slice(0, 10);
  await page.getByLabel('Ngày', { exact: true }).fill(farDate);
  await page.getByRole('button', { name: 'Tạo suất' }).click();
  // server write (showtime + prices + overlap check); can exceed 5 s on a cold backend or under parallel load
  await expect(page.getByRole('button', { name: 'Tạo suất' })).toHaveCount(0, { timeout: 15_000 });

  await page.getByRole('link', { name: 'Phòng & ghế' }).click();
  await page.getByRole('button', { name: /Phòng 1/ }).first().click();
  const seat = page.getByRole('button', { name: /^Ghế A1,/ });
  const label = await seat.getAttribute('aria-label');
  await seat.click();
  await expect(page.getByRole('button', { name: /^Ghế A1,/ })).not.toHaveAttribute('aria-label', label!);
  // Cycle VIP -> Couple -> Standard, waiting for each server round-trip so the seat ends where it started.
  await expect(page.getByRole('button', { name: /^Ghế A1, Ghế VIP/ })).toBeVisible();
  await page.getByRole('button', { name: /^Ghế A1,/ }).click();
  await expect(page.getByRole('button', { name: /^Ghế A1, Ghế đôi/ })).toBeVisible();
  await page.getByRole('button', { name: /^Ghế A1,/ }).click();
  await expect(page.getByRole('button', { name: /^Ghế A1, Ghế thường/ })).toBeVisible();

  await page.getByRole('link', { name: 'Đơn đặt vé' }).click();
  await expect(page.getByRole('heading', { name: 'Đơn đặt vé' })).toBeVisible();
  await expect(page.getByRole('row').nth(1)).toBeVisible();
});
