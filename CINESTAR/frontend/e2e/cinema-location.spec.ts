import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { authFile } from './global-setup';
import { FPT, mockGeo, mockTiles, TEST_POINT } from './geo-mocks';

/**
 * Deterministic E2E for the cinema map: real local backend + PostgreSQL for cinemas; tiles and the geo proxy
 * (/api/geo/*) are mocked. All marker interactions are real mouse clicks (no dispatchEvent / force).
 */
const SHOTS = '../docs/screenshots/cinema-location-v2';
const list = (page: Page) => page.getByTestId('finder-list');
const cardNames = (page: Page) => list(page).getByTestId('finder-card').locator('button span span:first-child').allInnerTexts();
const marker = (page: Page, name: string) => page.locator(`.leaflet-marker-icon[title="${name}"]`);

/** Click cluster bubbles (real clicks) until the named marker is on the map, then click it. */
async function clickMarker(page: Page, name: string) {
  await expect(page.locator('.cinestar-cluster, .leaflet-marker-icon[title]').first()).toBeVisible({ timeout: 15_000 });
  for (let i = 0; i < 10; i++) {
    try { await expect(marker(page, name)).toBeVisible({ timeout: 1500 }); break; } catch { /* still inside a cluster */ }
    const clusters = page.locator('.cinestar-cluster');
    if (await clusters.count()) await clusters.first().click();
  }
  // Markers are re-created while the map zooms: retry on a detached one until the card is really selected.
  await expect(async () => {
    await marker(page, name).click({ timeout: 4000 });
    await expect(list(page).locator('article[aria-current]')).toContainText(name, { timeout: 2000 });
  }).toPass({ timeout: 30_000 });
}

test.beforeEach(async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); await mockTiles(page); });

test('clusters: count bubble, zoom on click, then a real click on each nearby cinema; card ⇄ marker sync', async ({ page }) => {
  await mockGeo(page);
  await page.goto('/cinemas');
  const cluster = page.locator('.cinestar-cluster').first();
  await expect(cluster).toBeVisible({ timeout: 15_000 });                       // lazy map bundle + data, slower under parallel load
  expect(Number(await cluster.innerText())).toBeGreaterThanOrEqual(2);        // nearby HCMC cinemas merged, with a count
  await page.screenshot({ path: `${SHOTS}/01-desktop-clusters.png` });

  await clickMarker(page, 'CINESTAR Campus');                                       // real mouse click after zooming in
  await expect(list(page).locator('article[aria-current]')).toContainText('CINESTAR Campus');
  await expect(page.getByTestId('map-popup')).toContainText('CINESTAR Campus');
  await expect(page.getByTestId('map-popup')).toContainText('phim');           // real movie count
  await page.screenshot({ path: `${SHOTS}/02-marker-popup.png` });

  await clickMarker(page, 'CINESTAR Thủ Đức');                                      // the neighbour (≈4.6 km away) is clickable too
  await expect(list(page).locator('article[aria-current]')).toContainText('CINESTAR Thủ Đức');
  await expect(marker(page, 'CINESTAR Thủ Đức').locator('.cinestar-pin--selected')).toBeVisible();

  await list(page).locator('article').filter({ hasText: 'CINESTAR Riverside' }).getByRole('button', { name: /CINESTAR Riverside/ }).first().click();   // card → marker
  await expect(marker(page, 'CINESTAR Riverside').locator('.cinestar-pin--selected')).toBeVisible();
  await page.getByTestId('fit-all').click();
  await expect(page.locator('.cinestar-cluster').first()).toBeVisible();
});

