import { expect, test, type Page } from '@playwright/test';
import { mockGeo, mockTiles } from './geo-mocks';

const SHOTS = '../docs/screenshots/cinema-location-v2';
const marker = (page: Page, name: string) => page.locator(`.leaflet-marker-icon[title="${name}"]`);

test.skip(({ viewport }) => (viewport?.width ?? 0) >= 1024, 'mobile layout only');

test('mobile: full-height map, real taps on cluster + marker, collapsible sheet, no popup over it, no overflow', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockTiles(page);
  await mockGeo(page);
  await page.goto('/cinemas');
  await expect(page.getByTestId('finder-card').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await expect(page.getByTestId('cinema-map')).toHaveCount(0);                    // list view: map not mounted

  await page.getByRole('tab', { name: 'Bản đồ' }).tap();
  await expect(page).toHaveURL(/view=map/);
  await expect(page.getByTestId('cinema-map')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/12-mobile-map.png` });
  for (let i = 0; i < 10; i++) {
    try { await expect(marker(page, 'CINESTAR Campus')).toBeVisible({ timeout: 1500 }); break; } catch { /* still clustered */ }
    if (await page.locator('.cinestar-cluster').count()) await page.locator('.cinestar-cluster').first().tap();
  }
  await marker(page, 'CINESTAR Campus').tap();                                         // real tap
  const sheet = page.getByTestId('bottom-sheet');
  await expect(sheet).toContainText('CINESTAR Campus');
  await expect(page.locator('.leaflet-popup')).toHaveCount(0);                     // no popup on top of the sheet
  const map = (await page.getByTestId('cinema-map').boundingBox())!;
  const box = (await sheet.boundingBox())!;
  expect(box.height).toBeLessThan(map.height * 0.7);
  const attribution = (await page.locator('.leaflet-control-attribution').boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(attribution.y + 1);              // sheet sits above the attribution
  await page.screenshot({ path: `${SHOTS}/13-mobile-sheet-open.png` });

  await page.getByTestId('sheet-toggle').tap();
  await expect(sheet).toHaveAttribute('data-open', 'false');
  await expect(sheet).toContainText('CINESTAR Campus');                                // collapsed summary
  await page.screenshot({ path: `${SHOTS}/14-mobile-sheet-collapsed.png` });
  await page.getByTestId('sheet-toggle').tap();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

  await page.reload();                                                             // view + selection survive refresh
  await expect(page.getByTestId('bottom-sheet')).toContainText('CINESTAR Campus');
  await page.getByTestId('sheet-toggle').tap();                                     // collapsed by default after reload
  await page.getByTestId('bottom-sheet').getByRole('link', { name: 'Xem lịch chiếu' }).tap();
  await expect(page.getByTestId('cinema-name')).toHaveText('CINESTAR Campus');
  await expect(page.getByTestId('movie-showtimes').first()).toBeVisible();
});
