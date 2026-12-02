import { test, expect, type Page } from '@playwright/test'
import { captureUi } from './helpers/captureUi'

test.beforeEach(async ({ page }) => {
  await page.route('**/partner-cinema/**', (route) => route.fulfill({ status: 503 }))
})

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
async function capture(page: Page, label: string) {
  expect(await page.evaluate(() => window.visualViewport?.scale ?? 1)).toBe(1)
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      [...document.images].map(async (img) => {
        img.loading = 'eager'
        await img.decode()
      }),
    )
  })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  if (
    page.viewportSize()!.width > 1050 &&
    !['bus-trips', 'film-saved', 'bus-saved'].includes(label)
  ) {
    const size = await page
      .locator('#main-content')
      .evaluate((el) => ({ content: el.scrollHeight, viewport: el.clientHeight }))
    expect(size.content, `${label}: content fits at zoom 100%`).toBeLessThanOrEqual(
      size.viewport + 2,
    )
  }
  await captureUi(page, {
    path: `../artifacts/ui/booking-v2-${label}-${page.viewportSize()!.width}.png`,
  })
}
async function action(page: Page, name: string, desktopFit = true) {
  // Avoid leaving the desktop test cursor on a new screen's hover edge.
  await page.mouse.move(0, 0)
  const button = page.getByRole('button', { name, exact: true })
  if (page.viewportSize()!.width > 1050 && desktopFit)
    await expect(button).toBeInViewport({ ratio: 1 })
  await button.scrollIntoViewIfNeeded()
  await expect(button).toBeInViewport({ ratio: 1 })
  await button.click()
}
async function filmStart(page: Page, chain = 'CGV') {
  await page.goto('/#cinema')
  await page.getByRole('button', { name: chain, exact: true }).click()
  await page
    .getByRole('button', {
      name:
        chain === 'CGV'
          ? /CGV Sư Vạn Hạnh/
          : chain === 'Cinestar'
            ? /Cinestar Quốc Thanh/
            : /Lotte Cinema Nam Sài Gòn/,
    })
    .click()
  await action(page, 'Chọn phim')
  await page.getByRole('button', { name: 'Chọn phim Dune: Phần Hai', exact: true }).click()
  await action(page, 'Xem suất chiếu')
  await page.getByRole('button', { name: /Ngày mai/ }).click()
  await page.getByRole('button', { name: /20:30/ }).click()
  await action(page, 'Chọn ghế')
}

