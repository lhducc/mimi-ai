import { readFileSync } from 'node:fs';
import { expect, type BrowserContext, type Page } from '@playwright/test';
import { authFile } from './global-setup';

/** Reuses the session saved by global-setup (one real API login per account per run). */
export async function login(page: Page, email: string) {
  const state = JSON.parse(readFileSync(authFile(email), 'utf8')) as { cookies: Parameters<BrowserContext['addCookies']>[0] };
  await page.context().addCookies(state.cookies);
}

/** Flow A wizard: movie -> cinema -> tomorrow -> first open showtime. Ends on the seat page. */
export async function pickShowtimeMovieFirst(page: Page) {
  await page.goto('/booking/showtime?flow=movie');
  const movie = page.getByLabel('Chọn phim');
  await expect(movie.locator('option')).not.toHaveCount(1);
  await movie.selectOption({ index: 1 });
  const cinema = page.getByLabel('Rạp chiếu', { exact: true });
  await expect(cinema).toBeEnabled();
  await expect(cinema.locator('option')).not.toHaveCount(1);
  await cinema.selectOption({ index: 1 });
  await page.getByTestId('wizard-day').nth(1).click();
  const show = page.getByTestId('wizard-showtime').filter({ hasNotText: /· 0 ghế/ }).first();
  await expect(show).toBeVisible();
  await show.click();
  await expect(page.getByRole('grid', { name: 'Sơ đồ ghế' })).toBeVisible();
}

export async function holdSeats(page: Page, n: number) {
  for (let i = 0; i < n; i++) await page.getByRole('gridcell', { name: /còn trống/ }).nth(20).click();
  await expect(page.getByRole('gridcell', { name: /đang chọn/ })).toHaveCount(n);
  await page.getByRole('button', { name: 'Giữ ghế & tiếp tục' }).click();
  await expect(page.getByRole('heading', { name: 'Chọn bắp nước' })).toBeVisible();
}
