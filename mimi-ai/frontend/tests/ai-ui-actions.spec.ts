import { test, expect, type Page } from '@playwright/test'
import { captureUi } from './helpers/captureUi'

type Patch = Record<string, unknown>

// Fixture tests stay reproducible even when local cinema servers are running.
test.beforeEach(async ({ page }) => {
  await page.route('**/partner-cinema/**', (route) => route.fulfill({ status: 503 }))
})

test('cinema sandbox IDs share AI state and never expose fixture seats while API is unavailable', async ({
  page,
}) => {
  const date = futureDay(1)
  let seatsReady = false
  await page.route('**/partner-cinema/**', async (route) => {
    const url = new URL(route.request().url())
    let body: unknown = []
    if (url.pathname === '/partner-cinema/cinestar/cinemas')
      body = [{ id: 101, name: 'Cinestar Sandbox', active: true, city: 'TP. Hồ Chí Minh' }]
    if (url.pathname === '/partner-cinema/cinestar/movies')
      body = [{ id: 301, title: 'Phim sandbox mới', status: 'NOW_SHOWING', durationMinutes: 100 }]
    if (url.pathname === '/partner-cinema/cinestar/showtimes')
      body = [
        { id: 501, movieId: 301, startsAt: `${date}T22:45:00+07:00`, capacity: 20, booked: 0 },
      ]
    if (url.pathname.endsWith('/501/seats')) {
      while (!seatsReady) await new Promise((resolve) => setTimeout(resolve, 20))
      body = {
        seats: [
          { id: 1, row: 'G', number: 5, type: 'VIP', state: 'AVAILABLE', price: 100000 },
          { id: 2, row: 'G', number: 6, type: 'VIP', state: 'AVAILABLE', price: 100000 },
          { id: 3, row: 'G', number: 7, type: 'VIP', state: 'BOOKED', price: 100000 },
        ],
      }
    }
    await route.fulfill({ json: body })
  })
  const actions: Patch[] = [{ theater: 'Cinestar Sandbox', step: 'movies' }]
  const ai = await fixture(page, 'cinema', actions)
  // Open the task first; catalog requests are asynchronous.
  actions[0] = { step: 'theaters' }
  await ai.start('Mở đặt vé phim')
  await expect
    .poll(() => ai.contexts.at(-1)?.state.availableBranches)
    .toEqual(expect.arrayContaining([expect.objectContaining({ id: 'cinestar:101' })]))
  actions.push({ theater: 'Cinestar Sandbox', step: 'movies' })
  await ai.send('Chọn Cinestar Sandbox')
  await expect(
    page.getByRole('button', { name: 'Chọn phim Phim sandbox mới', exact: true }),
  ).toBeVisible()
  actions.push({ movieId: 'cinestar:301', date, time: '22:45', step: 'seats' })
  await ai.send('Chọn phim sandbox mới ngày mai lúc 22:45')
  expect(ai.results.at(-1)?.ok).toBe(true)
  await expect(page.locator('[data-film-step=seat]')).toBeVisible()
  expect(ai.contexts.at(-1)?.state.seatInventory).toBeNull()
  actions.push({ seats: ['D5', 'D6'] })
  await ai.send('Chọn D5 D6')
  expect(ai.results.at(-1)?.ok).toBe(false)
  seatsReady = true
  await expect
    .poll(() => ai.contexts.at(-1)?.state.seatInventory)
    .toEqual(
      expect.objectContaining({
        rows: ['G'],
        available: ['G5', 'G6'],
      }),
    )
  actions.push({ suggestedSeats: ['G5', 'G6'], suggestionReason: 'Hai ghế liền nhau.' })
  await ai.send('Gợi ý hai ghế trống')
  expect(ai.results.at(-1)?.ok).toBe(true)
  expect(ai.contexts.at(-1)?.state.seats).toEqual([])
  await page
    .getByRole('region', { name: 'Gợi ý ghế từ MiMi' })
    .getByRole('button', { name: 'Chọn ghế này' })
    .click()
  await expect.poll(() => ai.contexts.at(-1)?.state.seats).toEqual(['G5', 'G6'])
})
async function fixture(page: Page, service: string, actions: Patch[]) {
  const contexts: { service: string; revision: number; state: Record<string, unknown> }[] = []
  const results: { ok: boolean; error?: string }[] = []
  let requests = 0
  let stale = false
  await page.routeWebSocket('**/api/session', (socket) => {
    let sequence = 0
    const emit = (type: string, turnId: string | null, payload = {}) =>
      socket.send(
        JSON.stringify({
          ...payload,
          version: 1,
          sessionId: 'ui-fixture',
          sequence: ++sequence,
          type,
          turnId,
        }),
      )
    emit('session.ready', null, {
      capabilities: { llm: true, tts: false, stt: false, demoTools: true },
    })
    socket.onMessage((raw) => {
      const packet = JSON.parse(String(raw))
      if (packet.type === 'ui.context') contexts.push(packet)
      if (packet.type === 'turn.text') {
        const initial = requests === 0
        const patch = actions[requests++]!
        if (initial)
          emit('ui.proposal', packet.turnId, {
            catalogVersion: 'mimi-sandbox-v1',
            service,
            surface: service === 'bus' ? 'search' : service === 'cinema' ? 'theaters' : 'menu',
          })
        emit('ui.action', packet.turnId, {
          catalogVersion: 'mimi-sandbox-v1',
          service,
          actionId: `action${requests}`,
          patch,
          expectedRevision: initial ? null : contexts.at(-1)!.revision - (stale ? 1 : 0),
        })
      }
      if (packet.type === 'ui.result') {
        results.push(packet)
        emit('assistant.final', packet.turnId, {
          text: packet.ok
            ? 'Đã cập nhật lựa chọn trên giao diện.'
            : 'Mình chưa đổi được lựa chọn này.',
        })
        emit('turn.end', packet.turnId)
      }
    })
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?ai=local#home')
  const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await expect(card).toHaveAttribute('data-ai-connected', 'true')
  return {
    contexts,
    results,
    stale: () => {
      stale = true
    },
    async start(text: string) {
      await card.getByLabel('Yêu cầu cho trợ lý').fill(text)
      await card.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
      await expect(page).toHaveURL(/#voice$/)
      await expect.poll(() => results.length).toBe(1)
    },
    async send(text: string) {
      const before = results.length
      await page.getByRole('button', { name: 'Nhập yêu cầu', exact: true }).click()
      await page.getByRole('textbox', { name: 'Nhắn cho MiMi' }).fill(text)
      await page.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click()
      await expect.poll(() => results.length).toBe(before + 1)
    },
  }
}
function futureDay(offset: number) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

test('bus voice actions preserve manual dates and show unsupported-route empty state', async ({
  page,
}) => {
  const date = futureDay(5),
    manual = futureDay(6)
  const ai = await fixture(page, 'bus', [
    { origin: 'Đà Lạt', destination: 'Vũng Tàu', date, count: 2, step: 'search' },
    { count: 3 },
    { step: 'trips' },
    { origin: 'TP. Hồ Chí Minh', destination: 'Đà Lạt', step: 'trips' },
  ])
  await ai.start('Đặt vé xe, đổi chiều Đà Lạt đi Sài Gòn ngày 5 tháng 12 cho hai người')
  await expect(page.getByRole('combobox', { name: 'Điểm đi', exact: true })).toHaveValue('Đà Lạt')
  await expect(page.getByRole('combobox', { name: 'Điểm đến', exact: true })).toHaveValue(
    'Vũng Tàu',
  )
  await expect(page.locator('input[name=departureDate]')).toHaveValue(date)
  await page.locator('input[name=departureDate]').fill(manual)
  await expect.poll(() => ai.contexts.at(-1)?.state.date).toBe(manual)
  await ai.send('Đổi thành ba người')
  expect(ai.contexts.at(-1)?.state.date).toBe(manual)
  await expect(page.locator('input[name=departureDate]')).toHaveValue(manual)
  await ai.send('Tìm chuyến nhé')
  await expect(page.getByRole('heading', { name: 'Chưa có chuyến cho hành trình này' })).toBeVisible()
  expect(ai.contexts.at(-1)?.state.availableTripIds).toEqual([])
  await ai.send('Đổi lại chiều Sài Gòn đi Đà Lạt rồi tìm chuyến')
  await expect(page.getByRole('button', { name: 'Chọn chuyến', exact: true })).toHaveCount(3)
  expect(ai.results.every((r) => r.ok)).toBe(true)
  await captureUi(page, { path: '../artifacts/ui/ai-bus-context.png' })
})

test('cinema actions select theater/movie/time/seats and manual choices become model context', async ({
  page,
}) => {
  const actions: Patch[] = [
    {
      theater: 'Cinestar Quốc Thanh',
      movieId: 'dune',
      date: futureDay(1),
      time: '20:30',
      step: 'seats',
    },
  ]
  const ai = await fixture(page, 'cinema', actions)
  await ai.start('Đặt vé xem phim Dune ở rạp Quốc Thanh')
  await expect(page.locator('[data-film-step=seat]')).toBeVisible()
  const pair = () =>
    (ai.contexts.at(-1)!.state.seatInventory as { available: string[] }).available
      .filter((id) => id.startsWith('E'))
      .slice(0, 2)
  const first = pair()
  actions.push({ seats: first })
  await ai.send('Chọn hai ghế trống')
  expect(ai.contexts.at(-1)?.state.seats).toEqual(first)
  actions.push({ theater: 'Cinestar Sinh Viên', step: 'times' })
  await ai.send('Đổi sang rạp Sinh Viên')
  await expect(page.locator('[data-film-step=time]')).toBeVisible()
  expect(ai.contexts.at(-1)?.state.seats).toEqual([])
  await page.getByRole('button', { name: /20:30/ }).click()
  await page.getByRole('button', { name: 'Chọn ghế', exact: true }).click()
  await expect.poll(() => ai.contexts.at(-1)?.state.time).toBe('20:30')
  const second = pair()
  actions.push({ seats: second, step: 'review' })
  await ai.send('Chọn hai ghế rồi xem lại')
  await expect(page.locator('[data-film-step=review]')).toBeVisible()
  expect(ai.contexts.at(-1)?.state.seats).toEqual(second)
  expect(ai.results.every((r) => r.ok)).toBe(true)
  await captureUi(page, { path: '../artifacts/ui/ai-cinema-context.png' })
})

test('Highlands validates receiving context and ambiguous variants before applying AI actions', async ({
  page,
}) => {
  const ai = await fixture(page, 'highlands', [
    { productId: 'coffee', quantity: 2 },
    { productId: 'coffee', quantity: 2 },
    { productId: 'coffee', quantity: 4 },
    { step: 'review' },
  ])
  await ai.start('Đặt Highlands hai ly phin sữa đá')
  expect(ai.results.at(-1)).toMatchObject({ ok: false, error: 'RECEIPT_REQUIRED' })
  await page.getByRole('button', { name: /Nguyễn Huệ/ }).click()
  await page.getByRole('button', { name: 'Chọn món', exact: true }).click()
  await ai.send('Thêm hai ly phin sữa đá')
  await expect
    .poll(() => (ai.contexts.at(-1)?.state.cart as Record<string, number>)?.coffee)
    .toBe(2)
  await page.getByRole('button', { name: 'Chọn Phin sữa đá', exact: true }).click()
  await page.locator('input[name=size][value=L]').check()
  await page.getByRole('button', { name: 'Thêm vào giỏ', exact: true }).click()
  await ai.send('Đổi thành bốn ly phin sữa đá')
  expect(ai.results.at(-1)).toMatchObject({ ok: false, error: 'AMBIGUOUS_ITEM_VARIANT' })
  await expect
    .poll(() => (ai.contexts.at(-1)?.state.cart as Record<string, number>)?.coffee)
    .toBe(3)
  await ai.send('Cho mình kiểm tra đơn')
  await expect(
    page.getByRole('button', { name: 'Đăng nhập để tiếp tục', exact: true }),
  ).toBeVisible()
  expect(ai.results.at(-1)).toMatchObject({ ok: true })
})

test('stale context and invalid actions never overwrite newer manual choices', async ({ page }) => {
  const date = futureDay(1),
    manual = futureDay(2)
  const ai = await fixture(page, 'bus', [{ date }, { date }, { step: 'payment' }])
  await ai.start('Đặt vé xe ngày mai')
  await page.locator('input[name=departureDate]').fill(manual)
  await expect.poll(() => ai.contexts.at(-1)?.state.date).toBe(manual)
  ai.stale()
  await ai.send('Đổi về ngày mai')
  expect(ai.results.at(-1)).toMatchObject({ ok: false, error: 'STALE_UI_CONTEXT' })
  await expect(page.locator('input[name=departureDate]')).toHaveValue(manual)
  await ai.send('Thử thao tác không được hỗ trợ')
  expect(ai.results.at(-1)).toMatchObject({ ok: false, error: 'INVALID_UI_ACTION' })
  await expect(page.locator('input[name=departureDate]')).toHaveValue(manual)
})

test('live DeepSeek updates the actual Calling bus form across two turns', async ({ page }) => {
  test.skip(process.env.MIMI_LIVE_UI !== '1', 'Opt-in: calls the running local DeepSeek backend')
  test.setTimeout(90000)
  let currentTurn = ''
  const completed = new Set<string>()
  page.on('websocket', (socket) => {
    socket.on('framesent', (frame) => {
      const packet = JSON.parse(String(frame.payload))
      if (packet.type === 'turn.text') currentTurn = packet.turnId
    })
    socket.on('framereceived', (frame) => {
      const packet = JSON.parse(String(frame.payload))
      if (packet.type === 'assistant.final') completed.add(packet.turnId)
    })
  })
  const date = futureDay(5)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?ai=local#home')
  const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await expect(card).toHaveAttribute('data-ai-connected', 'true')
  await card
    .getByLabel('Yêu cầu cho trợ lý')
    .fill(
      `Đặt vé xe. Điền ngay trên giao diện điểm đi Đà Lạt, điểm đến Sài Gòn, ngày ${date}, hai người. Chỉ điền form, chưa tìm chuyến.`,
    )
  await card.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  await expect(page).toHaveURL(/#voice$/, { timeout: 30000 })
  await expect(page.getByRole('combobox', { name: 'Điểm đi', exact: true })).toHaveValue('Đà Lạt', {
    timeout: 30000,
  })
  await expect(page.locator('input[name=departureDate]')).toHaveValue(date)
  await expect(page.locator('select[name=count]')).toHaveValue('2')
  await page.getByRole('button', { name: 'Nhập yêu cầu', exact: true }).click()
  await page
    .getByRole('textbox', { name: 'Nhắn cho MiMi' })
    .fill('Đổi thành ba người, giữ nguyên ngày và hành trình, cập nhật form giúp mình.')
  await page.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click()
  await expect(page.locator('select[name=count]')).toHaveValue('3', { timeout: 30000 })
  await expect.poll(() => completed.has(currentTurn), { timeout: 30000 }).toBe(true)
  await expect(page.locator('input[name=departureDate]')).toHaveValue(date)
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      [...document.images].map(async (image) => {
        image.loading = 'eager'
        await image.decode().catch(() => {})
      }),
    )
  })
  await captureUi(page, { path: '../artifacts/ui/ai-live-bus-form.png' })
})

test('live DeepSeek resolves the misheard theater name and selects the cinema UI', async ({
  page,
}) => {
  test.skip(process.env.MIMI_LIVE_UI !== '1', 'Opt-in: calls the running local DeepSeek backend')
  test.setTimeout(90000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?ai=local#home')
  const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await expect(card).toHaveAttribute('data-ai-connected', 'true')
  await card
    .getByLabel('Yêu cầu cho trợ lý')
    .fill(
      'Mình muốn đặt vé xem phim Dune ở Lạc Quốc Thanh, suất 20:30 cho hai người. Chọn rạp, phim và suất trên giao diện giúp mình, chưa chọn ghế.',
    )
  await card.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  await expect(page.locator('[data-surface="cinema.seats"]')).toBeVisible({ timeout: 40000 })
  const booking = await page.evaluate(() => JSON.parse(localStorage.getItem('mimi.demo.booking')!))
  expect(booking).toMatchObject({
    theater: 'Cinestar Quốc Thanh',
    movieId: 'dune',
    time: '20:30',
    seats: [],
  })
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      [...document.images].map(async (image) => {
        image.loading = 'eager'
        await image.decode().catch(() => {})
      }),
    )
  })
  await captureUi(page, { path: '../artifacts/ui/ai-live-cinema-selection.png' })
})

