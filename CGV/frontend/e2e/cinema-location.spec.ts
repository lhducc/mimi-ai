import { expect, test, type BrowserContext, type Page } from '@playwright/test';

/**
 * Map / GPS / routing against the real local backend (PostgreSQL, migration V7 coordinates).
 * External services are mocked: OSM tiles return a blank tile, OSRM returns a fixed route (no network, no rate limits).
 */
const SHOTS = '../docs/screenshots/cinema-location';
const BEN_THANH = { latitude: 10.8000, longitude: 106.6200 }; // test position in western HCMC: nearest demo cinema is 5-10 km away
const BLANK_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M8AAAMBAQAY3Y2wAAAAAElFTkSuQmCC', 'base64');

async function mockExternal(page: Page, routing: 'ok' | 'fail' = 'ok') {
  await page.route('**/api/geo/tiles/**', (r) => r.fulfill({ contentType: 'image/png', body: BLANK_PNG }));
  await page.route('https://router.project-osrm.org/**', (r) => {
    if (routing === 'fail') return r.fulfill({ status: 503, body: 'down' });
    const url = new URL(r.request().url());
    const [a, b] = url.pathname.split('/').pop()!.split(';').map((p) => p.split(',').map(Number));
    return r.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ code: 'Ok', routes: [{ distance: 7300, duration: 1260, geometry: { type: 'LineString', coordinates: [a, [(a[0] + b[0]) / 2, a[1]], b] } }] }),
    });
  });
}

async function grantGps(context: BrowserContext) {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ ...BEN_THANH, accuracy: 30 });
}

const cardNames = (page: Page) => page.getByTestId('finder-list').getByTestId('finder-card').locator('button span span:first-child').allInnerTexts();

test.beforeEach(async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); });

test('map renders backend cinemas, search by name and address, marker ↔ card sync', async ({ page }) => {
  await mockExternal(page);
  await page.goto('/cinemas');
  await expect(page.getByTestId('cinema-map').first()).toBeVisible();
  await expect(page.locator('.cgv-pin').first()).toBeVisible();
  const pins = await page.locator('.leaflet-marker-icon .cgv-pin').count();
  expect(pins).toBeGreaterThanOrEqual(7);              // 7 active cinemas with verified coordinates; Vũng Tàu (inactive) hidden
  await expect(page.locator('[aria-label="CGV Vũng Tàu"]')).toHaveCount(0);
  await page.screenshot({ path: `${SHOTS}/01-desktop-map-list.png` });

  await page.getByTestId('finder-search').fill('thu duc');             // name, no accents
  await expect(page).toHaveURL(/search=thu\+duc|search=thu%20duc/);
  await expect.poll(() => cardNames(page)).toEqual(['CGV Thủ Đức']);
  await page.getByTestId('finder-search').fill('Bà Triệu');            // address
  await expect.poll(() => cardNames(page)).toEqual(['CGV Hai Bà Trưng']);
  await page.getByTestId('finder-search').fill('');
  await expect.poll(async () => (await cardNames(page)).length).toBeGreaterThan(5);

  // marker → card highlight + popup
  await page.locator('.leaflet-marker-icon[title="CGV Riverside"]').click();
  await expect(page).toHaveURL(/cinemaId=\d+/);
  await expect(page.getByTestId('finder-list').locator('article[aria-current]')).toContainText('CGV Riverside');
  await expect(page.getByTestId('map-popup')).toContainText('CGV Riverside');
  await page.screenshot({ path: `${SHOTS}/03-marker-popup.png` });

  // card → selected marker (map focuses on it)
  await page.getByTestId('finder-list').locator('article').filter({ hasText: 'CGV Campus' }).getByRole('button', { name: /CGV Campus/ }).first().click();
  await expect(page.locator('.leaflet-marker-icon[title="CGV Campus"] .cgv-pin--selected')).toBeVisible();
});

