import { test, expect } from '@playwright/test'
import { registerAndOnboard } from './helpers/account'
import { captureUi } from './helpers/captureUi'
import { scheduleConflicts } from '../src/shared/lib/schedule'
import type { UiPatch } from '../src/shared/lib/uiActions'

test('cinema AI branch and movie choices advance even with repeated IDs and stale theaters step', async ({
  page,
}) => {
  test.skip(!process.env.MIMI_CALENDAR_E2E_URL)
  const url = process.env.MIMI_CALENDAR_E2E_URL!
  const branches = await (await page.request.get(`${url}/partner-cinema/cinestar/cinemas`)).json()
  const sinhVien = branches.find((b: { name: string }) => b.name.includes('Sinh Viên'))
  const quocThanh = branches.find((b: { name: string }) => b.name.includes('Quốc Thanh'))
  const movies = await (await page.request.get(`${url}/partner-cinema/cinestar/movies`)).json()
  const movie = movies.find((m: { title: string }) => m.title.includes('MẸ MÌN'))
  expect(movie).toBeTruthy()
  const actions: UiPatch[] = [
    { theater: sinhVien.name, step: 'theaters' },
    { step: 'theaters' },
    { theater: sinhVien.name, step: 'theaters' },
    { theater: quocThanh.name, movieId: `cinestar:${movie.id}`, step: 'theaters' },
    { step: 'theaters' },
    { theater: quocThanh.name, movieId: `cinestar:${movie.id}`, step: 'theaters' },
  ]
  let request = 0
  await page.routeWebSocket('**/api/session', (socket) => {
    let sequence = 0
    const emit = (type: string, turnId: string | null, extra = {}) =>
      socket.send(
        JSON.stringify({
          version: 1,
          type,
          sessionId: 'navigation-qa',
          sequence: ++sequence,
          turnId,
          ...extra,
        }),
      )
    emit('session.ready', null, {
      capabilities: { llm: true, tts: false, stt: false, demoTools: true },
    })
    socket.onMessage((raw) => {
      const event = JSON.parse(String(raw))
      if (event.type === 'turn.text') {
        emit('ui.proposal', event.turnId, {
          catalogVersion: 'mimi-sandbox-v1',
          service: 'cinema',
          surface: 'theaters',
        })
        if (event.text === 'Mình muốn đặt vé xem phim') {
          emit('assistant.final', event.turnId, { text: 'Bạn chọn rạp nhé.' })
          emit('turn.end', event.turnId)
          return
        }
        emit('ui.action', event.turnId, {
          catalogVersion: 'mimi-sandbox-v1',
          actionId: `navigation-${request}`,
          service: 'cinema',
          patch: actions[request++],
          expectedRevision: null,
        })
      }
      if (event.type === 'ui.result') {
        expect(event.ok, event.error).toBe(true)
        emit('assistant.final', event.turnId, { text: 'Đã áp dụng lựa chọn.' })
        emit('turn.end', event.turnId)
      }
    })
  })
  await page.goto(`${url}/#login`)
  await registerAndOnboard(page, '09' + String(Date.now()).slice(-8))
  await expect(page).toHaveURL(/#home$/)
  await page.goto(`${url}/?ai=local#voice`)
  await page.getByRole('button', { name: /Đặt vé xem phim/ }).click()
  async function say(text: string, step: string) {
    await page.getByRole('button', { name: /Nhập yêu cầu/ }).click()
    await page.getByLabel('Nhắn cho MiMi').fill(text)
    await page.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click()
    await expect(page.locator('[data-film-step]')).toHaveAttribute('data-film-step', step)
    await expect(page.getByRole('button', { name: /Nhập yêu cầu/ })).toBeEnabled()
  }
  await say('Chọn rạp Sinh Viên', 'movie')
  await say('Quay lại danh sách rạp', 'branch')
  await say('Chọn lại Sinh Viên', 'movie')
  await say('Chốt Mẹ Mìn ở Quốc Thanh', 'time')
  await say('Quay lại danh sách rạp', 'branch')
  await say('Chốt lại Mẹ Mìn ở Quốc Thanh', 'time')
  await captureUi(page, { path: '../artifacts/ui/cinema-navigation-times.png' })
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date())
  actions.push({ cinemaSearch: {
    movie: movie.title, date, complete: true,
    matches: [{ branchId: `cinestar:${quocThanh.id}`, movieId: `cinestar:${movie.id}`, theater: quocThanh.name, time: '18:15' }],
  } })
  await say('Mình muốn xem phim Mẹ Mìn hôm nay. Tìm giúp mình rạp có chiếu hôm nay.', 'time')
  const result = page.getByRole('region', { name: 'Rạp có suất chiếu phù hợp' })
  await expect(result).toContainText(movie.title)
  await expect(result).toContainText(quocThanh.name)
  await expect(page.getByRole('heading', { name: 'Tìm rạp theo phim', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Chọn ngày xem', exact: true })).toBeHidden()
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 950 })
    await expect(result).toBeVisible()
    expect(await result.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
    await captureUi(page, { path: `../artifacts/ui/cinema-search-${width}.png` })
  }
  await result.getByRole('button', { name: new RegExp(quocThanh.name.replace(/[()]/g, '\\$&')) }).click()
  await expect(result).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Chọn ngày xem', exact: true })).toBeVisible()
})

test('FUTA restores trip timeline and centers the real one-deck seat map on desktop and mobile', async ({
  page,
}) => {
  test.skip(!process.env.MIMI_CALENDAR_E2E_URL)
  test.setTimeout(120_000)
  const url = process.env.MIMI_CALENDAR_E2E_URL!
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${url}/#login`)
  await registerAndOnboard(page, '09' + String(Date.now()).slice(-8))
  await expect(page).toHaveURL(/#home$/)
  await page.goto(`${url}/#bus`)
  await page.getByLabel('Điểm đi', { exact: true }).selectOption('TP. Hồ Chí Minh')
  await page.getByLabel('Điểm đến', { exact: true }).selectOption('Cần Thơ')
  const date = await page.getByLabel('Ngày đi', { exact: true }).inputValue()
  const data = await (
    await page.request.get(
      `${url}/api/v1/partners/futa/trips?origin=${encodeURIComponent('TP. Hồ Chí Minh')}&destination=${encodeURIComponent('Cần Thơ')}&date=${date}&count=1`,
    )
  ).json()
  const trip = data.trips.find(
    (trip: { bus_type: { deck_count: number }; seats_available: number }) =>
      trip.bus_type.deck_count === 1 && trip.seats_available > 2,
  )
  expect(trip).toBeTruthy()
  await page.getByRole('button', { name: 'Tìm chuyến', exact: true }).click()
  const card = page.locator(`[data-trip-id="${trip.id}"]`)
  await expect(card).toBeVisible()
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 })
    const duration = card.getByText(
      `${Math.floor(trip.duration_minutes / 60)} giờ${trip.duration_minutes % 60 ? ` ${trip.duration_minutes % 60} phút` : ''}`,
      { exact: true },
    )
    const rect = await duration.boundingBox()
    expect(rect!.width).toBeGreaterThanOrEqual(64)
    expect(rect!.height).toBeLessThan(38)
    expect((await card.boundingBox())!.height).toBeLessThan(width > 760 ? 300 : 420)
    await card.scrollIntoViewIfNeeded()
    await captureUi(page, { path: `../artifacts/ui/futa-trips-restored-${width}.png` })
  }
  await page.setViewportSize({ width: 1440, height: 1000 })
  await card.getByRole('button', { name: 'Chọn chuyến', exact: true }).click()
  const panel = page.locator('[data-decks="1"]').first()
  const seat = panel.getByRole('button', { name: /^Chỗ [^,]+$/ }).first()
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 })
    const map = await seat.locator('..').locator('..').boundingBox()
    const outer = await panel.boundingBox()
    expect(Math.abs(map!.x + map!.width / 2 - outer!.x - outer!.width / 2)).toBeLessThan(3)
    expect(map!.width).toBeLessThanOrEqual(outer!.width)
    expect((await seat.boundingBox())!.width).toBeGreaterThanOrEqual(44)
    await panel.scrollIntoViewIfNeeded()
    await captureUi(page, { path: `../artifacts/ui/futa-seats-restored-${width}.png` })
  }
  await seat.click()
  await expect(panel).toContainText('Tổng tiền')
  await expect(panel.getByRole('button', { name: 'Chọn điểm đón trả', exact: true })).toBeEnabled()
})

