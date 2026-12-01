import { test, expect, type Page } from '@playwright/test'
import { login, registerAndOnboard } from './helpers/account'

async function openFeature(page: Page, target: string) {
  if (['cinema', 'bus', 'food'].includes(target)) {
    const section = page.locator('#landing-everyday')
    const names = { cinema: 'Vé xem phim', bus: 'Vé xe khách', food: 'Đồ uống' }
    await section.getByRole('button', { name: names[target as keyof typeof names], exact: true }).click()
    await section.getByRole('link').click()
  } else {
    const name = target === 'voice' ? 'Trò chuyện cùng MiMi' : target === 'accessibility' ? 'Mở chế độ trợ năng' : 'Mở MiMi'
    await page.getByRole('link', { name, exact: true }).first().click()
  }
}
for (const width of [1440, 390]) {
  test(`landing feature links require login and preserve the requested destination at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const target of ['home', 'voice', 'cinema', 'bus', 'food', 'accessibility']) {
      await page.goto('/#landing')
      await openFeature(page, target)
      await expect(page).toHaveURL(/#login$/)
      await expect(page.getByRole('textbox', { name: 'Số điện thoại', exact: true })).toBeVisible()
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mimi.demo.returnTo')!))).toBe(target)
    }
    await page.goto('/#landing')
    await page.getByRole('link', { name: 'Mở MiMi', exact: true }).last().click()
    await expect(page).toHaveURL(/#login$/)
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mimi.demo.returnTo')!))).toBe('home')
  })
  test(`signed-in visitors open landing destinations directly at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript(() => {
      localStorage.setItem('mimi.demo.signedIn', 'true')
      localStorage.setItem('mimi.demo.profile', JSON.stringify({ name: 'Minh Anh', phone: '0901234567', email: 'an@example.com', area: 'TP. Hồ Chí Minh', ready: true, addresses: [{ id: 'home', label: 'Nhà', detail: 'Quận 1', area: 'TP. Hồ Chí Minh' }], defaultAddressId: 'home', consent: { version: '2026-11-23', acceptedAt: '2026-11-23T00:00:00Z' } }))
    })
    for (const target of ['home', 'voice', 'cinema', 'bus', 'food', 'accessibility']) {
      await page.goto('/#landing')
      await openFeature(page, target)
      await expect(page).toHaveURL(new RegExp(`#${target}$`))
      await expect(page.locator('#landing-page')).toHaveCount(0)
      await expect(page.getByRole('textbox', { name: 'Số điện thoại', exact: true })).toHaveCount(0)
    }
  })
}

test('landing destination survives registration, onboarding, reload and returning sign-in', async ({ page }) => {
  await page.goto('/#landing')
  await openFeature(page, 'bus')
  await page.reload()
  await registerAndOnboard(page)
  await expect(page).toHaveURL(/#bus$/)
  await page.goto('/#profile')
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click()
  await page.getByRole('button', { name: 'Xác nhận đăng xuất', exact: true }).click()
  await openFeature(page, 'cinema')
  await page.reload()
  await login(page)
  await expect(page).toHaveURL(/#cinema$/)
  await expect(page.getByRole('button', { name: 'CGV', exact: true })).toBeVisible()
})