test('GPS granted: nearest first with distances, radius filter, empty state, route and its failure', async ({ page, context }) => {
  await grantGps(context);
  await mockExternal(page);
  await page.goto('/cinemas');
  await page.getByTestId("locate-me").click();
  await expect(page.locator('.cgv-user')).toBeVisible();
  const names = await (async () => { await expect(page.getByTestId('card-distance').first()).toBeVisible(); return cardNames(page); })();
  expect(names.length).toBeGreaterThan(0);
  const dists = await page.getByTestId('finder-list').getByTestId('card-distance').allInnerTexts();
  const km = dists.map((d) => (d.endsWith(' m') ? parseFloat(d) / 1000 : parseFloat(d)));
  expect([...km].sort((a, b) => a - b)).toEqual(km);    // sorted nearest first
  await expect(page.getByTestId('finder-list').getByText('Gần nhất')).toHaveCount(1);
  expect(names).not.toContain('CGV Hai Bà Trưng');      // Hà Nội is outside 20 km
  await expect(page).not.toHaveURL(/lat=|lng=/);         // GPS never goes into the URL
  await page.screenshot({ path: `${SHOTS}/02-gps-nearest.png` });

  // only cinemas with showtimes (Cần Thơ has none, but is far anyway): toggle keeps list valid
  await page.getByTestId("only-showing").click();
  await expect(page).toHaveURL(/showtimes=1/);
  // radius 5 km: nothing within 5 km of the test point → empty state with "Mở rộng"
  await page.locator("#finder-radius").selectOption('5');
  await expect(page.getByTestId('finder-empty').first()).toContainText('bán kính 5 km');
  await page.screenshot({ path: `${SHOTS}/10-empty-radius.png` });
  await page.getByRole('button', { name: 'Mở rộng 50 km' }).first().click();
  await expect(page.getByTestId('card-distance').first()).toBeVisible();

  // directions with real route geometry from (mocked) OSRM
  await page.getByTestId('finder-list').getByTestId('finder-card').first().getByRole('button', { name: 'Chỉ đường' }).click();
  await expect(page.getByTestId('route-panel').first()).toContainText('7.3 km');
  await expect(page.getByTestId('route-panel').first()).toContainText('21 phút');
  await expect(page.locator('path.leaflet-interactive[stroke="#f6e04b"]')).toHaveCount(1);
  await page.screenshot({ path: `${SHOTS}/04-route.png` });
  await page.getByRole('button', { name: 'Xoá tuyến đường' }).first().click();
  await expect(page.getByTestId('route-panel')).toHaveCount(0);

  // routing failure
  await page.unroute('https://router.project-osrm.org/**');
  await page.route('https://router.project-osrm.org/**', (r) => r.fulfill({ status: 503, body: 'down' }));
  await page.getByTestId('finder-list').getByTestId('finder-card').first().getByRole('button', { name: 'Chỉ đường' }).click();
  await expect(page.getByTestId('route-panel').first()).toContainText('Không tìm được tuyến đường');
  await expect(page.getByTestId('route-panel').first().getByRole('link', { name: /OpenStreetMap/ })).toHaveAttribute('href', /openstreetmap\.org\/directions/);
});

test('GPS denied and timeout keep manual search usable', async ({ browser }) => {
  const denied = await browser.newContext({ permissions: [] });
  const page = await denied.newPage();
  await mockExternal(page);
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_ok, err) => setTimeout(() => err?.({ code: 1, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3, message: 'denied' } as GeolocationPositionError), 50);
  });
  await page.goto('/cinemas');
  await page.getByTestId("locate-me").click();
  await expect(page.getByTestId('geo-error').first()).toContainText('từ chối quyền');
  await page.screenshot({ path: `${SHOTS}/09-gps-denied.png` });
  await page.getByTestId('finder-search').fill('da nang');
  await expect.poll(() => cardNames(page)).toEqual(['CGV Đà Nẵng']);
  await denied.close();

  const slow = await browser.newContext();
  const p2 = await slow.newPage();
  await mockExternal(p2);
  await p2.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = (_ok, err) => setTimeout(() => err?.({ code: 3, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3, message: 'timeout' } as GeolocationPositionError), 50);
  });
  await p2.goto('/cinemas');
  await p2.getByTestId("locate-me").click();
  await expect(p2.getByTestId('geo-error').first()).toContainText('quá lâu');
  await expect(p2.getByTestId('geo-error').first().getByRole('button', { name: 'Thử lại' })).toBeVisible();
  await slow.close();
});

