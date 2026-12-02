import { test, expect, type Page } from '@playwright/test'
import { captureUi } from './helpers/captureUi'

test.beforeEach(async ({ page }) => {
  await page.route('**/partner-cinema/**', (route) => route.fulfill({ status: 503 }))
})

test.setTimeout(60000)
test.use({ timezoneId: 'Asia/Ho_Chi_Minh', deviceScaleFactor: 1 })
async function start(page: Page, service: string) {
  await page.addInitScript(() => {
    localStorage.setItem('mimi.demo.signedIn', 'true')
    localStorage.setItem(
      'mimi.demo.profile',
      JSON.stringify({
        name: 'Minh Anh',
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
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#voice')
  await page.getByRole('button', { name: new RegExp(service) }).click()
}
async function click(page: Page, name: string) {
  await page.mouse.move(0, 0)
  const button = page.getByRole('button', { name, exact: true })
  await button.waitFor({ state: 'visible', timeout: 5000 })
  await button.scrollIntoViewIfNeeded()
  await button.click()
}
async function capture(page: Page, label: string) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      [...document.images].map((i) => {
        i.loading = 'eager'
        return i.decode()
      }),
    )
  })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect(await page.evaluate(() => window.visualViewport?.scale ?? 1)).toBe(1)
  if (label === 'film-seats' && page.viewportSize()!.width >= 1000) {
    await expect(page.getByRole('button', { name: 'Chọn bắp nước', exact: true })).toBeInViewport({
      ratio: 1,
    })
    await expect(page.locator('button[data-kind="couple"]').last()).toBeInViewport({ ratio: 1 })
  }
  await captureUi(page, {
    path: `../artifacts/ui/calling-${label}-${page.viewportSize()!.width}.png`,
  })
}
for (const [width, height] of [
  [1280, 720],
  [390, 844],
  [320, 640],
]) {
  test(`Calling cinema navigation, empty catalog and payment recovery at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: width!, height: height! })
    await start(page, 'Đặt vé xem phim')
    await click(page, 'CGV')
    await page.getByRole('button', { name: /CGV Sư Vạn Hạnh/ }).click()
    await click(page, 'Chọn phim')
    await click(page, 'Sắp chiếu')
    await expect(page.getByRole('heading', { name: 'Chưa có phim sắp chiếu' })).toBeVisible()
    await capture(page, 'film-empty')
    await click(page, 'Xem phim đang chiếu')
    await click(page, 'Chọn phim Dune: Phần Hai')
    await click(page, 'Xem suất chiếu')
    await page.getByRole('button', { name: /Ngày mai/ }).click()
    await page.getByRole('button', { name: /20:30/ }).click()
    await click(page, 'Chọn ghế')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Bạn chạm vào ghế muốn chọn nhé.',
    )
    await page.locator('button[data-kind="vip"]:enabled').first().click()
    await capture(page, 'film-seats')
    await click(page, 'Quay lại bước trước')
    await expect(page.locator('[data-film-step=time]')).toBeVisible()
    await click(page, 'Chọn ghế')
    await expect(page.locator('button[data-kind][aria-pressed="true"]')).toHaveCount(1)
    await click(page, 'Chọn bắp nước')
    await click(page, 'Bỏ qua bắp nước')
    await click(page, 'Tiếp tục thanh toán')
    await click(page, 'Lưu lựa chọn')
    await expect(page).toHaveURL(/#voice$/)
    await expect(page.locator('[data-film-step=saved]')).toBeVisible()
    await capture(page, 'film-saved')
    await click(page, 'Đổi dịch vụ')
    await page.getByRole('button', { name: /Đặt vé xem phim/ }).click()
    await expect(page.locator('[data-film-step=branch]')).toBeVisible()
  })
  test(`Calling FUTA empty route, selection, saved outcome and new booking at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: width!, height: height! })
    await start(page, 'Vé xe khách')
    await page.getByLabel('Điểm đi', { exact: true }).selectOption('Đà Lạt')
    await page.getByLabel('Điểm đến', { exact: true }).selectOption('Cần Thơ')
    await click(page, 'Tìm chuyến')
    await expect(
      page.getByRole('heading', { name: 'Chưa có chuyến cho hành trình này' }),
    ).toBeVisible()
    await capture(page, 'bus-empty')
    await click(page, 'Đổi hành trình')
    await page.getByLabel('Điểm đi', { exact: true }).selectOption('TP. Hồ Chí Minh')
    await page.getByLabel('Điểm đến', { exact: true }).selectOption('Đà Lạt')
    await click(page, 'Tìm chuyến')
    await expect(page.getByRole('button', { name: 'Hết chỗ', exact: true })).toBeDisabled()
    await page.getByRole('button', { name: 'Chọn chuyến', exact: true }).first().click()
    await click(page, 'Chỗ A01')
    await capture(page, 'bus-seats')
    await click(page, 'Chọn điểm đón trả')
    await expect(page.getByRole('button', { name: 'Tiếp tục', exact: true })).toBeDisabled()
    await page.getByRole('button', { name: /Bến xe Miền Tây/ }).click()
    await page.getByRole('button', { name: /Bến xe liên tỉnh Đà Lạt/ }).click()
    await click(page, 'Tiếp tục')
    await click(page, 'Tiếp tục thanh toán')
    await click(page, 'Lưu lựa chọn')
    await expect(page).toHaveURL(/#voice$/)
    await expect(page.locator('[data-bus-step=saved]')).toBeVisible()
    await capture(page, 'bus-saved')
    await click(page, 'Tìm chuyến khác')
    await expect(page.locator('[data-bus-step=search]')).toBeVisible()
    await expect(page.getByLabel('Điểm đi', { exact: true })).toHaveValue('')
  })
  test(`Calling Highlands variants, modal, switching service and manual handoff at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: width!, height: height! })
    await start(page, 'Highlands Coffee')
    await click(page, 'Giao hàng')
    await page.getByLabel('Khu vực', { exact: true }).selectOption('other')
    await expect(page.getByRole('button', { name: 'Chọn món', exact: true })).toBeDisabled()
    await click(page, 'Chuyển sang nhận tại quán')
    await page.getByRole('button', { name: /Nguyễn Huệ/ }).click()
    await click(page, 'Chọn món')
    await click(page, 'Chọn Phin sữa đá')
    await page.getByLabel('Ít đá', { exact: true }).check()
    await page.getByLabel('Ghi chú món', { exact: true }).fill('Mang theo')
    await capture(page, 'highlands-customize')
    await click(page, 'Thêm vào giỏ')
    if (width! < 761) await click(page, 'Xem giỏ hàng')
    await click(page, 'Sửa món')
    await expect(page.getByLabel('Ít đá', { exact: true })).toBeChecked()
    await page.keyboard.press('Escape')
    if (width! < 761) await page.keyboard.press('Escape')
    await capture(page, 'highlands-menu')
    await click(page, 'Đổi dịch vụ')
    await page.getByRole('button', { name: /Vé xe khách/ }).click()
    await expect(page.locator('[data-bus-step=search]')).toBeVisible()
    await click(page, 'Đổi dịch vụ')
    await page.getByRole('button', { name: /Highlands Coffee/ }).click()
    if (width! < 761) await click(page, 'Xem giỏ hàng')
    await expect(page.getByText(/Mang theo/).filter({ visible: true })).toBeVisible()
    await click(page, 'Kiểm tra đơn')
    await capture(page, 'highlands-review')
    await click(page, 'Tự chọn dịch vụ')
    await expect(page).toHaveURL(/#highlands$/)
    await expect(page.locator('[data-food-step=review]')).toBeVisible()
    await click(page, 'Tiếp tục thanh toán')
    await click(page, 'Lưu đơn')
    await expect(page.locator('[data-food-step=saved]')).toBeVisible()
  })
}
