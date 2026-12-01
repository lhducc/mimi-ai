import { expect, test } from '@playwright/test';
import { login } from './helpers';
import { mockGeo, mockTiles } from './geo-mocks';

test.beforeEach(async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); await mockTiles(page); });

test('map: clustered markers for located cinemas; a real marker click selects the card', async ({ page }) => {
  await mockGeo(page);
  await page.goto('/cinemas');
  await expect(page.locator('.lt-cluster, .leaflet-marker-icon[title]').first()).toBeVisible();
  for (let i = 0; i < 8 && (await page.locator('.leaflet-marker-icon[title]').count()) === 0; i++) {
    await page.locator('.lt-cluster').first().click();
    await page.waitForTimeout(450);
  }
  await page.waitForTimeout(800); // let the zoom finish: pins are re-created while it runs
  const name = (await page.locator('.leaflet-marker-icon[title]').first().getAttribute('title'))!;
  const pin = page.locator(`.leaflet-marker-icon[title="${name}"]`);
  await pin.click();
  await expect(page.getByTestId('finder-list').locator('article[aria-current]')).toContainText(name);
  await page.screenshot({ path: '../docs/screenshots/map-desktop.png' });
});

test('GPS denied: user can still type a start address and get distances', async ({ page }) => {
  await mockGeo(page);
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_ok, err) => setTimeout(() => err?.({ code: 1, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3, message: 'denied' } as GeolocationPositionError), 30);
  });
  await page.goto('/cinemas');
  await page.getByTestId('locate-me').click();
  await expect(page.getByTestId('geo-error')).toContainText('từ chối quyền');
  await page.getByTestId('origin-search').fill('Đại học FPT');
  await page.getByTestId('origin-search').press('Enter');
  await page.getByTestId('origin-results').getByRole('button').first().click();
  await expect(page.getByTestId('origin-label')).toContainText('Đại học FPT');
  await expect(page.getByTestId('finder-list').getByTestId('card-distance').first()).toBeVisible();
});

test('admin: data tables render live sandbox data; movie create + delete through the API', async ({ page }) => {
  await login(page, 'admin@lotte.sandbox');
  await page.goto('/admin');
  const r = await page.request.post('/api/admin/movies', { data: { title: `E2E Phim ${Date.now()}`, durationMinutes: 99, ageRating: 'P', format: '2D', posterHue: 10, status: 'COMING_SOON' } });
  expect(r.status()).toBe(201);
  const id = (await r.json()).id;
  const nav = page.getByRole('navigation', { name: 'Quản trị' });
  for (const [link, heading] of [['Thanh toán', 'Thanh toán (mô phỏng)'], ['Voucher', 'Voucher'], ['Nhật ký', 'Nhật ký'], ['Báo cáo', 'Doanh thu mô phỏng theo phim']]) {
    await nav.getByRole('link', { name: link, exact: true }).click();
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    await expect(page.getByTestId('admin-table')).toBeVisible();
  }
  expect((await page.request.delete(`/api/admin/movies/${id}`)).ok()).toBeTruthy();
});

test('customer is forbidden from admin API', async ({ page }) => {
  await login(page, 'customer@lotte.sandbox');
  expect((await page.request.get('/api/admin/stats')).status()).toBe(403);
});
