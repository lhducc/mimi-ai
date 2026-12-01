import { test, expect } from '@playwright/test'
import { captureUi } from './helpers/captureUi'

test('app routes keep lower content reachable across desktop, tablet and small mobile', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    localStorage.setItem('mimi.demo.signedIn', 'true')
    localStorage.setItem(
      'mimi.demo.profile',
      JSON.stringify({
        name: 'Nguyễn Hoàng Minh Anh',
        phone: '0901234567',
        email: 'minhanh@example.com',
        area: 'TP. Hồ Chí Minh',
        ready: true,
        addresses: [
          { id: 'home', label: 'Nhà', detail: 'Địa chỉ thử nghiệm', area: 'TP. Hồ Chí Minh' },
        ],
        defaultAddressId: 'home',
        consent: { version: '2026-11-23', acceptedAt: '2026-11-23T00:00:00Z' },
      }),
    )
    localStorage.setItem(
      'mimi.demo.booking',
      JSON.stringify({
        movieId: 'dune',
        theater: 'Cinestar Quốc Thanh',
        time: '20:30',
        seats: ['D4', 'D5'],
      }),
    )
  })
  for (const [width, height] of [
    [1366, 768],
    [1280, 720],
    [1024, 768],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    for (const route of [
      'home',
      'cinema',
      'bus',
      'highlands',
      'jollibee',
      'voice',
      'seats',
      'checkout',
      'tickets',
      'history',
      'profile',
    ]) {
      await page.goto(`/#${route}`)
      await page.locator('#main-content').waitFor()
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all(
          [...document.images].map(async (img) => {
            img.loading = 'eager'
            await img.decode()
          }),
        )
      })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
      await captureUi(page, { path: `../artifacts/ui/review-${route}-${width}.png` })
      if (route === 'seats' && width! >= 1024) {
        const movie = (await page.locator('.selected-movie').boundingBox())!
        const assist = (await page.locator('.assistant-seat').boundingBox())!
        const summary = (await page.locator('.checkout-summary').boundingBox())!
        expect(assist.x).toBeCloseTo(movie.x, 0)
        expect(assist.width).toBeCloseTo(movie.width, 0)
        expect(assist.y - movie.y - movie.height).toBeCloseTo(18, 0)
        expect(summary.y - assist.y - assist.height).toBeCloseTo(18, 0)
        await expect(page.getByRole('button', { name: 'Tiếp tục thanh toán' })).toBeInViewport({
          ratio: 1,
        })
      }
      const main = page.locator('#main-content')
      if (route !== 'voice') {
        await main.evaluate((element) => {
          element.scrollTop = element.scrollHeight
        })
        const lastAction = main.getByRole('button').last()
        await lastAction.scrollIntoViewIfNeeded()
        await expect(lastAction).toBeInViewport({ ratio: 0.99 })
      }
    }
  }
})

test('direct Highlands keeps the cart review action visible on desktop', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [1280, 720],
    [1024, 768],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.goto('/#highlands')
    await page.evaluate(() => localStorage.removeItem('mimi.demo.cart'))
    await page.reload()
    await page.getByRole('button', { name: 'Thêm Phin sữa đá', exact: true }).click()
    await page.getByRole('button', { name: 'Thêm Bạc xỉu đá', exact: true }).click()
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map((img) => img.decode()))
    })
    const review = page.getByRole('button', { name: 'Kiểm tra đơn', exact: true })
    if (width! > 1100) await expect(review).toBeInViewport({ ratio: 1 })
    else await review.scrollIntoViewIfNeeded()
    await expect(review).toBeInViewport({ ratio: 1 })
    await captureUi(page, { path: `../artifacts/ui/review-highlands-cart-${width}.png` })
    await page
      .getByRole('button', { name: 'Thêm Phin sữa đá', exact: true })
      .scrollIntoViewIfNeeded()
    await expect(
      page.getByRole('button', { name: 'Thêm Phin sữa đá', exact: true }),
    ).toBeInViewport({ ratio: 1 })
  }
})
