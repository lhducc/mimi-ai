import { test, expect, type Page } from '@playwright/test'
import { registerAndOnboard } from './helpers/account'
import { captureUi } from './helpers/captureUi'

test('Calling service choices fit desktop and remain reachable on small screens', async ({ page }) => {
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
      for (const choice of await choices.all())
        await expect(choice).toBeInViewport({ ratio: 1 })
      const bounds = (await workspace.boundingBox())!
      const dock = (await page.getByRole('button', { name: 'Nhập yêu cầu', exact: true }).boundingBox())!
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

test('Calling keeps bus and Highlands tasks close to MiMi without duplicate introductions', async ({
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
    await expect(page.getByRole('button', { name: 'Đổi dịch vụ', exact: true })).toBeInViewport({
      ratio: 1,
    })
    const presence = page.getByRole('complementary', { name: 'Trạng thái MiMi' })
    const busField = page.getByLabel('Điểm đi')
    const p = (await presence.boundingBox())!
    const b = (await busField.boundingBox())!
    expect(b.y - p.y - p.height).toBeLessThan(100)
    if (width! > 1100)
      await expect(page.getByRole('button', { name: 'Tìm chuyến', exact: true })).toBeInViewport({
        ratio: 1,
      })
    await settled(page)
    await captureUi(page, { path: `../artifacts/ui/calling-bus-compact-${width}.png` })
    await page.getByRole('button', { name: 'Đổi dịch vụ', exact: true }).click()
    await page.getByRole('button', { name: /Highlands Coffee.*Chọn món/ }).click()
    await page.getByRole('button', { name: 'Thêm Phin sữa đá', exact: true }).click()
    await settled(page)
    const art = (await page.getByRole('article').first().boundingBox())!
    const current = (await presence.boundingBox())!
    expect(art.y - current.y - current.height).toBeLessThan(40)
    const review = page.getByRole('button', { name: 'Kiểm tra đơn', exact: true })
    if (width! > 1100) await expect(review).toBeInViewport({ ratio: 1 })
    await captureUi(page, { path: `../artifacts/ui/calling-highlands-compact-${width}.png` })
    if (width! <= 1100) {
      await review.scrollIntoViewIfNeeded()
      await expect(review).toBeInViewport({ ratio: 1 })
    }
    await page.getByRole('button', { name: 'Bớt Phin sữa đá', exact: true }).click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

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
    await settled(page)
    await captureUi(page, { path: `../artifacts/ui/wallet-empty-${width}.png` })
    await page.goto('/#bus')
    await settled(page)
    await captureUi(page, { path: `../artifacts/ui/bus-search-${width}.png` })
    await page.getByLabel('Điểm đến').selectOption('TP. Hồ Chí Minh')
    await page.getByRole('button', { name: 'Tìm chuyến', exact: true }).click()
    await expect(page.getByRole('alert')).toContainText('khác nhau')
    await page.getByLabel('Điểm đến').selectOption('Cần Thơ')
    await page.getByRole('button', { name: 'Tìm chuyến', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Chưa có chuyến phù hợp' })).toBeVisible()
    await page.getByRole('button', { name: 'Chọn hành trình khác' }).click()
    await page.getByLabel('Điểm đến').selectOption('Đà Lạt')
    await page.getByLabel('Số hành khách').selectOption('2')
    await page.getByRole('button', { name: 'Tìm chuyến', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Chọn chuyến' }).last()).toBeDisabled()
    await captureUi(page, { path: `../artifacts/ui/bus-trips-${width}.png` })
    await page.getByRole('button', { name: 'Thử tình huống lỗi tải (demo)' }).click()
    await page.getByRole('button', { name: 'Thử lại', exact: true }).click()
    await page.getByRole('button', { name: 'Chọn chuyến' }).first().click()
    await expect(page.getByRole('button', { name: 'Chỗ A2, đã có người' })).toBeDisabled()
    await page.getByRole('button', { name: 'Chỗ A1', exact: true }).click()
    await expect(page.getByRole('button', { name: /Xem lại ·/ })).toBeDisabled()
    await page.getByRole('button', { name: 'Chỗ B1', exact: true }).click()
    await captureUi(page, { path: `../artifacts/ui/bus-seats-${width}.png` })
    await page.getByRole('button', { name: /Xem lại ·/ }).click()
    await page.getByLabel('Số điện thoại nhận vé').fill('1')
    await page.getByRole('button', { name: 'Lưu vé xe demo' }).click()
    await expect(page.getByLabel('Số điện thoại nhận vé')).toBeFocused()
    await expect(page.getByRole('alert')).toContainText('10 chữ số')
    await page.getByLabel('Số điện thoại nhận vé').fill('0901234567')
    await settled(page)
    await captureUi(page, { path: `../artifacts/ui/bus-review-${width}.png` })
    await page.getByRole('button', { name: 'Lưu vé xe demo' }).scrollIntoViewIfNeeded()
    await expect(page.getByRole('button', { name: 'Lưu vé xe demo' })).toBeInViewport({ ratio: 1 })
    await page.getByRole('button', { name: 'Lưu vé xe demo' }).click()
    await expect(page).toHaveURL(/#tickets$/)
    await page.getByRole('button', { name: /^Vé xe \(/ }).click()
    await page.getByRole('button', { name: 'Xem chi tiết' }).click()
    await expect(page.getByText('Ghế A1, B1', { exact: false })).toBeVisible()
    await expect(page.getByText('560.000 ₫').first()).toBeVisible()
    await settled(page)
    await captureUi(page, { path: `../artifacts/ui/wallet-bus-${width}.png` })
    await page.reload()
    await expect(page.getByRole('heading', { name: 'TP. Hồ Chí Minh → Đà Lạt' })).toBeVisible()
    await page
      .locator(
        (page.viewportSize()?.width ?? 1440) <= 1050
          ? '.bottom-nav .bottom-voice'
          : '.companion-call',
      )
      .click()
    if (width > 1050) {
      const panel = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
      await panel.getByLabel('Yêu cầu cho trợ lý').fill('Lịch trình sắp tới của tôi')
      await panel.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
      await expect(panel.getByRole('status')).toContainText('Ghế A1, B1')
      await expect(page).toHaveURL(/#tickets$/)
      await settled(page)
      await captureUi(page, { path: `../artifacts/ui/assistant-schedule-${width}.png` })
      await page.keyboard.press('Escape')
    } else {
      await expect(page).toHaveURL(/#voice$/)
      await page.getByRole('button', { name: 'Nhập yêu cầu', exact: true }).click()
      await page.getByLabel('Nhắn cho MiMi').fill('Lịch trình sắp tới của tôi')
      await page.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click()
      await expect(page.getByRole('complementary', { name: 'Trạng thái MiMi' })).toContainText(
        'Ghế A1, B1',
      )
    }
    await page.goto('/#voice')
    await settled(page)
    await captureUi(page, { path: `../artifacts/ui/calling-services-${width}.png` })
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
  await page.getByRole('button', { name: 'Thêm Phin sữa đá', exact: true }).click()
  await page.getByRole('button', { name: 'Kiểm tra đơn', exact: true }).click()
  await page.getByLabel('Giao đến địa chỉ').check()
  await page.getByLabel('Địa chỉ nhận món').fill('')
  await page.getByRole('button', { name: 'Lưu đơn' }).click()
  await expect(page.getByLabel('Địa chỉ nhận món')).toBeFocused()
  await page.getByLabel('Địa chỉ nhận món').fill('Địa chỉ giao thử nghiệm')
  await expect(page.getByText('54.000 ₫')).toBeVisible()
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    await settled(page)
    await captureUi(page, { path: `../artifacts/ui/highlands-review-${width}.png` })
  }
  await page.getByRole('button', { name: 'Lưu đơn' }).click()
  await page.getByRole('button', { name: 'Xem chi tiết' }).click()
  await expect(page.getByRole('button', { name: /^Thử bước:/ })).toHaveCount(0)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page
    .locator(
      (page.viewportSize()?.width ?? 1440) <= 1050
        ? '.bottom-nav .bottom-voice'
        : '.companion-call',
    )
    .click()
  const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await card.getByLabel('Yêu cầu cho trợ lý').fill('Đơn Highlands của tôi')
  await card.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  await expect(card.getByRole('status')).toContainText('Đã lưu lựa chọn')
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(
    page.locator('article').getByText('Đã lưu lựa chọn', { exact: true }),
  ).toBeVisible()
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
  await expect(page.getByRole('heading', { name: 'Mình đi đâu tiếp nhỉ?' })).toBeVisible()
  await expect(page.getByLabel('Điểm đến')).toHaveValue('Vũng Tàu')
  await expect(page.getByLabel('Số hành khách')).toHaveValue('2')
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
  await page.getByRole('button', { name: 'Tìm chuyến', exact: true }).click()
  await page.getByRole('button', { name: 'Chọn chuyến' }).first().click()
  await page.getByRole('button', { name: 'Chỗ A1', exact: true }).click()
  await page.getByRole('button', { name: /Xem lại ·/ }).click()
  await page.getByRole('button', { name: 'Đăng nhập để lưu' }).click()
  await registerAndOnboard(page)
  await expect(page).toHaveURL(/#voice$/)
  await expect(page.getByRole('heading', { name: 'Kiểm tra chuyến đi' })).toBeVisible()
  await expect(page.getByText('Ghế A1 · 1 người')).toBeVisible()
  await page.getByRole('button', { name: 'Lưu vé xe demo' }).click()
  await expect(page).toHaveURL(/#tickets$/)
})
