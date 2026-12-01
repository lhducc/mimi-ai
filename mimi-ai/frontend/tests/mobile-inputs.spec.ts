import { captureUi } from './helpers/captureUi'
import { test, expect } from '@playwright/test'

test.use({ hasTouch: true })

test('mobile form controls keep the iOS focus-zoom threshold and user zoom stays enabled', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    localStorage.setItem('mimi.demo.signedIn', 'true')
    localStorage.setItem('mimi.demo.cart', JSON.stringify({ coffee: 1 }))
    localStorage.setItem(
      'mimi.demo.profile',
      JSON.stringify({
        name: 'An',
        phone: '0901234567',
        email: 'an@example.com',
        area: 'TP. Hồ Chí Minh',
        ready: true,
        addresses: [{ id: 'home', label: 'Nhà', detail: 'Đường mẫu', area: 'TP. Hồ Chí Minh' }],
        defaultAddressId: 'home',
        consent: { version: '2026-11-23', acceptedAt: '2026-11-23T00:00:00Z' },
      }),
    )
    localStorage.setItem(
      'mimi.demo.booking',
      JSON.stringify({
        movieId: 'dune',
        theater: 'Cinestar Quốc Thanh',
        time: '19:15',
        seats: ['D5', 'D6'],
      }),
    )
  })
  for (const width of [390, 320, 1024]) {
    await page.setViewportSize({ width, height: 844 })
    for (const route of ['voice', 'highlands', 'bus', 'profile', 'login']) {
      await page.goto('/#' + route)
      await page.evaluate(() => document.fonts.ready)
      if (route === 'highlands')
        await page.getByRole('button', { name: 'Giao hàng', exact: true }).click()
      if (route === 'voice')
        await page.getByRole('button', { name: 'Nhập yêu cầu', exact: true }).click()
      if (route === 'profile')
        await page.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click()
      const inputs = page.locator(
        'input:not([type=checkbox]):not([type=radio]):not([type=range]):visible, textarea:visible, select:visible',
      )
      expect(await inputs.count(), route).toBeGreaterThan(0)
      for (const control of await inputs.all()) {
        expect(
          await control.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
          route + ' ' + width,
        ).toBeGreaterThanOrEqual(16)
      }
      await inputs.first().focus()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
      if (route === 'voice') {
        await page.evaluate(async () => {
          await Promise.all(
            [...document.images]
              .filter((img) => {
                const r = img.getBoundingClientRect()
                return r.width > 0 && r.top < innerHeight && r.bottom > 0
              })
              .map((img) => img.decode()),
          )
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          )
        })
        await captureUi(page, { path: `../artifacts/ui/mobile-input-focus-${width}.png` })
      }
    }
  }
  const viewport = await page.locator('meta[name=viewport]').getAttribute('content')
  expect(viewport).not.toMatch(/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?:\D|$)/)
})
