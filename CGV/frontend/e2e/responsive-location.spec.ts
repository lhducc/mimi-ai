import { expect, test } from '@playwright/test';

const BLANK_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M8AAAMBAQAY3Y2wAAAAAElFTkSuQmCC', 'base64');
const SHOTS = '../docs/screenshots/cinema-location';

test.skip(({ viewport }) => (viewport?.width ?? 0) >= 1024, 'mobile layout only');

test('mobile: list/map toggle, marker opens a bottom sheet, no horizontal overflow, booking reachable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/api/geo/tiles/**', (r) => r.fulfill({ contentType: 'image/png', body: BLANK_PNG }));
  await page.goto('/cinemas');
  await expect(page.getByTestId('finder-card').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await expect(page.getByTestId('cinema-map')).toHaveCount(0);           // list view: map not mounted

  await page.getByRole('tab', { name: 'Bản đồ' }).click();
  await expect(page).toHaveURL(/view=map/);
  await expect(page.getByTestId('cinema-map')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/07-mobile-map.png` });
  await page.locator('.leaflet-marker-icon[title="CGV Campus"]').dispatchEvent('click');
  const sheet = page.getByTestId('bottom-sheet');
  await expect(sheet).toContainText('CGV Campus');
  const map = await page.getByTestId('cinema-map').boundingBox();
  const box = await sheet.boundingBox();
  expect(box!.height).toBeLessThan(map!.height * 0.6);                    // sheet never covers the whole map
  await page.screenshot({ path: `${SHOTS}/08-mobile-bottom-sheet.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

  await page.reload();                                                     // view + selection survive refresh
  await expect(page.getByTestId('bottom-sheet')).toContainText('CGV Campus');
  await sheet.getByRole('link', { name: 'Xem lịch chiếu' }).click();
  await expect(page.getByTestId('cinema-name')).toHaveText('CGV Campus');
  await expect(page.getByTestId('movie-showtimes').first()).toBeVisible();
});