test('Highlands uses the saved delivery address and preserves coordinates when adding detail', async ({
  page,
}) => {
  test.skip(!process.env.MIMI_CALENDAR_E2E_URL)
  const url = process.env.MIMI_CALENDAR_E2E_URL!
  await page.goto(`${url}/#login`)
  await registerAndOnboard(page, '09' + String(Date.now()).slice(-8))
  await expect(page).toHaveURL(/#home$/)
  const token = await page.evaluate(() => sessionStorage.getItem('mimi.session.token'))
  const headers = { Authorization: `Bearer ${token}` }
  const catalog = await (await page.request.get(`${url}/api/v1/partners/highlands/catalog`)).json()
  const store = catalog.stores.find(
    (item: { supports_delivery: boolean; is_open_now: boolean }) =>
      item.supports_delivery && item.is_open_now,
  )
  expect(store).toBeTruthy()
  const profile = await (await page.request.get(`${url}/api/v1/me`, { headers })).json()
  const address = profile.addresses[0]
  await page.request.put(`${url}/api/v1/me/addresses/${address.id}`, {
    headers,
    data: {
      label: address.label,
      detail: address.detail,
      area: address.area,
      location: { latitude: store.latitude, longitude: store.longitude, accuracy: 10 },
    },
  })
  await page.goto(`${url}/#highlands`)
  await page.reload()
  await page.getByRole('button', { name: 'Giao hàng', exact: true }).click()
  await expect(page.getByRole('combobox', { name: 'Địa chỉ nhận món', exact: true })).toHaveValue(
    address.id,
  )
  await expect(
    page.getByRole('button', { name: 'Dùng vị trí hiện tại cho địa chỉ này' }),
  ).toHaveCount(0)
  await page.getByLabel('Thông tin bổ sung', { exact: true }).fill('Tầng 2, phòng 201')
  await captureUi(page, { path: '../artifacts/ui/highlands-saved-delivery-address.png' })
  await page.getByRole('button').filter({ hasText: store.name }).first().click()
  const sync = page.waitForRequest(
    (request) => request.url().endsWith('/highlands/cart') && request.method() === 'PUT',
  )
  await page.getByRole('button', { name: 'Chọn món', exact: true }).click()
  const body = (await sync).postDataJSON()
  expect(body.address.address_line).toContain('Tầng 2, phòng 201')
  expect(body.address.latitude).toBe(store.latitude)
  expect(body.address.longitude).toBe(store.longitude)
  await expect(page.locator('[data-food-step]')).toHaveAttribute('data-food-step', 'menu')
})

test('Highlands photographs stay in cards and customizations remain reachable', async ({
  page,
}) => {
  test.skip(!process.env.MIMI_CALENDAR_E2E_URL)
  const url = process.env.MIMI_CALENDAR_E2E_URL!
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${url}/#login`)
  await registerAndOnboard(page, '09' + String(Date.now()).slice(-8))
  await expect(page).toHaveURL(/#home$/)
  await page.goto(`${url}/#highlands`)
  const catalog = await (await page.request.get(`${url}/api/v1/partners/highlands/catalog`)).json()
  const store = catalog.stores.find(
    (item: { supports_pickup: boolean; is_open_now: boolean }) =>
      item.supports_pickup && item.is_open_now,
  )
  await page.getByRole('button').filter({ hasText: store.name }).first().click()
  await page.getByRole('button', { name: 'Chọn món', exact: true }).click()
  const surface = page.locator('[data-food-step]')
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 })
    const product = surface.locator('article').first()
    await product.scrollIntoViewIfNeeded()
    const image = product.locator('img')
    await expect(image).toBeVisible()
    await image.evaluate((img: HTMLImageElement) => img.decode())
    const picture = (await image.boundingBox())!
    const card = (await product.boundingBox())!
    const title = (await product.locator('h2').boundingBox())!
    expect(picture.y + picture.height <= title.y || picture.x + picture.width <= title.x).toBe(true)
    expect(picture.x + picture.width).toBeLessThanOrEqual(card.x + card.width)
    expect(picture.y + picture.height).toBeLessThanOrEqual(card.y + card.height)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await captureUi(page, { path: `../artifacts/ui/highlands-fixed-menu-${width}.png` })
    await product.getByRole('button', { name: /^Chọn/ }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(
      true,
    )
    await captureUi(page, { path: `../artifacts/ui/highlands-fixed-editor-${width}.png` })
    const save = dialog.getByRole('button', { name: 'Lưu vào giỏ', exact: true })
    await save.scrollIntoViewIfNeeded()
    await expect(save).toBeVisible()
    await captureUi(page, { path: `../artifacts/ui/highlands-fixed-editor-bottom-${width}.png` })
    await dialog.getByRole('button', { name: 'Hủy', exact: true }).click()
    await expect(dialog).toHaveCount(0)
  }
})