test('filters live in the URL: refresh and Back restore them; movie filter keeps only screening cinemas', async ({ page }) => {
  await mockExternal(page);
  const movies = await page.request.get('/api/movies').then((r) => r.json()) as { id: number; title: string }[];
  const bakery = movies.find((m) => m.title === 'Bò Sữa Bay')!.id;
  await page.goto('/cinemas');
  await page.locator("#finder-city").selectOption('Hà Nội');
  await expect.poll(() => cardNames(page)).toEqual(['CGV Hai Bà Trưng']);
  await page.locator("#finder-city").selectOption('');
  await page.locator("#finder-movie").selectOption(String(bakery));
  await expect.poll(() => cardNames(page)).toEqual(['CGV Campus']);   // only Campus screens it
  await page.reload();
  await expect(page.locator("#finder-movie")).toHaveValue(String(bakery));
  await expect.poll(() => cardNames(page)).toEqual(['CGV Campus']);
  await page.goBack();
  await expect(page).not.toHaveURL(/movieId=/);
});

test('movie detail shows its cinemas on a map; cinema detail has mini map, copy and directions', async ({ page }) => {
  await mockExternal(page);
  await page.goto('/movies');
  await page.getByRole('link', { name: /Ma Mút Con Vượt Kỷ Băng Hà/ }).first().click();
  await page.getByTestId('movie-map-toggle').click();
  await expect(page.getByTestId('cinema-map')).toBeVisible();
  await expect.poll(() => page.locator('.leaflet-marker-icon .cgv-pin').count()).toBeGreaterThan(1);
  await page.screenshot({ path: `${SHOTS}/05-movie-detail-map.png`, fullPage: true });

  await page.goto('/cinemas');
  await page.getByTestId('finder-list').getByTestId('finder-card').filter({ hasText: 'CGV Riverside' }).getByRole('link', { name: 'Xem lịch chiếu' }).click();
  await expect(page.getByTestId('cinema-name')).toHaveText('CGV Riverside');
  await expect(page.getByTestId('cinema-address')).toContainText('1058 Nguyễn Văn Linh');
  await expect(page.getByTestId('cinema-map')).toBeVisible();
  await expect(page.getByTestId('hero-directions')).toHaveAttribute('href', /\/cinemas\?cinemaId=\d+&route=1/);
  await page.screenshot({ path: `${SHOTS}/06-cinema-detail.png` });
});

test('map down: tiles fail but the user still reaches a seat map from the list', async ({ page }) => {
  await page.route('**/api/geo/tiles/**', (r) => r.abort());
  await page.goto('/cinemas');
  await expect(page.getByText('Không tải được nền bản đồ')).toBeVisible({ timeout: 15_000 });
  await page.getByTestId('finder-list').getByTestId('finder-card').filter({ hasText: 'CGV Thủ Đức' }).getByRole('link', { name: 'Xem lịch chiếu' }).click();
  await page.getByTestId('cinema-day').nth(2).click();
  const slot = page.locator('a[data-testid="showtime-button"]:not([aria-disabled="true"])').first();
  await expect(slot).toBeVisible();
  await slot.click();
  await expect(page.getByTestId('seat-venue')).toContainText('CGV Thủ Đức');
  await expect(page.getByTestId('seat-address')).toContainText('Võ Văn Ngân');
  await expect(page.getByRole('grid', { name: 'Sơ đồ ghế' })).toBeVisible();
});
