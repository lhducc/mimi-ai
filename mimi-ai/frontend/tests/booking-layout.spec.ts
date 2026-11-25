import { captureUi } from './helpers/captureUi'
import { test, expect } from '@playwright/test'

test('booking layouts keep the map readable, forms unobstructed and waiting actions visible', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.evaluate(() => {
    localStorage.setItem('mimi.demo.signedIn', 'true')
    localStorage.setItem(
      'mimi.demo.profile',
      JSON.stringify({
        name: 'An',
        phone: '0901234567',
        email: 'an@example.com',
        area: 'TP. Hồ Chí Minh',
        addresses: [
          { id: 'home', label: 'Nhà', detail: 'Đường thử nghiệm', area: 'TP. Hồ Chí Minh' },
        ],
        defaultAddressId: 'home',
        consent: { version: '2026-11-23', acceptedAt: '2026-11-23T00:00:00Z' },
        ready: true,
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
  await page.reload()
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.goto('/#seats')
    const seat = page.getByRole('button', { name: 'Ghế D4', exact: true })
    await expect(seat).toHaveText('4')
    const bounds = await seat.boundingBox()
    expect(bounds!.width).toBeGreaterThanOrEqual(28)
    expect(bounds!.width).toBeLessThanOrEqual(50)
    expect(
      await page
        .locator('.checkout-summary')
        .evaluate((element) => getComputedStyle(element).position),
    ).toBe('static')
    await captureUi(page, { path: `../artifacts/ui/booking-seats-${width}.png` })
    await page.goto('/#checkout')
    const action = page.getByRole('button', { name: 'Tiếp tục' })
    expect(await action.evaluate((element) => getComputedStyle(element).position)).toBe('static')
    await page.getByLabel('Số điện thoại').scrollIntoViewIfNeeded()
    await expect(page.getByLabel('Số điện thoại')).toBeInViewport({ ratio: 1 })
    await captureUi(page, { path: `../artifacts/ui/booking-review-${width}.png` })
    await action.click()
    await expect(page.getByRole('heading', { name: 'Chờ bạn xác nhận' })).toBeVisible()
    if (height! >= 768) {
      await expect(page.getByRole('button', { name: 'Hết hạn', exact: true })).toBeInViewport({
        ratio: 1,
      })
    }
    await captureUi(page, { path: `../artifacts/ui/booking-waiting-${width}.png` })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    // Leave checkout so the next viewport starts with its own review state.
    await page.goto('/#home')
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#checkout')
  await page.getByRole('button', { name: 'Tiếp tục' }).click()
  await page.getByRole('button', { name: 'Lưu lựa chọn' }).click()
  await page.getByRole('button', { name: 'Xem lựa chọn đã lưu' }).click()
  await expect(page.getByRole('article').getByText('Chưa phát hành vé vào rạp.')).toBeVisible()
  await page.getByRole('button', { name: 'Xem chi tiết' }).click()
  await expect(page.getByText('Mã lựa chọn', { exact: true })).toBeVisible()
  await captureUi(page, { path: '../artifacts/ui/booking-ticket-desktop.png' })
  await page.setViewportSize({ width: 390, height: 844 })
  await captureUi(page, { path: '../artifacts/ui/booking-ticket-mobile.png' })
})