test.use({
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
})

test.describe('persistent microphone conversation', () => {
  test('keeps calling after STT errors and reconnects, then stops only when the user ends it', async ({
    page,
  }) => {
    test.skip(!process.env.MIMI_CALENDAR_E2E_URL)
    test.setTimeout(45_000)
    const url = process.env.MIMI_CALENDAR_E2E_URL!
    let recordings = 0
    let connections = 0
    await page.routeWebSocket('**/api/session', (socket) => {
      const sessionId = `persistent-${++connections}`
      let sequence = 0
      const emit = (type: string, turnId: string | null, payload = {}) =>
        socket.send(
          JSON.stringify({ version: 1, sessionId, sequence: ++sequence, turnId, type, ...payload }),
        )
      emit('session.ready', null, {
        capabilities: { stt: true, tts: false, llm: true, demoTools: true },
      })
      socket.onMessage((raw) => {
        const event = JSON.parse(String(raw))
        if (event.type !== 'audio.start') return
        recordings++
        if (recordings === 1) {
          emit('input.end', event.turnId)
          emit('error', event.turnId, { code: 'STT_BUSY' })
          emit('turn.end', event.turnId)
        } else if (recordings === 2) {
          emit('input.end', event.turnId)
          emit('error', event.turnId, { code: 'TTS_FAILED' })
          emit('turn.end', event.turnId)
        } else if (recordings === 3) {
          emit('input.end', event.turnId)
          emit('assistant.final', event.turnId, { text: 'MiMi vẫn ở đây, bạn nói tiếp nhé.' })
          emit('turn.end', event.turnId)
        } else if (recordings === 4) socket.close({ code: 1011, reason: 'temporary disconnect' })
      })
    })
    await page.goto(`${url}/?ai=local#login`)
    await registerAndOnboard(page, '09' + String(Date.now()).slice(-8))
    await expect(page).toHaveURL(/#home$/)
    const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
    await expect(card).toHaveAttribute('data-ai-connected', 'true')
    await card.getByRole('button', { name: 'Hỏi MiMi ngay', exact: true }).click()
    await expect.poll(() => recordings, { timeout: 20_000 }).toBeGreaterThanOrEqual(5)
    expect(connections).toBeGreaterThanOrEqual(2)
    await expect(
      card.getByRole('button', { name: 'Kết thúc cuộc nói chuyện', exact: true }),
    ).toBeVisible()
    await expect(card).toHaveAttribute('data-voice-state', 'listening')
    await card.getByRole('button', { name: 'Kết thúc cuộc nói chuyện', exact: true }).click()
    await expect(card.getByRole('button', { name: 'Hỏi MiMi ngay', exact: true })).toBeVisible()
    const stopped = recordings
    await page.waitForTimeout(1800)
    expect(recordings).toBe(stopped)
  })
})

test('MiMi explains connection and slow first response, then clears waiting on reply or cancel', async ({
  page,
}) => {
  test.skip(!process.env.MIMI_CALENDAR_E2E_URL)
  const url = process.env.MIMI_CALENDAR_E2E_URL!
  let ready = () => {}
  let reply = () => {}
  let sequence = 0
  await page.routeWebSocket('**/api/session', (socket) => {
    const emit = (type: string, turnId: string | null, payload = {}) =>
      socket.send(
        JSON.stringify({
          version: 1,
          sessionId: 'waiting-test',
          sequence: ++sequence,
          turnId,
          type,
          ...payload,
        }),
      )
    ready = () =>
      emit('session.ready', null, {
        capabilities: { stt: false, tts: false, llm: true, demoTools: true },
      })
    socket.onMessage((raw) => {
      const event = JSON.parse(String(raw))
      if (event.type === 'turn.text') {
        emit('state', event.turnId, { state: 'thinking' })
        reply = () => {
          emit('assistant.final', event.turnId, { text: 'MiMi đã nhận yêu cầu của bạn.' })
          emit('turn.end', event.turnId)
        }
      }
    })
  })
  await page.goto(`${url}/?ai=local#login`)
  await registerAndOnboard(page, '09' + String(Date.now()).slice(-8))
  await expect(page).toHaveURL(/#home$/)
  const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await card.getByRole('button', { name: 'Hỏi MiMi ngay', exact: true }).click()
  await expect(card.getByRole('status')).toContainText('MiMi đang kết nối')
  ready()
  await expect(card).toHaveAttribute('data-ai-connected', 'true')
  await card.getByLabel('Yêu cầu cho trợ lý').fill('Mình muốn hỏi một câu mới')
  await card.getByRole('button', { name: 'Gửi cho trợ lý', exact: true }).click()
  await expect(card.getByRole('status')).toContainText('Bạn đợi MiMi xíu nha', { timeout: 6000 })
  await captureUi(page, { path: '../artifacts/ui/mimi-first-response-waiting.png' })
  reply()
  await expect(card.getByRole('status')).not.toContainText('Bạn đợi MiMi xíu nha')
  await card.getByLabel('Yêu cầu cho trợ lý').fill('Một câu hỏi mới khác')
  await card.getByRole('button', { name: 'Gửi cho trợ lý', exact: true }).click()
  await expect(card.getByRole('status')).toContainText('Bạn đợi MiMi xíu nha', { timeout: 6000 })
  await card.getByRole('button', { name: 'Dừng phản hồi', exact: true }).click()
  await expect(card.getByRole('status')).not.toContainText('Bạn đợi MiMi xíu nha')
})

test('calendar layout and Vietnamese picker work on desktop and mobile', async ({ page }) => {
  test.skip(!process.env.MIMI_CALENDAR_E2E_URL)
  const url = process.env.MIMI_CALENDAR_E2E_URL!
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${url}/#login`)
  await registerAndOnboard(page, '09' + String(Date.now()).slice(-8))
  await expect(page).toHaveURL(/#home$/)
  await page.goto(`${url}/#calendar`)
  await page.evaluate(() => document.fonts.ready)
  await captureUi(page, { path: '../artifacts/ui/calendar-redesign-empty.png', fullPage: true })
  await page.getByRole('button', { name: 'Thêm lịch', exact: true }).click()
  await page.getByLabel('Nội dung', { exact: true }).fill('Họp nhóm sản phẩm MiMi')
  await page.getByRole('button', { name: 'Chọn ngày bắt đầu', exact: true }).click()
  await expect(
    page.getByRole('group', { name: 'Lịch chọn ngày bắt đầu', exact: true }),
  ).toBeVisible()
  await captureUi(page, { path: '../artifacts/ui/calendar-redesign-picker.png', fullPage: true })
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Chọn ngày bắt đầu', exact: true })).toBeFocused()
  await page.getByLabel('Bắt đầu', { exact: true }).fill('04/12/2099')
  await page.getByLabel('Giờ bắt đầu', { exact: true }).fill('17:00')
  await page.getByLabel('Kết thúc', { exact: true }).fill('04/12/2099')
  await page.getByLabel('Giờ kết thúc', { exact: true }).fill('16:00')
  await page.getByRole('button', { name: 'Lưu lịch', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Giờ kết thúc phải sau')
  await page.getByLabel('Giờ kết thúc', { exact: true }).fill('18:45')
  await captureUi(page, { path: '../artifacts/ui/calendar-redesign-editor.png', fullPage: true })
  await page.getByRole('button', { name: 'Lưu lịch', exact: true }).click()
  await expect(page.locator('article')).toContainText('17:00')
  await captureUi(page, { path: '../artifacts/ui/calendar-redesign-desktop.png', fullPage: true })
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    await captureUi(page, {
      path: `../artifacts/ui/calendar-redesign-${width}.png`,
      fullPage: true,
    })
    await page.getByRole('button', { name: 'Sửa', exact: true }).click()
    await page.getByRole('button', { name: 'Chọn ngày kết thúc', exact: true }).click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await captureUi(page, {
      path: `../artifacts/ui/calendar-redesign-form-${width}.png`,
      fullPage: true,
    })
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Hủy', exact: true }).click()
  }
  await page.getByRole('button', { name: 'Đã xong', exact: true }).click()
  await expect(page.locator('article')).toHaveCount(0)
  await page.getByRole('button', { name: /^Đã xong 1$/ }).click()
  await expect(page.locator('article')).toContainText('Họp nhóm sản phẩm MiMi')
})

test('FUTA derives passenger count from selected seats without a passenger field', async ({
  page,
}) => {
  test.skip(!process.env.MIMI_CALENDAR_E2E_URL)
  const url = process.env.MIMI_CALENDAR_E2E_URL!
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${url}/#login`)
  await registerAndOnboard(page, '09' + String(Date.now()).slice(-8))
  await expect(page).toHaveURL(/#home$/)
  await page.goto(`${url}/#bus`)
  await expect(page.getByLabel('Số khách', { exact: true })).toHaveCount(0)
  await page.getByLabel('Điểm đi', { exact: true }).selectOption('TP. Hồ Chí Minh')
  await page.getByLabel('Điểm đến', { exact: true }).selectOption('Đà Lạt')
  await page.getByRole('button', { name: 'Tìm chuyến', exact: true }).click()
  await page.getByRole('button', { name: 'Chọn chuyến', exact: true }).first().click()
  const available = page.getByRole('button', { name: /^Chỗ [^,]+$/ }).filter({ visible: true })
  await available.nth(0).click()
  await available.nth(1).click()
  await expect(page.locator('[data-bus-step]')).toContainText('2 chỗ')
  const held = page.waitForRequest(
    (request) => request.url().endsWith('/futa/hold') && request.method() === 'POST',
  )
  await page
    .getByRole('button', { name: /Điểm đón|Chọn điểm|Tiếp tục/ })
    .last()
    .click()
  expect((await held).postDataJSON().count).toBe(2)
  await expect(page.locator('[data-bus-step]')).toHaveAttribute('data-bus-step', 'stops')
  const token = await page.evaluate(() => sessionStorage.getItem('mimi.session.token'))
  await page.request.delete(`${url}/api/v1/partners/session`, {
    headers: { Origin: url, Authorization: `Bearer ${token}` },
  })
  await captureUi(page, { path: '../artifacts/ui/futa-derived-passengers.png', fullPage: true })
})

test('guests browse home and must authenticate before service use or microphone access', async ({
  page,
}) => {
  test.skip(!process.env.MIMI_CALENDAR_E2E_URL)
  const url = process.env.MIMI_CALENDAR_E2E_URL!
  const sockets: string[] = []
  page.on('websocket', (socket) => {
    if (socket.url().includes('/api/session')) sockets.push(socket.url())
  })
  await page.addInitScript(() => {
    localStorage.setItem('mimi.demo.signedIn', 'true')
    Object.assign(window, { guestMicRequests: 0 })
    navigator.mediaDevices.getUserMedia = async () => {
      const state = window as unknown as { guestMicRequests: number }
      state.guestMicRequests++
      throw new Error('A guest must not open the microphone')
    }
  })
  await page.goto(`${url}/?ai=local#home`)
  await expect(page.locator('.service-directory, .home-page')).toBeVisible()
  await expect(page.locator('[data-film-step], [data-bus-step], [data-food-step]')).toHaveCount(0)
  await page.locator('.ask-bar').click()
  await expect(page.getByRole('heading', { name: 'Đăng nhập', exact: true })).toBeVisible()
  for (const route of [
    'cinema',
    'highlands',
    'food',
    'bus',
    'voice',
    'accessibility',
    'seats',
    'checkout',
    'calendar',
    'tickets',
    'profile',
  ]) {
    await page.goto(`${url}/?ai=local#${route}`)
    await expect(page.getByRole('heading', { name: 'Đăng nhập', exact: true })).toBeVisible()
    await expect(page.locator('[data-film-step], [data-bus-step], [data-food-step]')).toHaveCount(0)
  }
  expect(sockets).toHaveLength(0)
  expect(
    await page.evaluate(() => (window as unknown as { guestMicRequests: number }).guestMicRequests),
  ).toBe(0)
  expect(
    (
      await page.request.post(`${url}/api/v1/partners/session`, { headers: { Origin: url } })
    ).status(),
  ).toBe(401)
  await page.goto(`${url}/?ai=local#bus`)
  await registerAndOnboard(page, '09' + String(Date.now()).slice(-8))
  await expect(page).toHaveURL(/#bus$/)
  await expect(page.locator('[data-bus-step]')).toHaveCount(1)
  const token = await page.evaluate(() => sessionStorage.getItem('mimi.session.token'))
  expect(
    (
      await page.request.post(`${url}/api/v1/partners/session`, {
        headers: { Origin: url, Authorization: `Bearer ${token}` },
      })
    ).status(),
  ).toBe(200)
})

test('calendar checks intervals, completed events and the 30 minute buffer', () => {
  const item = {
    id: 'a',
    text: 'Họp',
    at: '2030-12-03T17:00:00+07:00',
    endAt: '2030-12-03T18:45:00+07:00',
    done: false,
  }
  expect(scheduleConflicts([item], '2030-12-03T19:00:00+07:00')).toHaveLength(1)
  expect(scheduleConflicts([item], '2030-12-03T20:30:00+07:00')).toHaveLength(0)
  expect(scheduleConflicts([{ ...item, done: true }], '2030-12-03T19:00:00+07:00')).toHaveLength(0)
  expect(scheduleConflicts([item], 'invalid')).toHaveLength(0)
})

test('real API saves calendar, restores login and isolates accounts', async ({ page, browser }) => {
  test.skip(
    !process.env.MIMI_CALENDAR_E2E_URL,
    'Requires an isolated real MiMi backend and frontend.',
  )
  const url = process.env.MIMI_CALENDAR_E2E_URL!
  const phone = '09' + String(Date.now()).slice(-8)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${url}/#login`)
  await registerAndOnboard(page, phone)
  await expect(page).toHaveURL(/#home$/)
  const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  if ((await card.locator('details').getAttribute('open')) === null)
    await card.locator('summary').click()
  await card.getByRole('button', { name: 'Thêm việc' }).click()
  await card.getByLabel('Nội dung việc').fill('Họp nhóm sản phẩm')
  await card.getByLabel('Thời gian', { exact: true }).fill('2099-12-03T17:00')
  await card.getByLabel('Kết thúc (tùy chọn)').fill('2099-12-03T18:45')
  await card.getByRole('button', { name: 'Lưu việc' }).click()
  await expect(card.locator('li')).toContainText('Họp nhóm sản phẩm')
  await page.reload()
  await expect(card).toBeVisible()
  if ((await card.locator('details').getAttribute('open')) === null)
    await card.locator('summary').click()
  await expect(card.locator('li')).toContainText('Họp nhóm sản phẩm')
  await card.locator('li').scrollIntoViewIfNeeded()
  await captureUi(page, { path: '../artifacts/ui/personal-calendar-desktop.png' })
  await page.goto(`${url}/#calendar`)
  await expect(page.getByRole('heading', { name: 'Lịch cá nhân', exact: true })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.getByRole('button', { name: 'Thêm lịch', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Thêm lịch', exact: true }).click()
  await page.getByLabel('Nội dung', { exact: true }).fill('Khám sức khỏe')
  await page.getByLabel('Bắt đầu', { exact: true }).fill('04/12/2099')
  await page.getByLabel('Giờ bắt đầu', { exact: true }).fill('09:00')
  await page.getByLabel('Kết thúc', { exact: true }).fill('04/12/2099')
  await page.getByLabel('Giờ kết thúc', { exact: true }).fill('10:00')
  await page.getByRole('button', { name: 'Lưu lịch', exact: true }).click()
  await expect(page.locator('article').filter({ hasText: 'Khám sức khỏe' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page
    .locator('article')
    .filter({ hasText: 'Khám sức khỏe' })
    .getByRole('button', { name: 'Xóa', exact: true })
    .click()
  if (await page.getByRole('button', { name: 'Xác nhận xóa', exact: true }).isVisible())
    await page.getByRole('button', { name: 'Xác nhận xóa', exact: true }).click()
  await expect(page.locator('article').filter({ hasText: 'Khám sức khỏe' })).toHaveCount(0)
  await captureUi(page, { path: '../artifacts/ui/personal-calendar-mobile.png' })
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto(`${url}/#home`)
  if ((await card.locator('details').getAttribute('open')) === null)
    await card.locator('summary').click()
  const token = await page.evaluate(() => sessionStorage.getItem('mimi.session.token'))
  const list = await page.request.get(`${url}/api/v1/me/reminders`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const [event] = await list.json()
  expect(event.endAt).toBeTruthy()
  const stranger = await browser.newContext()
  const unauthorized = await stranger.request.get(`${url}/api/v1/me/reminders/${event.id}`)
  expect(unauthorized.status()).toBe(401)
  await stranger.close()
  await card.getByRole('button', { name: 'Sửa việc Họp nhóm sản phẩm' }).click()
  await card.getByLabel('Nội dung việc').fill('Họp nhóm đã sửa')
  await card.getByRole('button', { name: 'Lưu việc' }).click()
  await expect(card.locator('li')).toContainText('Họp nhóm đã sửa')
  await card.locator('li input[type=checkbox]').click()
  await expect(card.locator('li input[type=checkbox]')).toBeChecked()
  await card.getByRole('button', { name: 'Xóa việc Họp nhóm đã sửa' }).click()
  await expect(card.locator('li')).toHaveCount(0)
})