test('spiderfy: cinemas at the same point all stay clickable (fixture data, DB untouched)', async ({ page }) => {
  await mockGeo(page);
  const base = { address: 'Toà nhà thử nghiệm', city: 'TP. Hồ Chí Minh', ward: null, hotline: null, description: null, active: true,
    hasSchedule: true, hasShowtimes: true, nextShowDate: null, locationVerified: true, distanceKm: null, movieCount: 1, latitude: 10.7769, longitude: 106.7009 };
  const fixture = [1, 2, 3].map((i) => ({ ...base, id: 90000 + i, slug: `stack-${i}`, name: `Rạp chồng ${i}` }));
  await page.route('**/api/cinemas/overview*', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(fixture) }));
  await page.goto('/cinemas');
  for (let i = 0; i < 25 && !(await marker(page, 'Rạp chồng 2').isVisible()); i++) {
    await page.locator('.cinestar-cluster').first().click();                       // zooms, then spiderfies at max zoom
    await page.waitForTimeout(400);
  }
  const pts = await Promise.all([1, 2, 3].map(async (n) => { const b = (await marker(page, `Rạp chồng ${n}`).boundingBox())!; return `${Math.round(b.x)},${Math.round(b.y)}`; }));
  expect(new Set(pts).size).toBe(3);                              // fanned out, not on top of each other
  await page.screenshot({ path: `${SHOTS}/03-spiderfy.png` });
  for (const n of [1, 2, 3]) {
    await marker(page, `Rạp chồng ${n}`).click();
    await expect(list(page).locator('article[aria-current]')).toContainText(`Rạp chồng ${n}`);
  }
});

test('manual start address without GPS: same-name results, route with profiles, steps, alternatives, failure + retry', async ({ page }) => {
  const st = await mockGeo(page);
  await page.goto('/cinemas');
  await page.getByTestId('origin-search').fill('Đại học FPT');
  await page.getByTestId('origin-search').press('Enter');
  const results = page.getByTestId('origin-results').getByRole('button');
  await expect(results).toHaveCount(2);
  await expect(results.nth(0)).toContainText('Tăng Nhơn Phú');                // same name, different places
  await expect(results.nth(1)).toContainText('Hà Nội');
  await results.nth(0).click();
  await expect(page.getByTestId('origin-label')).toContainText('Địa chỉ đã chọn: Đại học FPT');
  await expect(list(page).getByTestId('card-distance').first()).toBeVisible();   // nearby sorted from the address

  await list(page).getByTestId('finder-card').filter({ hasText: 'CINESTAR Campus' }).getByRole('button', { name: 'Chỉ đường' }).click();
  const panel = page.getByTestId('route-panel');
  await expect(panel).toContainText('7.3 km');
  await expect(panel).toContainText('21 phút');
  await expect(panel).toContainText('đường chim bay');
  await expect(panel).toContainText('không có dữ liệu giao thông thời gian thực');
  expect(st.lastRouteBody).toMatchObject({ from: { lat: FPT.lat, lng: FPT.lng }, profile: 'car' });
  await expect(page.getByTestId('profile-motorbike')).toBeDisabled();             // unsupported, explained
  await expect(page.getByTestId('profile-notes')).toContainText('Xe máy');
  await page.getByTestId('steps-toggle').click();
  await expect(page.getByTestId('route-steps')).toContainText('Rẽ phải vào Lưu Hữu Phước');
  await page.getByTestId('route-alt').nth(1).click();
  await expect(panel).toContainText('8.9 km');
  await page.screenshot({ path: `${SHOTS}/04-route-manual-start.png` });

  await page.getByTestId('profile-foot').click();                                 // a real foot profile, not car
  await expect(panel).toContainText('5.2 km');
  expect(st.lastRouteBody).toMatchObject({ profile: 'foot' });
  expect(page.url()).not.toMatch(/10\.84|106\.80/);                               // coordinates never in the URL

  st.routeMode = 'fail';
  await page.getByTestId('route-retry').click();
  await expect(page.getByTestId('route-error')).toContainText('tạm thời không khả dụng');
  await expect(panel.getByRole('link', { name: /OpenStreetMap/ })).toHaveAttribute('href', /openstreetmap\.org\/directions\?engine=fossgis_osrm_foot/);
  st.routeMode = 'ok';
  await page.getByTestId('route-retry').click();
  await expect(panel).toContainText('5.2 km');
});

test('pick the start point on the map after GPS is denied; route still works', async ({ page }) => {
  await mockGeo(page);
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_ok, err) => setTimeout(() => err?.({ code: 1, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3, message: 'denied' } as GeolocationPositionError), 30);
  });
  await page.goto('/cinemas');
  await page.getByTestId('locate-me').click();
  await expect(page.getByTestId('geo-error')).toContainText('từ chối quyền');
  await page.screenshot({ path: `${SHOTS}/09-gps-denied.png` });
  await clickMarker(page, 'CINESTAR Riverside');                                      // zoom into HCMC first
  await page.getByTestId('pick-on-map').click();
  const box = (await page.getByTestId('cinema-map').boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.35);
  await expect(page.getByTestId('origin-label')).toContainText('Điểm chọn trên bản đồ: Khu vực thử nghiệm');
  await expect(page.getByTestId('origin-label')).toContainText('(gần đúng)');
  await list(page).getByTestId('finder-card').first().getByRole('button', { name: 'Chỉ đường' }).click();
  await expect(page.getByTestId('route-panel')).toContainText('km');
});

