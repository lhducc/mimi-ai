import { expect, test, type Page } from '@playwright/test';

/**
 * Cinema selection against the real local backend + PostgreSQL demo fixture (DemoSeeder LINEUP):
 * Campus = several movies, Thủ Đức = only "Ma Mút Con Vượt Kỷ Băng Hà", Cần Thơ = no screenings,
 * "Bò Sữa Bay" = only at Campus, Vũng Tàu = inactive.
 */
const SHOTS = '../docs/screenshots/cinema-selection';

async function pick(page: Page, name: string) {
  await page.getByTestId('cinema-selector').first().click();
  await page.getByRole('option', { name: new RegExp(name) }).click();
}

const movieTitles = (page: Page) => page.getByTestId('movie-showtimes').locator('h3').allInnerTexts();

test('cinema-first: selector, URL, hero, per-cinema movies, empty state, refresh and back', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/cinemas');
  await page.getByTestId('cinema-selector').first().click();
  await expect(page.getByRole('listbox', { name: 'Danh sách rạp' })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/01-dropdown-open.png` });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);

  await pick(page, 'CGV Campus');
  await expect(page).toHaveURL(/\/cinemas\/\d+/);
  const campusUrl = page.url();
  await expect(page.getByTestId('cinema-name')).toHaveText('CGV Campus');
  await expect(page.getByTestId('cinema-address')).toContainText('Lưu Hữu Phước');
  await expect(page.getByTestId('movie-showtimes').first()).toBeVisible();
  const campus = await movieTitles(page);
  expect(campus.length).toBeGreaterThan(1);
  await page.screenshot({ path: `${SHOTS}/02-campus-multiple.png`, fullPage: true });

  await pick(page, 'CGV Thủ Đức');
  await expect(page.getByTestId('cinema-name')).toHaveText('CGV Thủ Đức');
  await expect(page.getByTestId('cinema-address')).not.toContainText('Lưu Hữu Phước');
  await expect(page.getByTestId('movie-showtimes').first()).toBeVisible();
  const thuDuc = await movieTitles(page);
  expect(thuDuc).toHaveLength(1);
  expect(thuDuc[0].toUpperCase()).toContain('MA MÚT CON VƯỢT KỶ BĂNG HÀ');
  await page.screenshot({ path: `${SHOTS}/03-thu-duc-one-movie.png`, fullPage: true });

  await pick(page, 'CGV Cần Thơ');
  await expect(page.getByTestId('cinema-empty')).toContainText('Rạp hiện chưa có lịch chiếu khả dụng.');
  await expect(page.getByTestId('movie-showtimes')).toHaveCount(0);
  await page.screenshot({ path: `${SHOTS}/04-can-tho-empty.png`, fullPage: true });

  // refresh keeps the cinema; back returns to Thủ Đức then Campus
  await page.reload();
  await expect(page.getByTestId('cinema-name')).toHaveText('CGV Cần Thơ');
  await page.goBack();
  await expect(page.getByTestId('cinema-name')).toHaveText('CGV Thủ Đức');
  await page.goBack();
  await expect(page).toHaveURL(campusUrl);
  await expect(page.getByTestId('cinema-name')).toHaveText('CGV Campus');
});

test('date filter: a day without screenings shows its own empty state', async ({ page }) => {
  await page.goto('/cinemas');
  await pick(page, 'CGV Hai Bà Trưng');
  await expect(page.getByTestId('cinema-day').first()).toBeVisible();
  // Hai Bà Trưng skips every third day in the fixture; find a chip rendered as "no shows".
  const days = page.getByTestId('cinema-day');
  const n = await days.count();
  let found = false;
  for (let i = 0; i < n && !found; i++) {
    await days.nth(i).click();
    await expect(page.getByTestId('date-empty').or(page.getByTestId('movie-showtimes')).first()).toBeVisible();
    if (await page.getByTestId('date-empty').count()) found = true;
  }
  expect(found).toBe(true);
  await expect(page.getByTestId('date-empty')).toContainText('Không có suất chiếu vào ngày đã chọn.');
  await expect(page.getByTestId('movie-showtimes')).toHaveCount(0);
});

test('movie-first: only cinemas screening the movie are offered, booking reaches the right hall', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/movies');
  await page.getByRole('link', { name: /Bò Sữa Bay/ }).first().click();
  const options = page.getByTestId('movie-cinema-option');
  await expect(options.first()).toBeVisible();
  await expect(options).toHaveText(['CGV Campus']);
  await options.first().click();
  const slot = page.locator('a[data-testid="showtime-button"]:not([aria-disabled="true"])').first();
  await expect(slot).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/05-movie-first-selected.png`, fullPage: true });
  await slot.click();
  await expect(page).toHaveURL(/\/showtimes\/\d+\/seats\?cinema=\d+/);
  await expect(page.getByTestId('seat-venue')).toContainText('CGV Campus');
  await expect(page.getByRole('grid', { name: 'Sơ đồ ghế' })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/06-seat-map.png`, fullPage: true });

  // The same movie at a cinema that does not screen it -> case C
  await page.goto('/cinemas');
  await pick(page, 'CGV Thủ Đức');
  const movieId = new URL(page.url()).pathname; // keep cinema
  const bakery = await page.request.get('/api/movies').then((r) => r.json()).then((l: { id: number; title: string }[]) => l.find((m) => m.title === 'Bò Sữa Bay')!.id);
  await page.goto(`${movieId}?movie=${bakery}`);
  await expect(page.getByTestId('movie-not-here')).toContainText('Phim này hiện chưa có suất chiếu tại rạp đã chọn.');
});

test('inactive cinema and API failure states', async ({ page }) => {
  const all = await page.request.get('/api/cinemas/overview').then((r) => r.json()) as { name: string }[];
  expect(all.map((c) => c.name)).not.toContain('CGV Vũng Tàu');
  let inactiveId = 0;
  for (let id = 1; id < 40 && !inactiveId; id++) {
    const r = await page.request.get(`/api/cinemas/${id}/summary`);
    if (r.ok() && (await r.json()).slug === 'cgv-vung-tau') inactiveId = id;
  }
  expect(inactiveId).toBeGreaterThan(0);
  await page.goto(`/cinemas/${inactiveId}`);
  await expect(page.getByTestId('cinema-inactive')).toContainText('tạm ngưng');
  await expect(page.getByTestId('showtime-button')).toHaveCount(0);

  await page.goto('/cinemas');
  await pick(page, 'CGV Campus');
  await page.route('**/api/cinemas/*/movies**', (r) => r.abort());
  await page.route('**/api/cinemas/*/summary', (r) => r.continue());
  await page.getByRole('tab', { name: 'Suất chiếu đặc biệt' }).click();
  await expect(page.getByText('Không thể tải lịch chiếu. Vui lòng thử lại.')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('button', { name: 'Thử lại' })).toBeVisible();
});
