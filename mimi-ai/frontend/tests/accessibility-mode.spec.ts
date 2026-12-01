import { test, expect, type Page } from '@playwright/test'
import { captureUi } from './helpers/captureUi'
test.use({
  deviceScaleFactor: 1,
  timezoneId: 'Asia/Ho_Chi_Minh',
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
})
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
  await captureUi(page, {
    path: `../artifacts/ui/accessibility-${label}-${page.viewportSize()!.width}.png`,
  })
}
for (const [width, height] of [
  [1440, 900],
  [1280, 720],
  [1024, 768],
  [390, 844],
  [320, 640],
]) {
  test(`accessible mode preference, fallback and keyboard settings at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: width!, height: height! })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/#home')
    await page.getByRole('button', { name: 'Bật chế độ trợ năng', exact: true }).click()
    await expect(page).toHaveURL(/#accessibility$/)
    await expect(
      page.getByRole('heading', { name: 'Trò chuyện với MiMi', exact: true }),
    ).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Điều hướng chính' })).toHaveCount(0)
    await expect(
      page.getByRole('button', { name: 'Bắt đầu trò chuyện', exact: true }),
    ).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: 'Kết thúc phiên', exact: true })).toBeInViewport({
      ratio: 1,
    })
    await expect(page.getByRole('textbox', { name: 'Yêu cầu của bạn' })).toHaveCount(0)
    if (width! <= 760) {
      const companion = page.getByRole('complementary', { name: 'Điều khiển hội thoại với MiMi' })
      const mascot = companion.locator('img')
      await expect(mascot).toBeVisible()
      const art = await mascot.boundingBox()
      const status = await companion.getByRole('status').boundingBox()
      expect(art!.y + art!.height + 8).toBeLessThanOrEqual(status!.y)
    }
    await capture(page, 'ready')
    await page.getByRole('button', { name: 'Bắt đầu trò chuyện', exact: true }).click()
    await expect(page.getByRole('alert')).toContainText('Chưa kết nối được giọng nói')
    await expect(page.getByText('Đang nghe bạn', { exact: true })).toHaveCount(0)
    await capture(page, 'voice-unavailable')
    const settings = page.getByRole('button', { name: 'Cài đặt', exact: true })
    await settings.click()
    await expect(page.getByRole('dialog', { name: 'Cài đặt trợ năng' })).toBeVisible()
    await page.getByLabel('Tự bắt đầu khi micro đã được cấp quyền', { exact: true }).uncheck()
    await page.keyboard.press('Escape')
    await expect(settings).toBeFocused()
    await page.reload()
    await expect(
      page.getByRole('heading', { name: 'Trò chuyện với MiMi', exact: true }),
    ).toBeVisible()
    const main = page.getByRole('main')
    await expect(main).toBeFocused()
    await expect(main).toHaveCSS('outline-style', 'none')
    await page.keyboard.press('Tab')
    const start = page.getByRole('button', { name: 'Bắt đầu trò chuyện', exact: true })
    await expect(start).toBeFocused()
    await expect(start).toHaveCSS('outline-style', 'solid')
    await capture(page, 'reload-keyboard-focus')
    await page.getByRole('button', { name: 'Tự chọn dịch vụ', exact: true }).click()
    await page.getByRole('button', { name: 'Highlands Coffee', exact: true }).click()
    await page.getByRole('button', { name: /Nguyễn Huệ/ }).click()
    await page.getByRole('button', { name: 'Chọn món', exact: true }).click()
    await page.getByRole('button', { name: 'Chọn Phin sữa đá', exact: true }).click()
    await expect(page.getByRole('dialog', { name: 'Tùy chỉnh món' })).toBeVisible()
    await page.getByLabel('Ít đá', { exact: true }).check()
    await capture(page, 'highlands-edit')
    await page.getByRole('button', { name: 'Thêm vào giỏ', exact: true }).click()
    if (width! < 761) await page.getByRole('button', { name: 'Xem giỏ hàng', exact: true }).click()
    await page.getByRole('button', { name: 'Kiểm tra đơn', exact: true }).click()
    await expect(
      page.getByRole('button', { name: 'Đăng nhập để tiếp tục', exact: true }),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Nhập yêu cầu', exact: true }).click()
    await expect(page.getByRole('textbox', { name: 'Yêu cầu của bạn' })).toBeFocused()
    await capture(page, 'task-composer')
    await page.getByRole('button', { name: 'Nhập yêu cầu', exact: true }).click()
    await expect(page.getByRole('textbox', { name: 'Yêu cầu của bạn' })).toHaveCount(0)
    await capture(page, 'review')
    const quickSwitch = page.getByRole('button', {
      name: 'Chế độ trợ năng — Chuyển về chế độ thường',
      exact: true,
    })
    await quickSwitch.scrollIntoViewIfNeeded()
    await expect(quickSwitch).toBeInViewport({ ratio: 1 })
    await quickSwitch.focus()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Shift+Tab')
    await expect(quickSwitch).toHaveCSS('outline-style', 'solid')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#home$/)
    await page.reload()
    await expect(page).toHaveURL(/#home$/)
    await expect(
      page.getByRole('navigation', {
        name: width! > 760 ? 'Điều hướng chính' : 'Điều hướng điện thoại',
      }),
    ).toHaveCount(1)
  })
}
test('ticket management remains available without AI or network and exposes actual stored data', async ({
  page,
  context,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('mimi.preferences.accessibility', 'true')
    localStorage.setItem(
      'mimi.demo.orders',
      JSON.stringify([
        {
          id: 'MIMI-TEST-123',
          title: 'Vé xe của Minh Anh',
          detail: 'TP. Hồ Chí Minh đến Đà Lạt. Chỗ A01.',
          kind: 'bus',
          amount: 290000,
          status: 'saved',
          createdAt: '2026-12-01T01:00:00Z',
          scheduledAt: '2026-12-02T01:00:00Z',
          location: 'Bến xe Miền Tây',
          contact: 'Minh Anh',
        },
      ]),
    )
  })
  await page.goto('/#home')
  await context.setOffline(true)
  await page
    .getByRole('navigation', { name: 'Điều hướng trợ năng' })
    .getByRole('button', { name: 'Vé & đơn', exact: true })
    .click()
  await expect(page.getByRole('heading', { name: 'Vé & đơn', exact: true })).toBeVisible()
  await page.getByRole('button', { name: /^Xem chi tiết / }).click()
  await expect(page.getByText('MIMI-TEST-123', { exact: true })).toBeVisible()
  await expect(
    page.getByText('Chưa phát hành vé hoặc mã QR sử dụng thực tế.', { exact: true }),
  ).toBeVisible()
  await page.getByRole('button', { name: /^Đọc thông tin / }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Chỗ A01' })).toContainText('Chỗ A01')
  await capture(page, 'tickets-offline')
})
test('settings keep focus inside dialog and persist the selected speech output', async ({
  page,
}) => {
  await page.goto('/#accessibility')
  await page.getByRole('button', { name: 'Cài đặt', exact: true }).click()
  await capture(page, 'settings-voice-off')
  await page.getByRole('switch', { name: 'Giọng trả lời của MiMi', exact: true }).check()
  await capture(page, 'settings-voice-on')
  await page.getByRole('button', { name: 'Đóng cài đặt', exact: true }).focus()
  await page.keyboard.press('Shift+Tab')
  await expect(
    page.getByRole('button', { name: 'Chuyển về chế độ thông thường', exact: false }),
  ).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Cài đặt', exact: true })).toBeFocused()
  await page.reload()
  await expect(
    page
      .getByRole('complementary', { name: 'Điều khiển hội thoại với MiMi' })
      .getByText('Giọng MiMi bật', { exact: true }),
  ).toBeVisible()
})
test('denied microphone and dropped connection offer recovery without claiming to listen', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'mimi.preferences.accessibilityOptions',
      JSON.stringify({ output: 'reader', autoStart: false }),
    )
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException('Denied', 'NotAllowedError')
    }
  })
  let disconnect: (() => void) | undefined
  await page.routeWebSocket('**/api/session', (socket) => {
    socket.send(
      JSON.stringify({
        version: 1,
        type: 'session.ready',
        sessionId: 'access-test',
        sequence: 1,
        turnId: null,
        capabilities: { llm: true, tts: false, stt: true, demoTools: true },
      }),
    )
    disconnect = () => socket.close()
  })
  await page.goto('/?ai=local#accessibility')
  await expect.poll(() => Boolean(disconnect)).toBe(true)
  await page.getByRole('button', { name: 'Bắt đầu trò chuyện', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText(/micro|quyền/i)
  await expect(page.getByText('Đang nghe bạn', { exact: true })).toHaveCount(0)
  await capture(page, 'microphone-denied')
  disconnect!()
  await expect(page.getByRole('button', { name: 'Thử kết nối lại', exact: true })).toBeVisible()
  await capture(page, 'disconnected')
  await page.getByRole('button', { name: 'Thử kết nối lại', exact: true }).click()
  await page
    .getByRole('navigation', { name: 'Điều hướng trợ năng' })
    .getByRole('button', { name: 'Vé & đơn', exact: true })
    .click()
  await expect(page.getByRole('heading', { name: 'Vé & đơn', exact: true })).toBeVisible()
})

test.describe('real microphone capture with mocked AI responses', () => {
  test('reader output listens for one turn and does not reopen mic over the spoken announcement', async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem(
        'mimi.preferences.accessibilityOptions',
        JSON.stringify({ output: 'reader', autoStart: false }),
      ),
    )
    let starts = 0
    let finishInput: () => void = () => {}
    let reply: () => void = () => {}
    await page.routeWebSocket('**/api/session', (socket) => {
      let sequence = 0
      const emit = (type: string, turnId: string | null, payload = {}) =>
        socket.send(
          JSON.stringify({
            ...payload,
            version: 1,
            sessionId: 'reader-turn',
            sequence: ++sequence,
            type,
            turnId,
          }),
        )
      emit('session.ready', null, {
        capabilities: { llm: true, stt: true, tts: true, demoTools: true },
      })
      socket.onMessage((raw) => {
        const packet = JSON.parse(String(raw))
        if (packet.type === 'audio.start') {
          starts++
          emit('state', packet.turnId, { state: 'listening' })
          finishInput = () => {
            emit('input.end', packet.turnId, { reason: 'speech-end' })
            emit('state', packet.turnId, { state: 'thinking' })
          }
          reply = () => {
            emit('assistant.final', packet.turnId, {
              text: 'MiMi tìm thấy hai lựa chọn. Bạn muốn nghe lựa chọn nào?',
            })
            emit('turn.end', packet.turnId)
          }
        }
      })
    })
    await page.goto('/?ai=local#accessibility')
    await expect(page.locator('[data-ai-connected=true]')).toBeVisible()
    await page.getByRole('button', { name: 'Bắt đầu trò chuyện', exact: true }).click()
    await expect(page.getByText('Đang nghe bạn', { exact: true })).toBeVisible()
    await capture(page, 'listening')
    finishInput()
    await expect(page.getByText('Đang xử lý', { exact: true })).toBeVisible()
    await capture(page, 'thinking')
    reply()
    await expect(
      page.getByRole('button', { name: 'Bắt đầu trò chuyện', exact: true }),
    ).toBeEnabled()
    await capture(page, 'answer')
    expect(starts).toBe(1)
    await page.getByRole('button', { name: 'Bắt đầu trò chuyện', exact: true }).click()
    await expect.poll(() => starts).toBe(2)
    await page.getByRole('button', { name: 'Tắt micro', exact: true }).click()
    await expect(page.getByText('Đang nghe bạn', { exact: true })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Kết thúc phiên', exact: true })).toBeEnabled()
    await page.getByRole('button', { name: 'Kết thúc phiên', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Kết thúc phiên', exact: true })).toBeDisabled()
  })
})

for (const width of [1280, 320]) {
  test(`keyboard starts at the main voice control and reveals input without losing focus at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 740 })
    await page.goto('/#accessibility')
    await expect(page.locator('#main-content')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(
      page.getByRole('button', { name: 'Bắt đầu trò chuyện', exact: true }),
    ).toBeFocused()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'Nhập yêu cầu', exact: true })).toBeFocused()
    await page.keyboard.press('Enter')
    await page
      .getByRole('textbox', { name: 'Yêu cầu của bạn', exact: true })
      .fill('Mình muốn đặt vé xe')
    await page.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click()
    await expect(page.locator('[data-bus-step=search]')).toBeVisible()
    await page.getByRole('button', { name: 'Về danh sách dịch vụ', exact: true }).click()
    await expect(
      page.getByRole('button', { name: 'Bắt đầu trò chuyện', exact: true }),
    ).toBeVisible()
  })
}