test('GPS granted with low accuracy (Wi-Fi like) shows a warning; radius + empty state + reset filters', async ({ page, context }) => {
  await mockGeo(page);
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ ...TEST_POINT, accuracy: 3000 });
  await page.goto('/cinemas?showtimes=1');
  await page.getByTestId('locate-me').click();
  await expect(page.getByTestId('accuracy-note')).toContainText('Độ chính xác thấp');
  await expect(page.locator('.cinestar-user')).toBeVisible();
  await expect(list(page).getByTestId('card-distance').first()).toBeVisible();
  const km = (await list(page).getByTestId('card-distance').allInnerTexts()).map((d) => (d.endsWith(' m') ? parseFloat(d) / 1000 : parseFloat(d)));
  expect([...km].sort((a, b) => a - b)).toEqual(km);
  await expect(list(page).getByText('Gần nhất')).toHaveCount(1);
  await page.screenshot({ path: `${SHOTS}/05-gps-low-accuracy.png` });
  await page.locator('#finder-radius').selectOption('5');
  await expect(page.getByTestId('finder-empty')).toContainText('bán kính 5 km');
  await page.screenshot({ path: `${SHOTS}/10-empty-radius.png` });
  await page.getByTestId('reset-filters').click();
  await expect(page).not.toHaveURL(/radius=|showtimes=/);
  await expect(page.locator('#finder-radius')).toHaveValue('20');
  await page.getByTestId('to-origin').click();
});

test('geocoding: empty results and provider timeout are explained', async ({ page }) => {
  await mockGeo(page);
  await page.goto('/cinemas');
  await page.getByTestId('origin-search').fill('dia chi khong co');
  await page.getByTestId('origin-submit').click();
  await expect(page.getByTestId('origin-empty')).toBeVisible();
  await page.getByTestId('origin-search').fill('mang cham');
  await page.getByTestId('origin-submit').click();
  await expect(page.getByTestId('origin-error')).toContainText('quá chậm');
});

test('keyboard: card selection and marker focus + Enter', async ({ page }) => {
  await mockGeo(page);
  await page.goto('/cinemas?city=H%C3%A0+N%E1%BB%99i');
  await expect.poll(() => cardNames(page)).toEqual(['CINESTAR Hai Bà Trưng']);
  await list(page).locator('article').filter({ hasText: 'CINESTAR Hai Bà Trưng' }).getByRole('button', { name: /CINESTAR Hai Bà Trưng/ }).first().focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/cinemaId=\d+/);
  await page.getByTestId('reset-filters').click();
  const m = marker(page, 'CINESTAR Đà Nẵng');
  await m.focus();
  await expect(m).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(list(page).locator('article[aria-current]')).toContainText('CINESTAR Đà Nẵng');
});

test('filters in the URL survive refresh and Back; movie filter keeps only screening cinemas', async ({ page }) => {
  await mockGeo(page);
  const movies = await page.request.get('/api/movies').then((r) => r.json()) as { id: number; title: string }[];
  const bakery = movies.find((m) => m.title === 'Tiệm Bánh Nửa Đêm')!.id;
  await page.goto('/cinemas');
  await page.locator('#finder-movie').selectOption(String(bakery));
  await expect.poll(() => cardNames(page)).toEqual(['CINESTAR Campus']);
  await page.reload();
  await expect(page.locator('#finder-movie')).toHaveValue(String(bakery));
  await expect.poll(() => cardNames(page)).toEqual(['CINESTAR Campus']);
  await page.goBack();
  await expect(page).not.toHaveURL(/movieId=/);
});

