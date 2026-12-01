import { expect, test } from '@playwright/test';
import { holdSeats, login, pickShowtimeMovieFirst } from './helpers';

test.beforeEach(async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); });

test('home: sandbox identity, backend sections, navigation with back/forward', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('sandbox-banner')).toContainText('không phải website chính thức');
  await expect(page.getByTestId('home-movie').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'PHIM SẮP CHIẾU' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Menu chính' }).getByRole('link', { name: 'Ưu đãi' }).click();
  await expect(page).toHaveURL(/\/promotions$/);
  await page.getByRole('link', { name: /Combo sinh viên/ }).first().click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Combo sinh viên');
  await page.goBack();
  await expect(page).toHaveURL(/\/promotions$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/promotions\/combo-sinh-vien$/);
});

test('movie detail by slug shows provenance and a booking entry', async ({ page }) => {
  await page.goto('/movies/now-showing');
  await page.getByTestId('movie-card').first().click();
  await expect(page).toHaveURL(/\/movies\/[a-z0-9-]+$/);
  await expect(page.getByTestId('data-source')).toContainText('VERIFIED');
  await page.reload();
  await expect(page.getByTestId('data-source')).toBeVisible();
  await page.getByRole('link', { name: 'Đặt vé', exact: true }).first().click();
  await expect(page).toHaveURL(/\/booking\/showtime\?movie=\d+/);
});

test('flow A: movie → cinema → date → showtime → seats → combo → voucher → demo payment → demo ticket → history', async ({ page }) => {
  await login(page, 'customer@lotte.sandbox');
  await pickShowtimeMovieFirst(page);
  await holdSeats(page, 2);
  const before = await page.getByTestId('total').textContent();
  await page.getByRole('button', { name: 'Thêm Combo Solo' }).click();
  await expect(page.getByTestId('total')).not.toHaveText(before!);
  await page.getByRole('button', { name: 'Tiếp tục thanh toán' }).click();
  await expect(page.getByRole('heading', { name: 'Thanh toán demo' })).toBeVisible();
  await page.getByLabel('Mã ưu đãi', { exact: true }).fill('WELCOME30');
  await page.getByRole('button', { name: 'Áp dụng' }).click();
  await expect(page.getByText('Đã áp dụng WELCOME30')).toBeVisible();
  await page.reload(); // the voucher lives on the backend booking, not in page state
  await expect(page.getByText('Đã áp dụng WELCOME30')).toBeVisible();
  await page.getByRole('button', { name: 'Mô phỏng thanh toán thành công' }).click();
  await expect(page.getByText('Đặt vé thành công')).toBeVisible();
  await expect(page.getByTestId('demo-ticket')).toHaveCount(2);
  await expect(page.getByTestId('demo-ticket').first()).toContainText('DEMO TICKET — NOT VALID FOR CINEMA ADMISSION');
  const ref = (await page.getByText(/Mã đơn LT/).first().textContent())!.match(/LT[A-Z0-9]+/)![0];
  await page.getByRole('link', { name: 'Lịch sử đặt vé' }).click();
  await expect(page.getByRole('cell', { name: ref })).toBeVisible();
});

test('flow B: cinema first; payment failure and timeout keep the hold; cancel releases it', async ({ page }) => {
  await login(page, 'customer@lotte.sandbox');
  await page.goto('/booking/showtime?flow=cinema');
  const cinema = page.getByLabel('Rạp chiếu', { exact: true });
  await expect(cinema.locator('option')).not.toHaveCount(1);
  await cinema.selectOption({ index: 1 });
  await page.getByTestId('wizard-day').nth(1).click();
  const movieChoice = page.getByTestId('wizard-movie').first();
  await expect(movieChoice).toBeVisible();
  await movieChoice.click();
  await page.getByTestId('wizard-showtime').filter({ hasNotText: /· 0 ghế/ }).first().click();
  await holdSeats(page, 1);
  await page.getByRole('button', { name: 'Tiếp tục thanh toán' }).click();
  await page.getByRole('button', { name: 'Mô phỏng thất bại' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Thanh toán thất bại' })).toBeVisible();
  await page.getByRole('button', { name: 'Mô phỏng hết thời gian' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'không phản hồi' })).toBeVisible();
  await expect(page.getByRole('timer')).toContainText('Ghế được giữ còn');
  await page.getByRole('button', { name: 'Huỷ & trả ghế' }).click();
  await expect(page.getByText('Đã huỷ').first()).toBeVisible();
});

test('anonymous user is asked to log in before holding seats', async ({ page }) => {
  await pickShowtimeMovieFirst(page);
  await expect(page.getByRole('link', { name: 'Đăng nhập để giữ ghế' })).toBeVisible();
});