test('automatic microphone blocked by platform returns to a usable manual start', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'mimi.preferences.accessibilityOptions',
      JSON.stringify({ output: 'reader', autoStart: true }),
    )
    navigator.permissions.query = async () =>
      ({
        state: 'granted',
        onchange: null,
        addEventListener() {},
        removeEventListener() {},
        dispatchEvent() {
          return true
        },
        name: 'microphone',
      }) as PermissionStatus
    navigator.mediaDevices.getUserMedia = () => new Promise(() => {})
  })
  await page.routeWebSocket('**/api/session', (socket) =>
    socket.send(
      JSON.stringify({
        version: 1,
        type: 'session.ready',
        sessionId: 'autostart',
        sequence: 1,
        turnId: null,
        capabilities: { llm: true, stt: true, tts: false, demoTools: true },
      }),
    ),
  )
  await page.goto('/?ai=local#accessibility')
  await expect(page.getByRole('alert')).toContainText('Không thể tự mở micro')
  await expect(page.getByRole('button', { name: 'Bắt đầu trò chuyện', exact: true })).toBeEnabled()
  await expect(page.getByText('Đang nghe bạn', { exact: true })).toHaveCount(0)
})

for (const width of [1280, 320]) {
  test(`wallet filters count each service, recover from empty selection and retain keyboard focus at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.addInitScript(() => {
      localStorage.setItem('mimi.preferences.accessibility', 'true')
      localStorage.setItem(
        'mimi.demo.orders',
        JSON.stringify([
          {
            id: 'filter-film',
            kind: 'cinema',
            title: 'Vé phim đã lưu',
            detail: 'Phim và rạp đã chọn',
            amount: 85000,
            createdAt: '2026-12-01T00:00:00Z',
          },
          {
            id: 'filter-bus',
            kind: 'bus',
            title: 'Vé xe đã lưu',
            detail: 'Chỗ A01',
            amount: 290000,
            createdAt: '2026-12-01T01:00:00Z',
          },
        ]),
      )
    })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/#tickets')
    await expect(page.getByRole('heading', { name: 'Vé & đơn', exact: true })).toBeVisible()
    await expect(page.getByRole('listitem')).toHaveCount(2)
    if (width < 761) await page.getByRole('combobox', { name: 'Lọc vé và đơn' }).selectOption('bus')
    else {
      const filter = page.getByRole('button', { name: /Vé xe 1/ })
      await filter.focus()
      await filter.press('Enter')
      await expect(filter).toBeFocused()
    }
    await expect(page.getByRole('listitem')).toHaveCount(1)
    await expect(page.getByRole('heading', { name: 'Vé xe đã lưu', exact: true })).toBeVisible()
    if (width < 761)
      await page.getByRole('combobox', { name: 'Lọc vé và đơn' }).selectOption('food')
    else await page.getByRole('button', { name: /Đồ ăn & thức uống 0/ }).click()
    await expect(
      page.getByRole('heading', { name: 'Chưa có đơn ăn uống', exact: true }),
    ).toBeVisible()
    await capture(page, 'wallet-filter-empty')
    await page.getByRole('button', { name: 'Xem tất cả', exact: true }).click()
    await expect(page.getByRole('listitem')).toHaveCount(2)
    await capture(page, 'wallet-filter-all')
  })
}
async function signedReview(page: Page, service: 'cinema' | 'bus' | 'highlands') {
  await page.addInitScript(() => {
    localStorage.setItem('mimi.preferences.accessibility', 'true')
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
  await page.goto('/#accessibility')
  await page.getByRole('button', { name: 'Tự chọn dịch vụ', exact: true }).click()
  await page
    .getByRole('button', {
      name:
        service === 'cinema'
          ? 'Vé xem phim'
          : service === 'bus'
            ? 'Vé xe khách'
            : 'Highlands Coffee',
      exact: true,
    })
    .click()
  if (service === 'cinema') {
    await page.getByRole('button', { name: 'CGV', exact: true }).click()
    await page.getByRole('button', { name: /CGV Sư Vạn Hạnh/ }).click()
    await page.getByRole('button', { name: 'Chọn phim', exact: true }).click()
    await page.getByRole('button', { name: 'Chọn phim Dune: Phần Hai', exact: true }).click()
    await page.getByRole('button', { name: 'Xem suất chiếu', exact: true }).click()
    await page.getByRole('button', { name: /Ngày mai/ }).click()
    await page.getByRole('button', { name: /20:30/ }).click()
    if (page.viewportSize()!.width >= 1280) {
      await expect(page.getByRole('button', { name: 'Chọn ghế', exact: true })).toBeInViewport({
        ratio: 1,
      })
    }
    await capture(page, 'film-time')
    await page.getByRole('button', { name: 'Chọn ghế', exact: true }).click()
    await capture(page, 'film-seats')
    await page.locator('button[data-kind=vip]:enabled').first().click()
    await page.getByRole('button', { name: 'Chọn bắp nước', exact: true }).click()
    await page.getByRole('button', { name: 'Bỏ qua bắp nước', exact: true }).click()
  } else if (service === 'bus') {
    await page.getByLabel('Điểm đi', { exact: true }).selectOption('TP. Hồ Chí Minh')
    await page.getByLabel('Điểm đến', { exact: true }).selectOption('Đà Lạt')
    await page.getByRole('button', { name: 'Tìm chuyến', exact: true }).click()
    await page.getByRole('button', { name: 'Chọn chuyến', exact: true }).first().click()
    await page.getByRole('button', { name: 'Chỗ A01', exact: true }).click()
    await page.getByRole('button', { name: 'Chọn điểm đón trả', exact: true }).click()
    await page.getByRole('button', { name: /Bến xe Miền Tây/ }).click()
    await page.getByRole('button', { name: /Bến xe liên tỉnh Đà Lạt/ }).click()
    await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click()
  } else {
    await page.getByRole('button', { name: /Nguyễn Huệ/ }).click()
    await page.getByRole('button', { name: 'Chọn món', exact: true }).click()
    await page.getByRole('button', { name: 'Chọn Phin sữa đá', exact: true }).click()
    await page.getByLabel('Ít đá', { exact: true }).check()
    await page.getByRole('button', { name: 'Thêm vào giỏ', exact: true }).click()
    if (page.viewportSize()!.width < 761)
      await page.getByRole('button', { name: 'Xem giỏ hàng', exact: true }).click()
    await page.getByRole('button', { name: 'Kiểm tra đơn', exact: true }).click()
  }
}
for (const service of ['cinema', 'bus', 'highlands'] as const) {
  for (const width of [1280, 390]) {
    test(`review readback uses current ${service} choice without confirming or creating an order at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: width === 1280 ? 720 : 844 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await signedReview(page, service)
      await page.getByRole('button', { name: 'Đọc lại thông tin', exact: true }).click()
      const expected =
        service === 'cinema' ? 'Dune: Phần Hai' : service === 'bus' ? 'Chỗ A01' : 'Phin sữa đá'
      const announcement = page
        .getByRole('status')
        .filter({ hasText: service === 'bus' ? 'chỗ, A01' : expected })
      await expect(announcement).toContainText(
        service === 'bus'
          ? 'Tổng tiền 290.000'
          : service === 'cinema'
            ? 'Tổng tiền 85.000'
            : 'Tổng tiền 39.000',
      )
      await expect(
        page.getByRole('button', { name: 'Tiếp tục thanh toán', exact: true }),
      ).toBeVisible()
      expect(
        await page.evaluate(
          () => JSON.parse(localStorage.getItem('mimi.demo.orders') || '[]').length,
        ),
      ).toBe(0)
      await capture(page, `review-readback-${service}`)
      if (service === 'bus') {
        await page.getByRole('button', { name: 'Sửa chỗ', exact: true }).click()
        await page.getByRole('button', { name: 'Chỗ A02', exact: true }).click()
        await page.getByRole('button', { name: 'Chọn điểm đón trả', exact: true }).click()
        await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click()
        await page.getByRole('button', { name: 'Đọc lại thông tin', exact: true }).click()
        await expect(page.getByRole('status').filter({ hasText: 'chỗ, A01, A02' })).toContainText(
          'Tổng tiền 580.000',
        )
      }
    })
  }
}
