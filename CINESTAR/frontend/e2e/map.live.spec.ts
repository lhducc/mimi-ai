import { expect, test } from '@playwright/test';

/**
 * LIVE integration smoke tests: real OpenStreetMap tiles, and real Photon + OSRM through our backend proxy.
 * Run only on demand:  E2E_LIVE=1 npx playwright test --project=live
 * Results depend on the network and the public demo providers; nothing here is mocked.
 */
const SHOTS = '../docs/screenshots/cinema-location-v2/live';

test('live: OSM tiles load in the browser (HTTP 200 images, attribution shown)', async ({ page }) => {
  const statuses: number[] = [];
  page.on('response', (r) => { if (r.url().includes('/api/geo/tiles/')) statuses.push(r.status()); });
  const failures: string[] = [];
  page.on('requestfailed', (r) => { if (r.url().includes('/api/geo/tiles/')) failures.push(r.failure()?.errorText ?? 'failed'); });
  await page.goto('/cinemas');
  await expect(page.getByTestId('cinema-map')).toBeVisible();
  await page.waitForTimeout(5000);
  await page.screenshot({ path: `${SHOTS}/live-tiles.png` });
  test.info().annotations.push({ type: 'tiles', description: `ok=${statuses.filter((s) => s === 200).length} other=${statuses.filter((s) => s !== 200).join(',')} failed=${[...new Set(failures)].join(',')}` });
  await expect(page.locator('.leaflet-control-attribution')).toContainText('OpenStreetMap');
  expect(statuses.filter((s) => s === 200).length, `tile responses: ${statuses.join(',')} failures: ${[...new Set(failures)].join(',')}`).toBeGreaterThan(0);
  await expect(page.locator('img.leaflet-tile-loaded').first()).toBeVisible();
});

test('live: Photon geocoding through the backend', async ({ request }) => {
  const r = await request.post('/api/geo/search', { data: { q: 'Đại học FPT', near: { lat: 10.8, lng: 106.7 } } });
  expect(r.status()).toBe(200);
  const places = await r.json() as { label: string; lat: number; lng: number }[];
  expect(places.length).toBeGreaterThan(0);
  expect(places.some((p) => /Hồ Chí Minh|Thủ Đức/.test(p.label))).toBe(true);
  test.info().annotations.push({ type: 'geocoding', description: places.slice(0, 3).map((p) => p.label).join(' | ') });
});

test('live: OSRM routes for car, bike and foot through the backend; motorbike refused', async ({ request }) => {
  const cinemas = await (await request.get('/api/cinemas/overview')).json() as { id: number; slug: string }[];
  const campus = cinemas.find((c) => c.slug === 'cinestar-campus')!.id;
  const from = { lat: 10.84142, lng: 106.81007 }; // public landmark (FPT University HCMC), not a user
  const out: string[] = [];
  for (const profile of ['car', 'bike', 'foot']) {
    const r = await request.post('/api/geo/route', { data: { from, cinemaId: campus, profile, alternatives: true } });
    expect(r.status(), profile).toBe(200);
    const body = await r.json() as { routes: { distanceKm: number; durationMin: number; coords: unknown[]; steps: unknown[] }[]; straightLineKm: number };
    expect(body.routes.length).toBeGreaterThan(0);
    expect(body.routes[0].coords.length).toBeGreaterThan(10);
    expect(body.routes[0].distanceKm).toBeGreaterThan(body.straightLineKm);       // road distance > straight line
    out.push(`${profile}: ${body.routes[0].distanceKm.toFixed(2)} km, ${body.routes[0].durationMin.toFixed(1)} min, ${body.routes[0].steps.length} steps, ${body.routes.length} route(s)`);
  }
  const moto = await request.post('/api/geo/route', { data: { from, cinemaId: campus, profile: 'motorbike' } });
  expect(moto.status()).toBe(400);
  test.info().annotations.push({ type: 'routing', description: out.join(' | ') });
});
