import { expect, test } from '@playwright/test';
import { mockTiles } from './geo-mocks';

/** Screenshots at the 7 required viewports + a horizontal-overflow check on key customer pages. */
const VIEWPORTS = [[1920, 1080], [1440, 900], [1366, 768], [1024, 768], [768, 1024], [390, 844], [360, 800]] as const;
const PAGES = [['home', '/'], ['movies', '/movies/now-showing'], ['cinemas', '/cinemas'], ['booking', '/booking/showtime?flow=movie'], ['promotions', '/promotions']] as const;

for (const [w, h] of VIEWPORTS) {
  test(`layout ${w}x${h}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await mockTiles(page);
    await page.setViewportSize({ width: w, height: h });
    for (const [name, url] of PAGES) {
      await page.goto(url);
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${name} overflows horizontally at ${w}px`).toBeLessThanOrEqual(1);
      await page.screenshot({ path: `../docs/screenshots/${w}x${h}-${name}.png` });
    }
  });
}
