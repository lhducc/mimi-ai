import { test, expect } from '@playwright/test'
import { registerAndOnboard } from './helpers/account'
import { captureUi } from './helpers/captureUi'

test('account privacy actions stay side by side on narrow screens', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#login')
  await registerAndOnboard(page)
  await page.goto('/#profile')
  await page.getByRole('button', { name: 'Đóng thông báo' }).click()
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((image) => image.decode()))
  })
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    const policy = page.getByRole('button', { name: 'Chính sách dữ liệu', exact: true })
    const remove = page.getByRole('button', { name: 'Xóa tài khoản / rút đồng ý', exact: true })
    await remove.scrollIntoViewIfNeeded()
    const a = (await policy.boundingBox())!
    const b = (await remove.boundingBox())!
    expect(Math.abs(a.y + a.height / 2 - b.y - b.height / 2)).toBeLessThan(1)
    expect(a.x + a.width).toBeLessThanOrEqual(b.x)
    await captureUi(page, { path: `../artifacts/ui/pwa-privacy-row-${width}.png` })
  }
})

test('call icons and transcript count fit, and composer follows the visible viewport', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/#voice')
    await page.reload()
    const icons = page.getByRole('complementary', { name: 'Trạng thái MiMi' }).locator('button svg')
    for (const icon of await icons.all()) {
      const box = (await icon.boundingBox())!
      expect(box.width).toBeGreaterThanOrEqual(20)
      expect(box.height).toBeGreaterThanOrEqual(20)
    }
    const history = page.getByRole('button', { name: /Xem nội dung trao đổi \(/ })
    // Stress a three-digit counter without making dozens of identical demo requests.
    await history
      .locator(':scope > span:visible')
      .last()
      .evaluate((el) => {
        el.textContent = '(999)'
      })
    expect(await history.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    const spans = await history.locator(':scope > span:visible').evaluateAll((elements) =>
      elements.map((el) => {
        const r = el.getBoundingClientRect()
        return { middle: r.y + r.height / 2, lines: getComputedStyle(el).whiteSpace }
      }),
    )
    expect(Math.abs(spans[0]!.middle - spans[1]!.middle)).toBeLessThan(1)
    expect(spans.every((s) => s.lines === 'nowrap')).toBe(true)
    await captureUi(page, { path: `../artifacts/ui/pwa-voice-count-${width}.png` })
    await page.getByRole('button', { name: /Đặt vé xem phim/ }).click()
    await page.getByRole('button', { name: /Quốc Thanh/ }).click()
    await page.getByRole('button', { name: 'Chọn phim Dune: Phần Hai', exact: true }).click()
    await page.getByRole('button', { name: 'Chọn suất 20:30', exact: true }).click()
    await expect(page.getByLabel('Số người')).toBeVisible()
    await page.getByRole('button', { name: 'Nhập yêu cầu', exact: true }).click()
    await expect(page.getByLabel('Nhắn cho MiMi')).toBeFocused()
    await page.evaluate(() => {
      Object.defineProperty(window.visualViewport!, 'height', { configurable: true, value: 420 })
      window.visualViewport!.dispatchEvent(new Event('resize'))
    })
    await expect(page.locator('.app-shell')).toHaveAttribute('data-keyboard-open', 'true')
    const input = (await page.getByLabel('Nhắn cho MiMi').boundingBox())!
    const send = (await page
      .getByRole('button', { name: 'Gửi yêu cầu', exact: true })
      .boundingBox())!
    expect(input.y).toBeGreaterThanOrEqual(0)
    expect(input.y + input.height).toBeLessThanOrEqual(420)
    expect(send.y + send.height).toBeLessThanOrEqual(420)
    await expect(page.getByRole('navigation', { name: 'Điều hướng điện thoại' })).toBeHidden()
    await captureUi(page, { path: `../artifacts/ui/pwa-keyboard-viewport-${width}.png` })
    await page.evaluate(() => {
      Reflect.deleteProperty(window.visualViewport!, 'height')
      window.visualViewport!.dispatchEvent(new Event('resize'))
    })
    await expect(page.getByRole('navigation', { name: 'Điều hướng điện thoại' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: 'Nhập yêu cầu', exact: true })).toBeFocused()
  }
})
