import { test, expect, type Page } from '@playwright/test'
import { captureUi } from './helpers/captureUi'
import { registerAndOnboard } from './helpers/account'
test.setTimeout(60000)
test.use({ timezoneId: 'Asia/Ho_Chi_Minh', deviceScaleFactor: 1 })
async function seed(page: Page) {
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
}
async function click(page: Page, name: string) {
  await page.mouse.move(0, 0)
  if (name === 'Xem giỏ hàng' && page.viewportSize()!.width > 760) {
    await page.getByRole('heading', { name: 'Giỏ Highlands', exact: true }).scrollIntoViewIfNeeded()
    return
  }
  const b = page.getByRole('button', { name, exact: true })
  await b.scrollIntoViewIfNeeded()
  await b.click()
}
async function capture(page: Page, label: string, fit = true) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((i) => i.decode()))
  })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect(await page.evaluate(() => window.visualViewport?.scale ?? 1)).toBe(1)
  if (page.viewportSize()!.width > 1050 && fit) {
    const main = await page
      .locator('#main-content')
      .evaluate((e) => ({ content: e.scrollHeight, viewport: e.clientHeight }))
    expect(main.content, label).toBeLessThanOrEqual(main.viewport + 2)
  }
  await captureUi(page, {
    path: `../artifacts/ui/highlands-v2-${label}-${page.viewportSize()!.width}.png`,
  })
}
async function receive(page: Page, delivery = false) {
  await page.goto('/#highlands')
  if (delivery) await click(page, 'Giao hàng')
  await page.getByRole('button', { name: /Nguyễn Huệ/ }).click()
  await click(page, 'Chọn món')
}
async function addCoffee(page: Page) {
  await click(page, 'Chọn Phin sữa đá')
  await click(page, 'Thêm vào giỏ')
}
for (const [width, height, delivery] of [
  [1440, 900, false],
  [1366, 768, true],
  [1280, 720, false],
  [390, 844, true],
  [320, 640, false],
] as const) {
  test(`Highlands complete ${delivery ? 'delivery' : 'pickup'} flow and distinct variants at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height })
    await seed(page)
    await page.goto('/#highlands')
    if (delivery) await click(page, 'Giao hàng')
    await page.getByRole('button', { name: /Nguyễn Huệ/ }).click()
    await capture(page, 'receive')
    await click(page, 'Chọn món')
    await capture(page, 'menu')
    await click(page, 'Chọn Phin sữa đá')
    await capture(page, 'customize')
    await click(page, 'Thêm vào giỏ')
    await click(page, 'Chọn Phin sữa đá')
    await page.locator('input[name=size][value=L]').check()
    await page.getByLabel('Ít đá', { exact: true }).check()
    await click(page, 'Tăng số lượng')
    await click(page, 'Thêm vào giỏ')
    await click(page, 'Xem giỏ hàng')
    await expect(
      page
        .locator('[data-food-step=menu] article:visible')
        .filter({ has: page.getByRole('button', { name: 'Sửa món', exact: true }) }),
    ).toHaveCount(2)
    await expect(
      page.getByText('129.000 ₫', { exact: true }).filter({ visible: true }).last(),
    ).toBeVisible()
    await capture(page, 'cart')
    await click(page, 'Kiểm tra đơn')
    await page.getByLabel('Số điện thoại nhận món', { exact: true }).fill('1')
    await click(page, 'Tiếp tục thanh toán')
    await expect(page.getByLabel('Số điện thoại nhận món', { exact: true })).toBeFocused()
    await page.getByLabel('Số điện thoại nhận món', { exact: true }).fill('0901234567')
    await capture(page, 'review')
    await expect(
      page
        .locator('[data-food-step=review] dl > div')
        .last()
        .getByText(delivery ? '144.000 ₫' : '129.000 ₫', { exact: true }),
    ).toBeVisible()
    await click(page, 'Tiếp tục thanh toán')
    await capture(page, 'payment')
    await page.reload()
    await expect(page.locator('[data-food-step=review]')).toBeVisible()
    await click(page, 'Tiếp tục thanh toán')
    await expect(page.getByRole('button', { name: 'Thử thất bại' })).toHaveCount(0)
    await click(page, 'Kiểm tra lại đơn')
    await click(page, 'Tiếp tục thanh toán')
    await click(page, 'Lưu đơn')
    await capture(page, 'saved', false)
    await expect(page.getByText('Đã lưu lựa chọn. Đơn chưa gửi đến Highlands.')).toBeVisible()
    await click(page, 'Xem trong Ví tiện ích')
    await expect(page.getByRole('article')).toHaveCount(1)
    await expect(
      page.getByRole('article').getByText(/Phin sữa đá.*M.*Phin sữa đá.*L/),
    ).toBeVisible()
    await page.goto('/#highlands')
    await expect(page.locator('[data-food-step=receive]')).toBeVisible()
    await page.getByRole('button', { name: /Nguyễn Huệ/ }).click()
    await click(page, 'Chọn món')
    await expect(page.getByRole('button', { name: 'Xem giỏ hàng', exact: true })).toBeDisabled()
  })
}
test('store changes preserve variants and prevent ordering unavailable items', async ({ page }) => {
  await seed(page)
  await receive(page)
  await click(page, 'Chọn Bạc xỉu đá')
  await click(page, 'Thêm vào giỏ')
  await click(page, 'Quay lại bước Nhận món')
  await page.getByRole('button', { name: /Sala/ }).click()
  await click(page, 'Chọn món')
  await expect(page.getByRole('button', { name: 'Chọn Bạc xỉu đá', exact: true })).toBeDisabled()
  await click(page, 'Xem giỏ hàng')
  await expect(page.getByText('Món không còn phục vụ ở cửa hàng này.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Kiểm tra đơn', exact: true })).toBeDisabled()
  await click(page, 'Xóa món')
  await expect(page.getByRole('button', { name: 'Xem giỏ hàng', exact: true })).toBeDisabled()
  await capture(page, 'empty-cart')
  await click(page, 'Quay lại bước Nhận món')
  await click(page, 'Giao hàng')
  await page.getByLabel('Khu vực', { exact: true }).selectOption('other')
  await expect(page.getByRole('button', { name: 'Chọn món', exact: true })).toBeDisabled()
  await capture(page, 'unsupported-area')
  await click(page, 'Chuyển sang nhận tại quán')
  await expect(page.getByRole('button', { name: 'Chọn món', exact: true })).toBeEnabled()
})
test('guest login preserves customized cart and contact, Calling shares the draft', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await receive(page)
  await addCoffee(page)
  await click(page, 'Xem giỏ hàng')
  await click(page, 'Kiểm tra đơn')
  await expect(page.getByLabel('Tên người nhận', { exact: true })).toHaveCount(0)
  await capture(page, 'guest-review')
  await click(page, 'Đăng nhập để tiếp tục')
  await registerAndOnboard(page)
  await expect(page.locator('[data-food-step=review]')).toBeVisible()
  await expect(page.getByLabel('Tên người nhận', { exact: true })).toHaveValue('An')
  await page.getByLabel('Tên người nhận', { exact: true }).fill('Người nhận khác')
  await page.goto('/#voice')
  await page.getByRole('button', { name: /Highlands Coffee/ }).click()
  await expect(page.locator('[data-food-step=review]')).toBeVisible()
  await expect(page.getByLabel('Tên người nhận', { exact: true })).toHaveValue('Người nhận khác')
  await capture(page, 'calling-review', false)
})
test('identical configurations merge, editing to another configuration preserves notes', async ({
  page,
}) => {
  await seed(page)
  await receive(page)
  await addCoffee(page)
  await addCoffee(page)
  await click(page, 'Xem giỏ hàng')
  await expect(page.getByRole('button', { name: 'Sửa món', exact: true })).toHaveCount(1)
  await expect(page.locator('[data-food-step=menu] output:visible')).toHaveText('2')
  await click(page, 'Sửa món')
  await page.getByLabel('Ghi chú món', { exact: true }).fill('Để riêng')
  await click(page, 'Lưu thay đổi')
  await expect(page.getByText(/Để riêng/)).toBeVisible()
  await page.reload()
  await expect(page.getByText(/Để riêng/)).toBeVisible()
})

for (const width of [1280, 390]) {
  test(`Highlands stage back and modal dismissal preserve context at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 })
    await seed(page)
    await receive(page)
    const choose = page.getByRole('button', { name: 'Chọn Phin sữa đá', exact: true })
    await choose.click()
    await expect(page.getByRole('dialog', { name: 'Tùy chỉnh món' })).toBeVisible()
    await page.getByLabel('Ghi chú món', { exact: true }).fill('Không lưu thử')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(choose).toBeFocused()
    await expect(page.locator('[data-food-step=menu]')).toBeVisible()
    await choose.click()
    await expect(page.getByLabel('Ghi chú món', { exact: true })).toHaveValue('')
    await click(page, 'Thêm vào giỏ')
    await click(page, 'Xem giỏ hàng')
    if (width < 761) {
      await expect(page.getByRole('dialog', { name: 'Giỏ Highlands' })).toBeVisible()
      await click(page, 'Sửa món')
      await page.getByLabel('Ghi chú món', { exact: true }).fill('Mang theo')
      await click(page, 'Lưu thay đổi')
      await expect(page.getByRole('dialog', { name: 'Giỏ Highlands' })).toBeVisible()
      await expect(page.getByRole('dialog').getByText(/Mang theo/)).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('button', { name: 'Xem giỏ hàng', exact: true })).toBeFocused()
    }
    await click(page, 'Quay lại bước trước')
    await expect(page.locator('[data-food-step=receive]')).toBeVisible()
    await click(page, 'Chọn món')
    await click(page, 'Xem giỏ hàng')
    await click(page, 'Kiểm tra đơn')
    await click(page, 'Quay lại bước trước')
    await expect(page.locator('[data-food-step=menu]')).toBeVisible()
    await expect(choose).toBeVisible()
  })
}