for (const [width, height] of [
  [1440, 900],
  [1366, 768],
  [1280, 720],
  [390, 844],
  [320, 640],
]) {
  test(`cinema complete booking selection and every screen at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width: width!, height: height! })
    await seed(page)
    await page.goto('/#cinema')
    await page.getByRole('button', { name: 'CGV', exact: true }).click()
    await page.getByRole('button', { name: /CGV Sư Vạn Hạnh/ }).click()
    await capture(page, 'film-branch')
    await action(page, 'Chọn phim')
    await page.getByRole('button', { name: 'Chọn phim Dune: Phần Hai', exact: true }).click()
    await capture(page, 'film-movie')
    await action(page, 'Xem suất chiếu')
    await page.getByRole('button', { name: /Ngày mai/ }).click()
    await page.getByRole('button', { name: /20:30/ }).click()
    await capture(page, 'film-time')
    await action(page, 'Chọn ghế')
    await page.locator('button[data-kind="vip"]:enabled').first().click()
    await page.locator('button[data-kind="couple"]:enabled').first().click()
    await expect(page.getByText(/3 chỗ ·/)).toBeVisible()
    await capture(page, 'film-seat')
    await action(page, 'Chọn bắp nước')
    await page.getByRole('button', { name: 'Thêm Combo hai người', exact: true }).click()
    await capture(page, 'film-snacks')
    await action(page, 'Tiếp tục')
    await page.getByLabel('Số điện thoại', { exact: true }).fill('1')
    await action(page, 'Tiếp tục thanh toán', false)
    await expect(page.getByLabel('Số điện thoại', { exact: true })).toBeFocused()
    await page.getByLabel('Số điện thoại', { exact: true }).fill('0901234567')
    await expect(page.getByText(/Ghế đôi · 2 chỗ/)).toBeVisible()
    await expect(page.getByText('115.000 ₫', { exact: true })).toHaveCount(2)
    await expect(page.getByText('360.000 ₫', { exact: true })).toBeVisible()
    await capture(page, 'film-review')
    const filmSeatsStep = page.getByRole('button', { name: 'Quay lại bước Ghế', exact: true })
    await filmSeatsStep.focus()
    await filmSeatsStep.press('Enter')
    await expect(page.locator('button[data-kind][aria-pressed="true"]')).toHaveCount(2)
    await expect(
      page.getByRole('button', { name: 'Quay lại bước Kiểm tra', exact: true }),
    ).toBeDisabled()
    await action(page, 'Chọn bắp nước')
    await expect(
      page.getByRole('button', { name: 'Bớt Combo hai người', exact: true }),
    ).toBeEnabled()
    await action(page, 'Tiếp tục')
    await action(page, 'Tiếp tục thanh toán', false)
    await capture(page, 'film-payment')
    await page.reload()
    await expect(page.locator('[data-film-step="review"]')).toBeVisible()
    await action(page, 'Tiếp tục thanh toán', false)
    await action(page, 'Lưu lựa chọn')
    await expect(page.getByText('Đã lưu lựa chọn. Vé vào rạp chưa được phát hành.')).toBeVisible()
    await capture(page, 'film-saved')
    await action(page, 'Xem trong Ví tiện ích')
    await expect(page.getByRole('article').getByText(/CGV Sư Vạn Hạnh/)).toBeVisible()
    await page.goto('/#cinema')
    await expect(page.locator('[data-film-step="branch"]')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Chọn phim', exact: true })).toBeDisabled()
  })

  test(`FUTA selects any seats, stops and saves at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width: width!, height: height! })
    await seed(page)
    await page.goto('/#bus')
    await expect(page.getByLabel('Số hành khách')).toHaveCount(0)
    await page
      .getByRole('combobox', { name: 'Điểm đi', exact: true })
      .selectOption('TP. Hồ Chí Minh')
    await page.getByRole('combobox', { name: 'Điểm đến', exact: true }).selectOption('Đà Lạt')
    await capture(page, 'bus-search')
    await action(page, 'Tìm chuyến')
    await page.getByLabel('Lọc giờ đi').selectOption('night')
    await expect(page.getByRole('article')).toHaveCount(2)
    await page.getByRole('button', { name: 'Xóa bộ lọc', exact: true }).click()
    await capture(page, 'bus-trips')
    await page.getByRole('button', { name: 'Chọn chuyến', exact: true }).first().click()
    await page.getByRole('button', { name: 'Chỗ A01', exact: true }).click()
    await page.getByRole('button', { name: 'Chỗ A02', exact: true }).click()
    await page.getByRole('button', { name: 'Chỗ A09', exact: true }).click()
    await expect(page.getByText('3 chỗ · A01, A02, A09', { exact: true })).toBeVisible()
    await capture(page, 'bus-seats')
    await action(page, 'Chọn điểm đón trả')
    await expect(page.getByRole('button', { name: 'Tiếp tục', exact: true })).toBeDisabled()
    await page.getByRole('button', { name: /Bến xe Miền Tây/ }).click()
    await page.getByRole('button', { name: /Bến xe liên tỉnh Đà Lạt/ }).click()
    await capture(page, 'bus-stops')
    await action(page, 'Tiếp tục')
    await expect(page.getByText('Trả dự kiến · 14:00', { exact: true })).toBeVisible()
    await expect(page.getByText('290.000 ₫', { exact: true })).toHaveCount(3)
    await expect(page.getByText('870.000 ₫', { exact: true })).toBeVisible()
    await capture(page, 'bus-review')
    await page.getByRole('button', { name: 'Quay lại bước Chỗ', exact: true }).click()
    for (const id of ['A01', 'A02', 'A09'])
      await expect(page.getByRole('button', { name: `Chỗ ${id}`, exact: true })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
    await expect(
      page.getByRole('button', { name: 'Quay lại bước Kiểm tra', exact: true }),
    ).toBeDisabled()
    await action(page, 'Chọn điểm đón trả')
    await expect(page.getByRole('button', { name: /Bến xe Miền Tây/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await action(page, 'Tiếp tục')
    await action(page, 'Tiếp tục thanh toán', false)
    await capture(page, 'bus-payment')
    await page.reload()
    await expect(page.locator('[data-bus-step="review"]')).toBeVisible()
    await action(page, 'Tiếp tục thanh toán', false)
    await action(page, 'Lưu lựa chọn')
    await expect(page.getByText('Đã lưu lựa chọn. Vé lên xe chưa được phát hành.')).toBeVisible()
    await capture(page, 'bus-saved')
    await action(page, 'Xem trong Ví tiện ích')
    await expect(page.getByRole('article').getByText(/FUTA Bus Lines/)).toBeVisible()
    await page.getByRole('button', { name: /^Đồ ăn & thức uống \(/ }).click()
    await expect(
      page.getByRole('heading', { name: 'Chưa có lựa chọn trong mục này' }),
    ).toBeVisible()
    await page.getByRole('button', { name: /^Vé xe \(/ }).click()
    await expect(page.getByRole('article').getByText(/FUTA Bus Lines/)).toBeVisible()
    await capture(page, 'wallet-bus')
    await page.goto('/#bus')
    await expect(page.locator('[data-bus-step="search"]')).toBeVisible()
    await expect(page.getByRole('combobox', { name: 'Điểm đi', exact: true })).toHaveValue('')
  })
}

test('cinema chains, back navigation and invalidation without debug payment controls', async ({
  page,
}) => {
  await seed(page)
  for (const chain of ['Cinestar', 'CGV', 'Lotte Cinema']) {
    await page.goto('/#cinema')
    await page.evaluate(() => localStorage.removeItem('mimi.demo.cinemaFlow.v2'))
    await page.reload()
    await filmStart(page, chain)
    await page.locator('button[data-kind="standard"]:enabled').first().click()
    await action(page, 'Chọn bắp nước')
    await action(page, 'Bỏ qua bắp nước')
    await action(page, 'Tiếp tục thanh toán', false)
    await expect(page.getByRole('button', { name: 'Thử thất bại' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Quay lại bước trước', exact: true }).click()
    await expect(page.locator('[data-film-step="review"]')).toBeVisible()
    await page.getByRole('button', { name: 'Sửa ghế', exact: true }).click()
    await expect(page.locator('button[data-kind][aria-pressed="true"]')).toHaveCount(1)
    await page.getByRole('button', { name: 'Quay lại bước trước' }).click()
    await page.locator('button[data-date]').nth(2).click()
    await expect(page.getByRole('button', { name: 'Chọn ghế', exact: true })).toBeDisabled()
  }
})

test('booking draft is shared with Calling and the purple card stays on manual desktop', async ({
  page,
}) => {
  await seed(page)
  await filmStart(page)
  await page.locator('button[data-kind="standard"]:enabled').first().click()
  await action(page, 'Chọn bắp nước')
  await page.getByRole('button', { name: 'Thêm Bắp rang', exact: true }).click()
  await page.goto('/#voice')
  await page.getByRole('button', { name: /Đặt vé xem phim/ }).click()
  await expect(page.locator('[data-film-step="snacks"]')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Bớt Bắp rang', exact: true })).toBeEnabled()
  await capture(page, 'calling-film')
  await page.goto('/#cinema')
  await expect(page.getByRole('region', { name: 'MiMi bên bạn', exact: true })).toBeInViewport({
    ratio: 1,
  })
  await expect(page.getByRole('button', { name: 'Bớt Bắp rang', exact: true })).toBeEnabled()
})

test('guest review and contact survive registration', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await filmStart(page)
  await page.locator('button[data-kind="standard"]:enabled').first().click()
  await action(page, 'Chọn bắp nước')
  await action(page, 'Bỏ qua bắp nước')
  await expect(page.getByLabel('Họ tên', { exact: true })).toHaveCount(0)
  await capture(page, 'film-review-guest')
  await action(page, 'Đăng nhập để tiếp tục', false)
  await expect(page).toHaveURL(/#login$/)
  await registerAndOnboard(page)
  await expect(page).toHaveURL(/#cinema$/)
  await expect(page.locator('[data-film-step="review"]')).toBeVisible()
  await expect(page.getByLabel('Họ tên', { exact: true })).toHaveValue('An')
  await expect(page.getByLabel('Số điện thoại', { exact: true })).toHaveValue('0901234567')
  await expect(page.getByLabel('Email nhận vé', { exact: true })).toHaveValue('an@example.com')
})

test('empty catalog, filtered trips and 40-seat vehicle stay usable', async ({ page }) => {
  await seed(page)
  await page.goto('/#cinema')
  await page.getByRole('button', { name: 'Cinestar', exact: true }).click()
  await page.getByRole('button', { name: /Cinestar Sinh Viên/ }).click()
  await action(page, 'Chọn phim')
  await page.getByRole('button', { name: 'Sắp chiếu', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Chưa có phim sắp chiếu' })).toBeVisible()
  await capture(page, 'film-upcoming-empty')
  await page.getByRole('button', { name: 'Đang chiếu', exact: true }).click()
  await page.getByRole('button', { name: 'Chọn phim Deadpool & Wolverine', exact: true }).click()
  await action(page, 'Xem suất chiếu')
  await expect(page.getByRole('button', { name: 'Chọn ghế', exact: true })).toBeDisabled()
  await page.goto('/#bus')
  await page.getByRole('combobox', { name: 'Điểm đi', exact: true }).selectOption('TP. Hồ Chí Minh')
  await page.getByRole('combobox', { name: 'Điểm đến', exact: true }).selectOption('Cần Thơ')
  await action(page, 'Tìm chuyến')
  await page.getByLabel('Lọc giờ đi').selectOption('night')
  await page.getByLabel('Lọc loại xe').selectOption('40')
  await expect(page.getByRole('button', { name: 'Hết chỗ', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: 'Xóa bộ lọc', exact: true }).click()
  await page.getByRole('button', { name: 'Chọn chuyến', exact: true }).nth(1).click()
  await expect(page.getByRole('button', { name: /^Chỗ [AB]/ })).toHaveCount(40)
  await page.getByRole('button', { name: 'Chỗ A01', exact: true }).click()
  await page.getByRole('button', { name: 'Chỗ B01', exact: true }).click()
  await capture(page, 'bus-40-seats')
  await page.setViewportSize({ width: 1280, height: 720 })
  await capture(page, 'bus-40-seats')
  await page.setViewportSize({ width: 320, height: 640 })
  await capture(page, 'bus-40-seats')
  await action(page, 'Chọn điểm đón trả')
  await page.getByRole('button', { name: /Bến xe Miền Tây/ }).click()
  await page.getByRole('button', { name: /Bến xe trung tâm Cần Thơ/ }).click()
  await action(page, 'Tiếp tục')
  await action(page, 'Tiếp tục thanh toán', false)
  await expect(page.getByRole('button', { name: 'Thử hết hạn' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Quay lại bước trước', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Sửa chỗ', exact: true })).toBeVisible()
})

for (const width of [1366, 390]) {
  test(`guest bus review retains overnight trip through login at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1366 ? 768 : 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/#bus')
    await page
      .getByRole('combobox', { name: 'Điểm đi', exact: true })
      .selectOption('TP. Hồ Chí Minh')
    await page.getByRole('combobox', { name: 'Điểm đến', exact: true }).selectOption('Đà Lạt')
    await action(page, 'Tìm chuyến')
    await page.getByRole('button', { name: 'Chọn chuyến', exact: true }).last().click()
    await page.getByRole('button', { name: 'Chỗ A01', exact: true }).click()
    await action(page, 'Chọn điểm đón trả')
    await page.getByRole('button', { name: /Bến xe Miền Tây/ }).click()
    await page.getByRole('button', { name: /Bến xe liên tỉnh Đà Lạt/ }).click()
    await action(page, 'Tiếp tục')
    await expect(page.getByText('Trả dự kiến · 04:00 (+1 ngày)', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Họ tên', { exact: true })).toHaveCount(0)
    await capture(page, 'bus-review-guest')
    await action(page, 'Đăng nhập để tiếp tục')
    await registerAndOnboard(page)
    await expect(page).toHaveURL(/#bus$/)
    await expect(page.getByLabel('Họ tên', { exact: true })).toHaveValue('An')
    await expect(page.getByLabel('Số điện thoại nhận vé')).toHaveValue('0901234567')
    await expect(page.getByLabel('Email nhận vé')).toHaveValue('an@example.com')
    await page.getByLabel('Số điện thoại nhận vé').fill('123')
    await action(page, 'Tiếp tục thanh toán', false)
    await expect(page.getByLabel('Số điện thoại nhận vé')).toBeFocused()
    await page.getByLabel('Số điện thoại nhận vé').fill('0912345678')
    await page.reload()
    await expect(page.getByLabel('Số điện thoại nhận vé')).toHaveValue('0912345678')
    await capture(page, 'bus-review-overnight')
    await action(page, 'Tiếp tục thanh toán', false)
    await expect(page.getByRole('heading', { name: 'Lưu lựa chọn' })).toBeVisible()
  })
}

test('FUTA route swap, validation and responsive search action', async ({ page }) => {
  await seed(page)
  await page.goto('/#bus')
  await action(page, 'Tìm chuyến')
  await expect(page.getByRole('combobox', { name: 'Điểm đi', exact: true })).toBeFocused()
  await page.getByRole('combobox', { name: 'Điểm đi', exact: true }).selectOption('TP. Hồ Chí Minh')
  await page
    .getByRole('combobox', { name: 'Điểm đến', exact: true })
    .selectOption('TP. Hồ Chí Minh')
  await action(page, 'Tìm chuyến')
  await expect(page.getByRole('alert')).toHaveText('Điểm đi và điểm đến cần khác nhau.')
  await page.getByRole('combobox', { name: 'Điểm đến', exact: true }).selectOption('Đà Lạt')
  await page.getByRole('button', { name: 'Đổi chiều', exact: true }).click()
  await expect(page.getByRole('combobox', { name: 'Điểm đi', exact: true })).toHaveValue('Đà Lạt')
  await expect(page.getByRole('combobox', { name: 'Điểm đến', exact: true })).toHaveValue(
    'TP. Hồ Chí Minh',
  )
  for (const width of [1366, 390, 320]) {
    await page.setViewportSize({ width, height: width === 1366 ? 768 : 844 })
    await capture(page, 'bus-search-swapped')
    const button = await page.getByRole('button', { name: 'Tìm chuyến', exact: true }).boundingBox()
    const form = await page.locator('[data-bus-step="search"] form').boundingBox()
    expect(button).not.toBeNull()
    expect(form).not.toBeNull()
    if (width < 761) expect(button!.width).toBeGreaterThan(form!.width * 0.8)
    else expect(button!.x + button!.width).toBeGreaterThan(form!.x + form!.width - 30)
  }
  await action(page, 'Tìm chuyến')
  await expect(page.getByRole('heading', { name: 'Chọn chuyến xe', exact: true })).toBeVisible()
  await expect(page.getByRole('article')).toHaveCount(4)
  await page.getByRole('article').first().scrollIntoViewIfNeeded()
  await capture(page, 'bus-trips-card')
})

test('ending Calling clears the active service without losing an unfinished booking', async ({
  page,
}) => {
  await seed(page)
  await filmStart(page)
  await page.locator('button[data-kind="standard"]:enabled').first().click()
  await page.goto('/#voice')
  await page.getByRole('button', { name: /Đặt vé xem phim/ }).click()
  await expect(page.locator('[data-film-step="seat"]')).toBeVisible()
  await page.getByRole('button', { name: 'Kết thúc phiên gọi', exact: true }).click()
  await expect(page).toHaveURL(/#home$/)
  await page.goto('/#voice')
  await expect(page.getByRole('button', { name: /Đặt vé xem phim/ })).toBeVisible()
  await expect(page.locator('[data-film-step]')).toHaveCount(0)
  await page.goto('/#cinema')
  await expect(page.locator('[data-film-step="seat"]')).toBeVisible()
  await expect(page.locator('button[data-kind][aria-pressed="true"]')).toHaveCount(1)
})

test('ending a call replaces AI context without starting the microphone', async ({ page }) => {
  await seed(page)
  let opened = 0
  let closed = 0
  const packets: string[] = []
  await page.routeWebSocket('**/api/session', (socket) => {
    opened++
    socket.send(
      JSON.stringify({
        version: 1,
        sessionId: `session-${opened}`,
        sequence: 1,
        type: 'session.ready',
        turnId: null,
        capabilities: { llm: true, stt: true, tts: false, demoTools: true },
      }),
    )
    socket.onClose(() => {
      closed++
    })
    socket.onMessage((raw) => {
      if (typeof raw === 'string') packets.push(raw)
    })
  })
  await page.goto('/?ai=local#voice')
  await expect(page.getByRole('button', { name: 'Bật micro', exact: true }).first()).toBeEnabled()
  const openedBeforeEnd = opened
  const closedBeforeEnd = closed
  await page.getByRole('button', { name: 'Kết thúc phiên gọi', exact: true }).click()
  await expect.poll(() => closed).toBe(closedBeforeEnd + 1)
  await expect.poll(() => opened).toBe(openedBeforeEnd + 1)
  await page.goto('/?ai=local#voice')
  await expect(page.getByRole('button', { name: /Đặt vé xem phim/ })).toBeVisible()
  expect(packets.some((raw) => JSON.parse(raw).type === 'audio.start')).toBe(false)
})
