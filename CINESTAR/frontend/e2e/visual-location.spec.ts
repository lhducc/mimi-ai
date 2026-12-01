import { expect, test } from '@playwright/test';
import { mockGeo, mockTiles, TEST_POINT } from './geo-mocks';

/** Layout checks across viewports (mocked tiles, fixture GPS point: no real user location in screenshots). */
const SHOTS = '../docs/screenshots/cinema-location-v2/viewports';
const VIEWPORTS = [
  { name: 'desktop-1920x1080', width: 1920, height: 1080 },
  { name: 'laptop-1366x768', width: 1366, height: 768 },
  { name: 'tablet-768x1024', width: 768, height: 1024 },
  { name: 'mobile-390x844', width: 390, height: 844 },
  { name: 'mobile-360x800', width: 360, height: 800 },
];

test.beforeEach(({}, info) => { test.skip(info.project.name !== 'desktop', 'viewports are set explicitly; run once'); });

for (const vp of VIEWPORTS) {
  test(`cinema finder layout @ ${vp.name}`, async ({ page, context }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mockTiles(page);
    await mockGeo(page);
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ ...TEST_POINT, accuracy: 40 });
    await page.goto('/cinemas?view=map');
    await expect(page.getByTestId('cinema-map')).toBeVisible();
    await expect(page.locator('.cinestar-cluster, .leaflet-marker-icon').first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, 'no horizontal page scroll').toBeLessThanOrEqual(0);
    const map = (await page.getByTestId('cinema-map').boundingBox())!;
    expect(map.width).toBeGreaterThan(Math.min(vp.width, 1440) * (vp.width >= 1024 ? 0.5 : 0.9)); // content is capped at 1440 px
    if (vp.width >= 1024) {
      // map in view without scrolling, list scrolls on its own
      expect(map.y + map.height).toBeLessThanOrEqual(vp.height + 1);
      await page.getByTestId('locate-me').click();
      await expect(page.getByTestId('card-distance').first()).toBeVisible();
    }
    // controls and attribution are not covered
    const attribution = (await page.locator('.leaflet-control-attribution').boundingBox())!;
    expect(attribution.y + attribution.height).toBeLessThanOrEqual(map.y + map.height + 1);
    await expect(page.getByTestId('fit-all')).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/${vp.name}.png` });

    // cinema detail: mini map centred and showtimes start near the top
    await page.goto('/cinemas');
    await page.getByTestId('finder-card').filter({ hasText: 'CINESTAR Campus' }).getByRole('link', { name: 'Xem lịch chiếu' }).click();
    await expect(page.locator('.leaflet-marker-icon').first()).toBeVisible();
    await page.waitForTimeout(400);
    const mini = (await page.getByTestId('cinema-map').boundingBox())!;
    const pin = (await page.locator('.leaflet-marker-icon').first().boundingBox())!;
    expect(Math.abs(pin.x + pin.width / 2 - (mini.x + mini.width / 2))).toBeLessThan(12);
    expect((await page.getByRole('tab', { name: 'Phim đang chiếu' }).boundingBox())!.y).toBeLessThan(vp.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await page.screenshot({ path: `${SHOTS}/${vp.name}-cinema-detail.png` });
  });
}