test('movie detail map and cinema detail mini map (centered marker)', async ({ page }) => {
  await mockGeo(page);
  await page.goto('/movies');
  await page.getByRole('link', { name: /Đường Đua Sao Băng/ }).first().click();
  await page.getByTestId('movie-map-toggle').click();
  await expect(page.getByTestId('cinema-map')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/06-movie-detail-map.png`, fullPage: true });

  await page.goto('/cinemas');
  await list(page).getByTestId('finder-card').filter({ hasText: 'CINESTAR Riverside' }).getByRole('link', { name: 'Xem lịch chiếu' }).click();
  await expect(page.getByTestId('cinema-name')).toHaveText('CINESTAR Riverside');
  await expect(page.locator('.leaflet-marker-icon').first()).toBeVisible();
  await page.waitForTimeout(400);
  const map = (await page.getByTestId('cinema-map').boundingBox())!;
  const pin = (await page.locator('.leaflet-marker-icon').first().boundingBox())!;
  const tipX = pin.x + pin.width / 2, tipY = pin.y + pin.height - 2;
  expect(Math.abs(tipX - (map.x + map.width / 2))).toBeLessThan(12);             // mini map is centred on the cinema
  expect(Math.abs(tipY - (map.y + map.height / 2))).toBeLessThan(12);
  await page.screenshot({ path: `${SHOTS}/07-cinema-detail.png` });
});

test('tile provider down: banner, and the user still reaches the seat map from the list', async ({ page }) => {
  await page.unroute('**/api/geo/tiles/**');
  await page.route('**/api/geo/tiles/**', (r) => r.abort());
  await page.goto('/cinemas');
  await expect(page.getByText('Không tải được nền bản đồ')).toBeVisible({ timeout: 15_000 });
  await list(page).getByTestId('finder-card').filter({ hasText: 'CINESTAR Thủ Đức' }).getByRole('link', { name: 'Xem lịch chiếu' }).click();
  await page.getByTestId('cinema-day').nth(2).click();
  await page.locator('a[data-testid="showtime-button"]:not([aria-disabled="true"])').first().click();
  await expect(page.getByTestId('seat-venue')).toContainText('CINESTAR Thủ Đức');
  await expect(page.getByTestId('seat-address')).toContainText('Võ Văn Ngân');
  await expect(page.getByRole('grid', { name: 'Sơ đồ ghế' })).toBeVisible();
});

test('map marker → popup → showtime → seats → hold → simulated payment completes a booking', async ({ page, context }) => {
  await mockGeo(page);
  const state = JSON.parse(readFileSync(authFile('customer@cinestar.local'), 'utf8'));
  await context.addCookies(state.cookies);
  await page.goto('/cinemas');
  await clickMarker(page, 'CINESTAR Riverside');
  await page.getByTestId('map-popup').getByRole('link', { name: 'Xem lịch chiếu' }).click();
  await expect(page.getByTestId('cinema-name')).toHaveText('CINESTAR Riverside');
  await page.getByTestId('cinema-day').nth(3).click();
  await page.locator('a[data-testid="showtime-button"]:not([aria-disabled="true"])').first().click();
  await page.getByRole('gridcell', { name: /còn trống/ }).nth(5).click();
  await expect(page.getByRole('gridcell', { name: /đang chọn/ })).toHaveCount(1);
  await page.getByRole('button', { name: 'Giữ ghế & tiếp tục' }).click();
  await expect(page.getByRole('heading', { name: 'Xác nhận đơn' })).toBeVisible();
  await page.getByRole('button', { name: 'Mô phỏng thanh toán thành công' }).click();
  await expect(page).toHaveURL(/\/booking\/success\/\d+/);
});

test('admin: map picker fills coordinates and clears "verified" until re-checked (not saved)', async ({ page, context }) => {
  const state = JSON.parse(readFileSync(authFile('admin@cinestar.local'), 'utf8'));
  await context.addCookies(state.cookies);
  await page.goto('/admin/cinemas');
  await page.locator('.card').filter({ hasText: 'CINESTAR Campus' }).getByRole('button', { name: 'Sửa' }).click();
  const lat = page.locator('#f-latitude');
  const before = await lat.inputValue();
  await expect(page.getByTestId('location-verified')).toBeChecked();
  const box = (await page.getByTestId('location-picker').boundingBox())!;
  await page.waitForTimeout(400);
  await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.3);
  await expect(lat).not.toHaveValue(before);
  await expect(page.getByTestId('location-verified')).not.toBeChecked();
  await page.screenshot({ path: `${SHOTS}/11-admin-picker.png` });
  await lat.fill('95');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByRole('alert')).toContainText('Vĩ độ phải trong -90..90');
  await page.getByRole('button', { name: 'Huỷ' }).click();                        // real data left unchanged
});
