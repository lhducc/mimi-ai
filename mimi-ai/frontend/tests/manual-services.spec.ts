import { test, expect } from '@playwright/test'
import { captureUi } from './helpers/captureUi'

test('manual services offer an explicit way home and keep primary actions reachable', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [width, height] of [
    [1917, 913],
    [1366, 768],
    [1280, 720],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    for (const route of ['bus', 'cinema', 'highlands']) {
      await page.goto(`/#${route}`)
      const back = page.getByRole('button', { name: 'Về trang chủ', exact: true })
      await expect(back).toBeInViewport({ ratio: 1 })
      if (width! > 1050) {
        const assistant = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
        await expect(assistant).toBeInViewport({ ratio: 1 })
        const main = (await page.locator('#main-content').boundingBox())!
        const card = (await assistant.boundingBox())!
        expect(card.x).toBeGreaterThanOrEqual(main.x + main.width)
      }
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all(
          [...document.images].map(async (img) => {
            img.loading = 'eager'
            await img.decode()
          }),
        )
      })
      if (route === 'bus' && width! >= 1280)
        await expect(page.getByRole('button', { name: 'Tìm chuyến', exact: true })).toBeInViewport({
          ratio: 1,
        })
      await captureUi(page, { path: `../artifacts/ui/manual-${route}-${width}.png` })
      await back.click()
      await expect(page).toHaveURL(/#home$/)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
    }
  }
})

test('bus back follows the previous step and keeps the route and selected seats', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#bus')
  await page.getByLabel('Điểm đi', { exact: true }).selectOption('TP. Hồ Chí Minh')
  await page.getByLabel('Điểm đến', { exact: true }).selectOption('Đà Lạt')
  await page.getByRole('button', { name: 'Tìm chuyến', exact: true }).click()
  await page.getByRole('button', { name: 'Chọn chuyến', exact: true }).first().click()
  await page.getByRole('button', { name: 'Chỗ A01', exact: true }).click()
  await page.getByRole('button', { name: 'Chọn điểm đón trả', exact: true }).click()
  await page.getByRole('button', { name: 'Quay lại bước trước', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Chỗ A01', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Quay lại bước trước', exact: true }).click()
  await expect(page.locator('[data-bus-step="trips"]')).toBeVisible()
  await page.getByRole('button', { name: 'Quay lại bước trước', exact: true }).click()
  await expect(page.getByLabel('Điểm đến', { exact: true })).toHaveValue('Đà Lạt')
})

test('Highlands back from review preserves the cart', async ({ page }) => {
  await page.goto('/#highlands')
  await page.getByRole('button', { name: /Nguyễn Huệ/ }).click()
  await page.getByRole('button', { name: 'Chọn món', exact: true }).click()
  await page.getByRole('button', { name: 'Chọn Phin sữa đá', exact: true }).click()
  await page.getByRole('button', { name: 'Thêm vào giỏ', exact: true }).click()
  await page.getByRole('button', { name: 'Kiểm tra đơn', exact: true }).click()
  await page.getByRole('button', { name: 'Quay lại bước trước', exact: true }).click()
  await expect(page.locator('[data-food-step="menu"]')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Giỏ Highlands', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Kiểm tra đơn', exact: true })).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mimi.demo.highlandsFlow.v2')!).lines[0].quantity)).toBe(1)
})
