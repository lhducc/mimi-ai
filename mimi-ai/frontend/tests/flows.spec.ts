import { captureUi } from './helpers/captureUi'
import { test, expect } from '@playwright/test'

// Full booking/cart/authentication coverage lives in booking-v2, highlands-v2 and calling-booking.
test('mobile and desktop routes fit without horizontal document overflow', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    for (const route of [
      'home',
      'cinema',
      'bus',
      'food',
      'voice',
      'profile',
      'tickets',
      'history',
      'login',
    ]) {
      await page.goto(`/#${route}`)
      await page
        .locator(
          route === 'voice'
            ? '[aria-label="Không gian tác vụ với MiMi"]'
            : 'h1:visible, h2:visible',
        )
        .first()
        .waitFor()
      if (width === 390 && route === 'home')
        await captureUi(page, { path: '../artifacts/ui/home-mobile-viewport.png' })
      if (width === 1440 && route === 'home')
        await captureUi(page, { path: '../artifacts/ui/home-desktop-viewport.png' })
      await expect(page.locator('body')).not.toContainText(/\bdemo\b|mô phỏng|Menu mẫu|Thử thất bại|Thử hết hạn|Thử bước:/i)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        `${route} at ${width}px`,
      ).toBe(true)
    }
  }
})

test('local assets load and the keyboard reaches the skip link', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`)
  })
  await page.goto('/#home')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Đến nội dung chính' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main-content')).toBeFocused()
  await expect(page).not.toHaveURL(/#main-content$/)
  await page.locator('.movie-card img').last().scrollIntoViewIfNeeded()
  await page.waitForFunction(() =>
    [...document.images]
      .filter((image) => image.getBoundingClientRect().width > 0)
      .every((image) => image.complete && image.naturalWidth > 0),
  )
  expect(errors).toEqual([])
})
