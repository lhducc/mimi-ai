import { captureUi } from './helpers/captureUi'
import { test, expect } from '@playwright/test'

test('Jollibee is a developing module and Highlands cannot order legacy Jollibee items', async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem('mimi.demo.cart', JSON.stringify({ burger: 2, combo: 1, coffee: 1 })),
  )
  await page.goto('/#home')
  await page.getByRole('button', { name: 'Jollibee Vietnam', exact: true }).click()
  await expect(page).toHaveURL(/#jollibee$/)
  await expect(page.getByText('Đang phát triển', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /Thêm / })).toHaveCount(0)
  await page.getByRole('button', { name: 'Vé xem phim', exact: true }).click()
  await expect(page).toHaveURL(/#cinema$/)
  await page.goto('/#jollibee')
  await page.getByRole('button', { name: 'Highlands Coffee', exact: true }).click()
  await expect(page).toHaveURL(/#highlands$/)
  await expect(page.getByRole('heading', { name: 'Highlands Coffee', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /Thêm Burger|Thêm Combo/ })).toHaveCount(0)
  await expect(page.getByText('1 × Phin sữa đá')).toBeVisible()
  await expect(page.locator('.receipt-total')).toContainText('39.000 ₫')
  await expect(page.locator('.cart-summary')).not.toContainText('burger')
  await page.goto('/#food')
  await expect(page.getByRole('heading', { name: 'Highlands Coffee', exact: true })).toBeVisible()
})

test('brand module routes render and remain usable on desktop/mobile', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    for (const route of ['home', 'jollibee', 'highlands']) {
      await page.goto('/#' + route)
      await page.evaluate(() => document.fonts.ready)
      await page.waitForFunction(() =>
        [...document.images]
          .filter((img) => {
            const r = img.getBoundingClientRect()
            return r.width > 0 && r.top < innerHeight && r.bottom > 0
          })
          .every((img) => img.complete && img.naturalWidth > 0),
      )
      await page.locator('img').evaluateAll(async (images) => {
        for (const image of images) image.loading = 'eager'
        await Promise.all(images.map((image) => image.decode()))
      })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
      await captureUi(page, { path: `../artifacts/ui/partner-${route}-${width}.png` })
      if (route === 'jollibee') {
        await page
          .getByRole('button', { name: 'Highlands Coffee', exact: true })
          .scrollIntoViewIfNeeded()
        await expect(
          page.getByRole('button', { name: 'Highlands Coffee', exact: true }),
        ).toBeInViewport({
          ratio: 1,
        })
        await expect(page.getByRole('button', { name: 'Vé xem phim', exact: true })).toBeInViewport(
          { ratio: 1 },
        )
        await captureUi(page, { path: `../artifacts/ui/partner-jollibee-actions-${width}.png` })
      }
    }
  }
})