test('live movie discovery lists available titles on Home without requiring a movie or theater', async ({
  page,
}) => {
  test.skip(process.env.MIMI_LIVE_UI !== '1', 'Opt-in: calls the running local DeepSeek backend')
  test.setTimeout(60000)
  let reply = '',
    proposals = 0
  page.on('websocket', (socket) =>
    socket.on('framereceived', (frame) => {
      const event = JSON.parse(String(frame.payload))
      if (event.type === 'assistant.final') reply = event.text
      if (event.type === 'ui.proposal' || event.type === 'ui.action') proposals++
    }),
  )
  await page.goto('/?ai=local#home')
  const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await expect(card).toHaveAttribute('data-ai-connected', 'true')
  await card.getByLabel('Yêu cầu cho trợ lý').fill('Có những bộ phim nào đang được chiếu')
  await card.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  await expect.poll(() => reply, { timeout: 30000 }).toMatch(/Dune/i)
  expect(reply).toMatch(/mảnh ghép cảm xúc/i)
  expect(reply).toMatch(/Deadpool/i)
  expect(reply).not.toMatch(/chưa rõ bạn muốn xem phim ở rạp nào|cần biết bạn đang tìm phim gì/i)
  expect(proposals).toBe(0)
  await expect(page).toHaveURL(/#home$/)
})

test('live availability stays on showtimes until the user chooses a specific time', async ({
  page,
}) => {
  test.skip(process.env.MIMI_LIVE_UI !== '1', 'Opt-in: calls the running local DeepSeek backend')
  test.setTimeout(120000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  let latestReply = ''
  let cinemaSelections = 0
  page.on('websocket', (socket) =>
    socket.on('framereceived', (frame) => {
      const event = JSON.parse(String(frame.payload))
      if (event.type === 'assistant.final') latestReply = event.text
      if (event.type === 'ui.action' && event.service === 'cinema' && event.patch?.time)
        cinemaSelections++
    }),
  )
  await page.goto('/?ai=local#home')
  const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await expect(card).toHaveAttribute('data-ai-connected', 'true')
  await card
    .getByLabel('Yêu cầu cho trợ lý')
    .fill(
      'Mình muốn đặt vé phim Dune ở Cinestar Quốc Thanh. Mở chọn suất giúp mình, chưa chọn giờ hoặc ghế.',
    )
  await card.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  await expect(page.locator('[data-surface="cinema.times"]')).toBeVisible({ timeout: 40000 })
  const send = async (text: string) => {
    latestReply = ''
    await page.getByRole('button', { name: 'Nhập yêu cầu', exact: true }).click()
    await page.getByLabel('Nhắn cho MiMi').fill(text)
    await page.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click()
    await expect.poll(() => latestReply, { timeout: 30000 }).not.toBe('')
  }
  const before = cinemaSelections
  await send('Mình rảnh sau 20 giờ, gợi ý suất phù hợp nhé.')
  expect(cinemaSelections).toBe(before)
  await expect(page.locator('[data-surface="cinema.times"]')).toBeVisible()
  await expect(page.locator('[data-surface="cinema.seats"]')).toHaveCount(0)
  expect(latestReply).toMatch(/20[:h]30|20 giờ 30/)
  expect(latestReply).toMatch(/21[:h]15|21 giờ 15/)
  await send('Chọn suất 21:15.')
  await expect(page.locator('[data-surface="cinema.seats"]')).toBeVisible({ timeout: 30000 })
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('mimi.demo.booking')!).time),
  ).toBe('21:15')
})

