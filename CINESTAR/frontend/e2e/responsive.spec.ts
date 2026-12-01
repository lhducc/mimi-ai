import { expect, test } from '@playwright/test';

test('cinema page has no horizontal overflow on mobile and seat map scrolls inside its card', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 15_000 }); // first cold page load
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await page.locator('a[href^="/showtimes/"]:not([aria-disabled="true"])').first().click();
  await expect(page.getByRole('grid', { name: 'Sơ đồ ghế' })).toBeVisible();
  // body has overflow-x:hidden, so check that no element sticks out past the viewport instead of scrollWidth.
  const widest = await page.evaluate(() => Math.max(...[...document.querySelectorAll('main section, main aside')].map((e) => e.getBoundingClientRect().right)));
  expect(widest).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth) + 1);
});

test('mobile cinema selector opens in the menu, fits the screen and switches cinema', async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) >= 768, 'mobile menu only');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/cinemas');
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.locator('#mobile-menu').getByTestId('cinema-selector').click();
  const list = page.getByRole('listbox', { name: 'Danh sách rạp' });
  await expect(list).toBeVisible();
  const box = await list.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth) + 1);
  await page.screenshot({ path: '../docs/screenshots/cinema-selection/07-mobile-selector.png' });
  await page.getByRole('option', { name: /CINESTAR Riverside/ }).click();
  await expect(page.getByTestId('cinema-name')).toHaveText('CINESTAR Riverside');
  await expect(page.locator('#mobile-menu')).toHaveCount(0);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
