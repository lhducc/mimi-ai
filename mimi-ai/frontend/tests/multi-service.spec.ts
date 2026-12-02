import { test, expect, type Page } from '@playwright/test'
import { registerAndOnboard } from './helpers/account'
import { captureUi } from './helpers/captureUi'

test('Calling service choices fit desktop and remain reachable on small screens', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [width, height] of [
    [1905, 925],
    [1440, 900],
    [1366, 768],
    [1280, 720],
    [1024, 768],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.goto('/#voice')
    await page.reload()
    await settled(page)
    const workspace = page.getByRole('region', { name: 'Không gian tác vụ với MiMi' })
    const choices = workspace.getByRole('button')
    await expect(choices).toHaveCount(4)
    const comingSoon = workspace.getByRole('button', { name: /Jollibee.*Sắp ra mắt/ })
    await expect(comingSoon).toBeDisabled()
    await expect(comingSoon).toContainText('Chưa hỗ trợ đặt món')
    if (width! >= 1024) {
      for (const choice of await choices.all()) await expect(choice).toBeInViewport({ ratio: 1 })
      const bounds = (await workspace.boundingBox())!
      const dock = (await page
        .getByRole('button', { name: 'Nhập yêu cầu', exact: true })
        .boundingBox())!
      expect(bounds.y + bounds.height).toBeLessThanOrEqual(dock.y)
    }
    await captureUi(page, { path: `../artifacts/ui/calling-services-fit-${width}.png` })
    if (width! < 1024) {
      await comingSoon.scrollIntoViewIfNeeded()
      await expect(comingSoon).toBeInViewport({ ratio: 1 })
      await captureUi(page, { path: `../artifacts/ui/calling-services-end-${width}.png` })
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

test('Calling shares current bus and Highlands flows without duplicate introductions', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.goto('/#voice')
    await page.reload()
    await page.getByRole('button', { name: /Vé xe khách.*Chọn hành trình/ }).click()
    await expect(page.getByRole('button', { name: 'Đổi dịch vụ', exact: true })).toBeVisible()
    await expect(page.getByRole('combobox', { name: 'Điểm đi', exact: true })).toBeVisible()
    await expect(page.getByLabel('Số hành khách')).toHaveCount(0) // Fixture v2 derives count from seats.
    await settled(page)
    await captureUi(page, { path: `../artifacts/ui/calling-bus-compact-${width}.png` })
    await page.getByRole('button', { name: 'Đổi dịch vụ', exact: true }).click()
    await page.getByRole('button', { name: /Highlands Coffee.*Chọn món/ }).click()
    await page.getByRole('button', { name: /Nguyễn Huệ/ }).click()
    await click(page, 'Chọn món')
    await expect(page.locator('[data-food-step=menu]')).toBeVisible()
    await click(page, 'Chọn Phin sữa đá')
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await settled(page)
    await captureUi(page, { path: `../artifacts/ui/calling-highlands-compact-${width}.png` })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

async function click(page: Page, name: string) {
  const button = page.getByRole('button', { name, exact: true })
  await button.scrollIntoViewIfNeeded()
  await button.click()
}
async function busReview(page: Page, seats = ['A01', 'A02']) {
  await page.getByRole('combobox', { name: 'Điểm đi', exact: true }).selectOption('TP. Hồ Chí Minh')
  await page.getByRole('combobox', { name: 'Điểm đến', exact: true }).selectOption('Đà Lạt')
  await click(page, 'Tìm chuyến')
  await page.getByRole('button', { name: 'Chọn chuyến', exact: true }).first().click()
  for (const seat of seats) await click(page, `Chỗ ${seat}`)
  await click(page, 'Chọn điểm đón trả')
  await page.getByRole('button', { name: /Bến xe Miền Tây/ }).click()
  await page.getByRole('button', { name: /Bến xe liên tỉnh Đà Lạt/ }).click()
  await click(page, 'Tiếp tục')
}

async function account(page: Page) {
  await page.goto('/#login')
  await registerAndOnboard(page)
  await page.getByRole('button', { name: 'Đóng thông báo' }).click()
}
async function settled(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      [...document.images].map(async (img) => {
        img.loading = 'eager'
        await img.decode()
      }),
    )
  })
}

for (const width of [1440, 390, 320]) {
  test(`bus, wallet and inline schedule work at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await account(page)
    await page.goto('/#tickets')
    await expect(page.getByRole('heading', { name: 'Ví đang chờ kế hoạch đầu tiên' })).toBeVisible()
    await page.goto('/#bus')
    await busReview(page)
    await page.getByLabel('Số điện thoại nhận vé').fill('1')
    await click(page, 'Tiếp tục thanh toán')
    await expect(page.getByLabel('Số điện thoại nhận vé')).toBeFocused()
    await page.getByLabel('Số điện thoại nhận vé').fill('0901234567')
    await settled(page)
    await captureUi(page, { path: `../artifacts/ui/bus-review-${width}.png` })
    await click(page, 'Tiếp tục thanh toán')
    await click(page, 'Lưu lựa chọn')
    await expect(page.locator('[data-bus-step=saved]')).toBeVisible()
    await click(page, 'Xem trong Ví tiện ích')
    await page.getByRole('button', { name: /^Vé xe \(/ }).click()
    await click(page, 'Xem chi tiết')
    await expect(
      page
        .getByRole('article')
        .getByText(/Chỗ A01, A02/)
        .first(),
    ).toBeVisible()
    await expect(page.getByText('580.000 ₫').first()).toBeVisible()
    await page.reload()
    await expect(page.getByRole('heading', { name: 'TP. Hồ Chí Minh → Đà Lạt' })).toBeVisible()
    await page.locator(width <= 1050 ? '.bottom-nav .bottom-voice' : '.companion-call').click()
    if (width > 1050) {
      const panel = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
      await panel.getByLabel('Yêu cầu cho trợ lý').fill('Lịch trình sắp tới của tôi')
      await panel.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
      await expect(panel.getByRole('status')).toContainText('A01, A02')
      await expect(page).toHaveURL(/#tickets$/)
    } else {
      await expect(page).toHaveURL(/#voice$/)
      await click(page, 'Nhập yêu cầu')
      await page.getByLabel('Nhắn cho MiMi').fill('Lịch trình sắp tới của tôi')
      await click(page, 'Gửi yêu cầu')
      await expect(page.getByRole('complementary', { name: 'Trạng thái MiMi' })).toContainText(
        'A01, A02',
      )
    }
    await settled(page)
    await captureUi(page, { path: `../artifacts/ui/assistant-schedule-${width}.png` })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}

test('Highlands in Calling saves delivery review without manual status controls', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await account(page)
  await page.goto('/#voice')
  await expect(page.getByRole('button', { name: /Jollibee.*Sắp ra mắt/ })).toBeDisabled()
  await page.getByRole('button', { name: /Highlands Coffee.*Chọn món/ }).click()
  await click(page, 'Giao hàng')
  await page.getByRole('button', { name: /Nguyễn Huệ/ }).click()
  await page.getByLabel('Địa chỉ nhận món', { exact: true }).fill('')
  await expect(page.getByRole('button', { name: 'Chọn món', exact: true })).toBeDisabled()
  await page.getByLabel('Địa chỉ nhận món', { exact: true }).fill('Địa chỉ giao thử nghiệm')
  await click(page, 'Chọn món')
  await click(page, 'Chọn Phin sữa đá')
  await click(page, 'Thêm vào giỏ')
  if (page.viewportSize()!.width <= 760) await click(page, 'Xem giỏ hàng')
  await click(page, 'Kiểm tra đơn')
  await expect(page.locator('[data-food-step=review] dl > div').last()).toContainText('54.000 ₫')
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    await settled(page)
    await captureUi(page, { path: `../artifacts/ui/highlands-review-${width}.png` })
  }
  await click(page, 'Tiếp tục thanh toán')
  await click(page, 'Lưu đơn')
  await click(page, 'Xem trong Ví tiện ích')
  await click(page, 'Xem chi tiết')
  await expect(page.getByRole('button', { name: /^Thử bước:/ })).toHaveCount(0)
  await page.reload()
  await expect(page.locator('article').getByText('Đã lưu lựa chọn', { exact: true })).toBeVisible()
})

test('personal tasks persist by account and service request uses Stinger once', async ({
  page,
}) => {
  await account(page)
  await page.goto('/#profile')
  await page
    .locator(
      (page.viewportSize()?.width ?? 1440) <= 1050
        ? '.bottom-nav .bottom-voice'
        : '.companion-call',
    )
    .click()
  const panel = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await panel.getByLabel('Yêu cầu cho trợ lý').fill('Danh sách công việc')
  await panel.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  await panel.locator('summary').click()
  await panel.getByRole('button', { name: 'Thêm việc', exact: true }).click()
  await panel.getByLabel('Nội dung việc').fill('Chuẩn bị đồ cho chuyến đi')
  await panel.getByLabel('Thời gian', { exact: true }).fill('2020-01-01T10:00')
  await panel.getByRole('button', { name: 'Lưu việc', exact: true }).click()
  await expect(panel.getByRole('alert')).toContainText('tương lai')
  const future = new Date(Date.now() + 86400000)
  const date = `${future.getFullYear()}-${String(future.getMonth() + 1).padStart(2, '0')}-${String(future.getDate()).padStart(2, '0')}T10:00`
  await panel.getByLabel('Thời gian', { exact: true }).fill(date)
  await panel.getByRole('button', { name: 'Lưu việc', exact: true }).click()
  await panel.getByRole('checkbox', { name: /Chuẩn bị đồ/ }).check()
  await page.keyboard.press('Escape')
  await page.reload()
  await page
    .locator(
      (page.viewportSize()?.width ?? 1440) <= 1050
        ? '.bottom-nav .bottom-voice'
        : '.companion-call',
    )
    .click()
  await panel.getByLabel('Yêu cầu cho trợ lý').fill('Danh sách công việc')
  await panel.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  await panel.locator('summary').click()
  await expect(panel.getByRole('checkbox', { name: /Chuẩn bị đồ/ })).toBeChecked()
  await panel
    .getByLabel('Yêu cầu cho trợ lý')
    .fill('Mình muốn đặt vé xe đi Vũng Tàu cho 2 người ngày mai')
  await panel.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  await expect(page.getByText('Đang mở Vé xe khách', { exact: true })).toBeVisible()
  await expect(page).toHaveURL(/#voice$/)
  await expect(page.getByText('Đang mở Vé xe khách', { exact: true })).toHaveCount(0)
  await expect(page.locator('[data-bus-step=search]')).toBeVisible()
  await expect(page.getByLabel('Điểm đến')).toHaveValue('Vũng Tàu')
  await expect(page.getByLabel('Số hành khách')).toHaveCount(0)
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('mimi.demo.reminders')))
    .toContain('Chuẩn bị đồ')
  await page.getByRole('button', { name: /Xem nội dung trao đổi/ }).click()
  await expect(
    page
      .getByRole('dialog')
      .getByText('Mình muốn đặt vé xe đi Vũng Tàu cho 2 người ngày mai', { exact: true }),
  ).toHaveCount(1)
  await page.keyboard.press('Escape')
  await page.goto('/#profile')
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click()
  await page.getByRole('button', { name: 'Xác nhận đăng xuất' }).click()
  await page.goto('/#login')
  await registerAndOnboard(page, '0912345678', 'Bình')
  await page
    .locator(
      (page.viewportSize()?.width ?? 1440) <= 1050
        ? '.bottom-nav .bottom-voice'
        : '.companion-call',
    )
    .click()
  await expect(panel.getByRole('checkbox', { name: /Chuẩn bị đồ/ })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.goto('/#profile')
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click()
  await page.getByRole('button', { name: 'Xác nhận đăng xuất' }).click()
  await page.goto('/#login')
  await page.getByLabel('Số điện thoại', { exact: true }).fill('0901234567')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('mimi123')
  await page.locator('form').getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page
    .locator(
      (page.viewportSize()?.width ?? 1440) <= 1050
        ? '.bottom-nav .bottom-voice'
        : '.companion-call',
    )
    .click()
  await panel.getByLabel('Yêu cầu cho trợ lý').fill('Danh sách công việc')
  await panel.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  await panel.locator('summary').click()
  await expect(panel.getByRole('checkbox', { name: /Chuẩn bị đồ/ })).toBeChecked()
})

test('bus selection survives authentication midway through Calling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#voice')
  await page.getByRole('button', { name: /Vé xe khách.*Chọn hành trình/ }).click()
  await busReview(page, ['A01'])
  await click(page, 'Đăng nhập để tiếp tục')
  await registerAndOnboard(page)
  await expect(page).toHaveURL(/#voice$/)
  await expect(page.locator('[data-bus-step=review]')).toBeVisible()
  await expect(
    page
      .getByRole('region', { name: 'Chuyến đi của bạn' })
      .getByText('A01 · Tầng dưới', { exact: true }),
  ).toBeVisible()
  await click(page, 'Tiếp tục thanh toán')
  await click(page, 'Lưu lựa chọn')
  await click(page, 'Xem trong Ví tiện ích')
  await expect(page).toHaveURL(/#tickets$/)
})