test('AI seat proposals remain separate from selection and expire on session changes', async ({
  page,
}) => {
  const actions: Patch[] = [
    {
      theater: 'Cinestar Quốc Thanh',
      movieId: 'inside-out',
      date: futureDay(1),
      time: '20:30',
      step: 'seats',
    },
  ]
  const ai = await fixture(page, 'cinema', actions)
  await ai.start('Tối mai xem Những mảnh ghép cảm xúc 2 ở Quốc Thanh suất 20:30')
  await expect(page.getByRole('heading', { name: 'Chọn ghế', exact: true })).toBeVisible()
  const inventory = ai.contexts.at(-1)!.state.seatInventory as { available: string[] }
  const available = new Set(inventory.available)
  const start = [3, 4, 5, 6, 7].find((n) => available.has(`D${n}`) && available.has(`D${n + 1}`))!
  const pair = [`D${start}`, `D${start + 1}`]
  actions.push({ suggestedSeats: pair, suggestionReason: 'Hai ghế liền nhau, gần giữa phòng.' })
  await ai.send('Gợi ý hai ghế đẹp giúp mình')
  const proposal = page.getByRole('region', { name: 'Gợi ý ghế từ MiMi' })
  await expect(proposal).toContainText(pair.join(', '))
  expect(ai.contexts.at(-1)!.state.seats).toEqual([])
  await expect(page.locator('[data-suggested=true]')).toHaveCount(2)
  await proposal.getByRole('button', { name: 'Chọn ghế này' }).click()
  await expect.poll(() => ai.contexts.at(-1)!.state.seats).toEqual(pair)
  await expect(proposal).toHaveCount(0)
  actions.push({ date: futureDay(2) })
  await ai.send('Chuyển sang ngày kia')
  await expect.poll(() => ai.contexts.at(-1)!.state.date).toBe(futureDay(2))
  expect(ai.contexts.at(-1)!.state.seats).toEqual([])
  expect(ai.contexts.at(-1)!.state.sessionId).toBe('')
})
