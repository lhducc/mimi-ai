import { test, expect, type Page } from '@playwright/test'
import { captureUi } from './helpers/captureUi'
import { compareSessions, seatOptions } from '../src/features/cinema/cinemaContext'
import { resolveHighlandsSize, type HighlandsProduct } from '../src/features/food/highlandsPartnerApi'

type Patch = Record<string, unknown>

test('Highlands size aliases map only to sizes supported by the selected product', () => {
  const product: HighlandsProduct = { id: 'coffee', name: 'Cà phê', category_id: 'coffee', description: '', image_url: '', available: true, price_from: 29000,
    sizes: [{ code: 'S', label: 'Nhỏ', price: 29000 }, { code: 'M', label: 'Vừa', price: 35000 }] }
  for (const alias of ['S', 's', 'nhỏ', 'size nhỏ', 'size S', 'cỡ nhỏ'])
    expect(resolveHighlandsSize(alias, product)).toBe('S')
  expect(resolveHighlandsSize('size M', product)).toBe('M')
  expect(resolveHighlandsSize('L', product)).toBeUndefined()
})

test('VIP right-side suggestions exclude center, wrong types, occupied seats and never relax constraints', () => {
  const layout = ['D', 'E', 'F'].flatMap((row) =>
    Array.from({ length: 12 }, (_, i) => ({
      id: `${row}${i + 1}`,
      row,
      number: i + 1,
      kind: i >= 2 && i <= 9 ? ('vip' as const) : ('standard' as const),
      occupied: row === 'E' && i === 8,
      capacity: 1,
      price: 10,
    })),
  )
  const right = seatOptions(layout, 2, 'adjacent', { seatKind: 'vip', seatSide: 'right' })
  expect(right.length).toBeGreaterThan(0)
  for (const option of right) {
    expect(option.reason).toContain('VIP')
    expect(option.reason).toContain('Phía phải')
    for (const id of option.seats) {
      const seat = layout.find((s) => s.id === id)!
      expect(seat.kind).toBe('vip')
      expect(seat.number).toBeGreaterThan(6.5)
      expect(seat.occupied).toBe(false)
    }
  }
  expect(
    seatOptions(
      layout.map((s) => (s.number > 6 ? { ...s, occupied: true } : s)),
      2,
      'adjacent',
      { seatKind: 'vip', seatSide: 'right' },
    ),
  ).toEqual([])
  expect(
    seatOptions(layout, 2, 'adjacent', { seatKind: 'standard', seatSide: 'left' }).every((o) =>
      o.seats.every((id) => Number(id.slice(1)) < 3),
    ),
  ).toBe(true)
})

test('couple suggestions use one available two-person seat and fall back to individual adjacency', () => {
  const layout = [
    {
      id: 'A1',
      row: 'A',
      number: 1,
      kind: 'standard' as const,
      occupied: false,
      capacity: 1,
      price: 10,
    },
    {
      id: 'A2',
      row: 'A',
      number: 2,
      kind: 'standard' as const,
      occupied: false,
      capacity: 1,
      price: 10,
    },
    {
      id: 'H1',
      row: 'H',
      number: 1,
      kind: 'couple' as const,
      occupied: true,
      capacity: 2,
      price: 20,
    },
    {
      id: 'H2',
      row: 'H',
      number: 2,
      kind: 'couple' as const,
      occupied: false,
      capacity: 2,
      price: 20,
    },
  ]
  expect(seatOptions(layout, 2, 'couple')).toMatchObject([
    { seats: ['H2'], capacity: 2, kind: 'couple' },
  ])
  expect(seatOptions(layout, 2, 'adjacent')).toMatchObject([
    { seats: ['A1', 'A2'], capacity: 2, kind: 'adjacent' },
  ])
  expect(
    seatOptions(
      layout.map((s) => (s.kind === 'couple' ? { ...s, occupied: true } : s)),
      2,
      'couple',
    ),
  ).toMatchObject([{ seats: ['A1', 'A2'], kind: 'adjacent' }])
  expect(seatOptions(layout, 3, 'couple')).toEqual([])
})

test('cinema comparisons keep unknown facts unknown and reject sold-out or next-day matches', () => {
  const base = {
    date: '2026-12-03',
    time: '20:00',
    format: '2D',
    language: 'Phụ đề',
    room: '1',
    soldOut: false,
  }
  const sessions = [
    { ...base, id: 'unknown' },
    { ...base, id: 'next-day', endsAt: '2026-12-04T00:10:00+07:00', minPrice: 10000 },
    { ...base, id: 'closed', endsAt: '2026-12-03T20:30:00+07:00', minPrice: 5000, soldOut: true },
  ]
  const price = compareSessions(sessions, { view: 'price', partySize: 2 }, {})
  expect(price[0]).toMatchObject({ price: null, known: false, recommended: false })
  expect(price[2]?.recommended).toBe(false)
  const tied = [
    { ...base, id: 'first', minPrice: 75000 },
    { ...base, id: 'second', date: '2026-12-08', minPrice: 75000 },
    { ...base, id: 'wrong-focus', date: '2026-12-05', minPrice: 100000 },
  ]
  expect(
    compareSessions(
      tied,
      {
        view: 'price',
        partySize: 2,
        comparisonScope: 'week',
        focusDate: '2026-12-05',
      },
      {},
    )
      .filter((s) => s.recommended)
      .map((s) => s.id),
  ).toEqual(['first', 'second'])
  const end = compareSessions(sessions, { view: 'endTime', endBefore: '21:00', partySize: 2 }, {})
  expect(end.every((s) => !s.recommended)).toBe(true)
  expect(
    seatOptions(
      [
        {
          id: 'A1',
          row: 'A',
          number: 1,
          kind: 'standard',
          occupied: false,
          capacity: 1,
          price: 10,
        },
        {
          id: 'A3',
          row: 'A',
          number: 3,
          kind: 'standard',
          occupied: false,
          capacity: 1,
          price: 10,
        },
        { id: 'F1', row: 'F', number: 1, kind: 'couple', occupied: false, capacity: 2, price: 20 },
        { id: 'F2', row: 'F', number: 2, kind: 'couple', occupied: false, capacity: 2, price: 20 },
      ],
      2,
    ),
  ).toEqual([])
})

for (const width of [1440, 390]) {
  test(`cinema context changes inline facts without selection and numbered options share voice/touch at ${width}`, async ({
    page,
  }) => {
    const date = futureDay(1),
      later = futureDay(2)
    await page.route('**/partner-cinema/**', async (route) => {
      const url = new URL(route.request().url())
      let json: unknown = []
      if (url.pathname === '/partner-cinema/cinestar/cinemas')
        json = [{ id: 101, name: 'Cinestar Sandbox', active: true, city: 'TP. Hồ Chí Minh' }]
      if (url.pathname === '/partner-cinema/cinestar/movies')
        json = [{ id: 301, title: 'Phim sandbox mới', status: 'NOW_SHOWING' }]
      if (url.pathname === '/partner-cinema/cinestar/showtimes')
        json = [
          {
            id: 501,
            movieId: 301,
            startsAt: `${date}T18:00:00+07:00`,
            endsAt: `${date}T20:00:00+07:00`,
            capacity: 30,
            booked: 20,
            minPrice: 100000,
          },
          {
            id: 502,
            movieId: 301,
            startsAt: `${date}T20:00:00+07:00`,
            endsAt: `${date}T22:00:00+07:00`,
            capacity: 30,
            booked: 10,
            minPrice: 70000,
          },
          {
            id: 503,
            movieId: 301,
            startsAt: `${date}T22:00:00+07:00`,
            endsAt: `${later}T00:00:00+07:00`,
            capacity: 30,
            booked: 25,
            minPrice: 50000,
          },
          {
            id: 504,
            movieId: 301,
            startsAt: `${later}T19:00:00+07:00`,
            endsAt: `${later}T21:00:00+07:00`,
            capacity: 30,
            booked: 5,
            minPrice: 60000,
          },
          {
            id: 505,
            movieId: 301,
            startsAt: `${futureDay(6)}T14:25:00+07:00`,
            capacity: 30,
            booked: 5,
            minPrice: 50000,
          },
        ]
      if (/\/showtimes\/\d+\/seats$/.test(url.pathname))
        json = {
          seats: ['C', 'D', 'E', 'F'].flatMap((row) =>
            Array.from({ length: 8 }, (_, i) => ({
              id: row.charCodeAt(0) * 100 + i,
              row,
              number: i + 1,
              type: 'VIP',
              state: url.pathname.includes('/501/') && i % 2 === 0 ? 'BOOKED' : 'AVAILABLE',
              price: 70000,
            })),
          ),
        }
      await route.fulfill({ json })
    })
    const actions: Patch[] = [
      { theater: 'Cinestar Sandbox', movieId: 'cinestar:301', date, step: 'times' },
    ]
    const ai = await fixture(page, 'cinema', actions)
    await ai.start('Mở lịch chiếu phim sandbox ngày mai')
    await page.setViewportSize({ width, height: 1000 })
    expect(ai.results.at(-1)?.ok).toBe(true)
    const card = (id: number) => page.locator(`[data-session-id="cinestar:${id}"]`)
    actions.push({ contextView: 'availability', focusDate: date })
    await ai.send('Suất nào còn nhiều ghế nhất?')
    await expect(card(502)).toContainText('Còn 20/30 ghế')
    await expect(card(502)).toHaveAttribute('data-context-match', 'true')
    expect(ai.contexts.at(-1)?.state.sessionId).toBe('')
    expect(ai.contexts.at(-1)?.state.seats).toEqual([])
    actions.push({ contextView: 'price', focusDate: date })
    await ai.send('Suất nào rẻ nhất?')
    expect(
      (ai.contexts.at(-1)?.state.cinemaContext as Record<string, unknown>).partySize,
    ).toBeUndefined()
    await expect(card(503)).toContainText('50.000')
    await expect(card(503)).toHaveAttribute('data-context-match', 'true')
    await expect(card(502)).not.toContainText('Còn 20/30 ghế')
    actions.push({
      contextView: 'endTime',
      endBefore: '21:00',
      focusDate: date,
      focusTime: '18:00',
    })
    await ai.send('Phim cần kết thúc trước 21 giờ')
    await expect(card(501)).toContainText('Phim xong 20:00')
    await expect(card(501)).toHaveAttribute('data-context-match', 'true')
    await expect(card(502)).toHaveAttribute('data-context-match', 'false')
    await expect(card(503)).toContainText(`00:00 (${later.slice(8)}/${later.slice(5, 7)})`)
    expect(ai.contexts.at(-1)?.state.sessionId).toBe('')
    await captureUi(page, { path: `../artifacts/ui/cinema-context-end-${width}.png` })
    actions.push({ contextView: 'schedule', afterTime: '19:00', focusDate: date })
    await ai.send('Chỉ gợi ý suất sau 19 giờ, chưa chọn')
    await expect(card(501)).toHaveAttribute('data-context-match', 'false')
    await expect(card(502)).toHaveAttribute('data-context-match', 'true')
    actions.push({ contextView: 'adjacent', partySize: 4, focusDate: date })
    await ai.send('Mình đi bốn người, suất nào có ghế liền nhau?')
    await expect(card(501)).toContainText('Không có 4 ghế liền nhau')
    await expect(card(502)).toContainText('Có 4 ghế liền nhau')
    expect(ai.contexts.at(-1)?.state.sessionId).toBe('')
    actions.push({ time: '20:00', step: 'seats' })
    await ai.send('Chọn suất 20 giờ')
    actions.push({ contextView: 'seats' })
    await ai.send('Gợi ý ghế khi chưa nói số người')
    expect(ai.results.at(-1)).toMatchObject({ ok: false, error: 'PARTY_SIZE_REQUIRED' })
    actions.push({ contextView: 'seats', partySize: 2 })
    await ai.send('Gợi ý vài phương án hai ghế đẹp')
    const context = ai.contexts.at(-1)!.state.cinemaContext as {
      options: { index: number; seats: string[] }[]
    }
    expect(context.options).toHaveLength(3)
    expect(ai.contexts.at(-1)?.state.seats).toEqual([])
    const options = page.getByRole('region', { name: 'Phương án ghế từ MiMi' })
    await expect(options.getByRole('button', { name: /^Chọn phương án/ })).toHaveCount(3)
    await captureUi(page, { path: `../artifacts/ui/cinema-context-seats-${width}.png` })
    actions.push({ optionIndex: 2 })
    await ai.send('Chọn phương án số hai')
    expect(ai.contexts.at(-1)?.state.seats).toEqual(context.options[1]!.seats)
    await expect(options).toHaveCount(0)
    actions.push({ contextView: 'seats', partySize: 2 })
    await ai.send('Gợi ý lại các phương án')
    const newContext = ai.contexts.at(-1)!.state.cinemaContext as typeof context
    await options.getByRole('button', { name: /^Chọn phương án 1:/ }).click()
    await expect.poll(() => ai.contexts.at(-1)?.state.seats).toEqual(newContext.options[0]!.seats)
    actions.push({ date: later, step: 'times' })
    await ai.send('Đổi sang ngày kia, chưa chọn suất')
    actions.push({ optionIndex: 2 })
    await ai.send('Chọn phương án số hai cũ')
    expect(ai.results.at(-1)).toMatchObject({ ok: false, error: 'STALE_SEAT_OPTION' })
    expect(ai.contexts.at(-1)?.state.seats).toEqual([])
    expect(ai.contexts.at(-1)?.state.sessionId).toBe('')
    actions.push({ date, time: '20:00', step: 'times' })
    await ai.send('Chọn lại suất 20 giờ ngày mai')
    actions.push({ contextView: 'price', focusDate: later })
    await ai.send('Xem giá ngày kia, giữ nguyên suất đang chọn')
    await expect(card(504)).toContainText('60.000')
    await expect(card(502)).toHaveCount(0)
    expect(ai.contexts.at(-1)?.state.date).toBe(date)
    expect(ai.contexts.at(-1)?.state.sessionId).toBe('cinestar:502')
    await card(504).click()
    await expect.poll(() => ai.contexts.at(-1)?.state.date).toBe(later)
    await expect.poll(() => ai.contexts.at(-1)?.state.sessionId).toBe('cinestar:504')
    actions.push({ contextView: 'price', comparisonScope: 'week', focusDate: later })
    await ai.send('Trong tuần giá nào rẻ nhất? Giữ nguyên suất đang chọn')
    await expect(card(503)).toHaveAttribute('data-context-match', 'true')
    await expect(card(505)).toHaveAttribute('data-context-match', 'true')
    await expect(card(504)).toHaveCount(0)
    await expect(page.locator(`[data-date="${date}"]`)).toHaveAttribute(
      'data-context-match',
      'true',
    )
    await expect(page.locator(`[data-date="${futureDay(6)}"]`)).toHaveAttribute(
      'data-context-match',
      'true',
    )
    await expect(page.locator(`[data-date="${later}"]`)).toHaveAttribute(
      'data-context-match',
      'false',
    )
    await expect(card(505)).toContainText('14:25')
    expect(ai.contexts.at(-1)?.state.sessionId).toBe('cinestar:504')
    expect(ai.contexts.at(-1)?.state.date).toBe(later)
    await captureUi(page, { path: `../artifacts/ui/cinema-context-week-${width}.png` })
    await page.locator(`[data-date="${later}"]`).click()
    await expect(card(504)).toHaveAttribute('data-context-match', 'true')
    expect(ai.contexts.at(-1)?.state.sessionId).toBe('cinestar:504')
    actions.push({ contextView: 'price', comparisonScope: 'week' })
    await ai.send('So sánh cả tuần lại nhé')
    await card(505).click()
    await expect.poll(() => ai.contexts.at(-1)?.state.sessionId).toBe('cinestar:505')
    await expect.poll(() => ai.contexts.at(-1)?.state.date).toBe(futureDay(6))
    actions.push({ contextView: 'price', comparisonScope: 'day', focusDate: later })
    await ai.send('Giờ chỉ xem giá ngày kia thôi')
    await expect(card(504)).toHaveAttribute('data-context-match', 'true')
    await expect(card(505)).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}

// Fixture tests stay reproducible even when local cinema servers are running.
for (const viewport of [
  { width: 1440, height: 900 },
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
]) {
  test(`cinema movie pagination preserves selection and reveals AI choices at ${viewport.width}`, async ({
    page,
  }) => {
    await page.route('**/partner-cinema/**', async (route) => {
      const path = new URL(route.request().url()).pathname
      let json: unknown = []
      if (path.endsWith('/cinemas') && path.includes('/cinestar/'))
        json = [{ id: 101, name: 'Cinestar Kiểm Thử', active: true }]
      if (path.endsWith('/movies'))
        json = Array.from({ length: 20 }, (_, i) => ({
          id: 301 + i,
          title: `Phim ${i + 1} có tên dài để kiểm tra bố cục giao diện`,
          status: i < 15 ? 'NOW_SHOWING' : 'COMING_SOON',
          durationMinutes: 120,
          genres: 'Hành động, Phiêu lưu',
        }))
      await route.fulfill({ json })
    })
    const actions: Patch[] = [{ theater: 'Cinestar Kiểm Thử', step: 'movies' }]
    const ai = await fixture(page, 'cinema', actions)
    await ai.start('Mở danh sách phim')
    await page.setViewportSize(viewport)
    actions.push({ movieId: 'cinestar:315', step: 'movies' })
    await ai.send('Chọn phim cuối danh sách')
    let selected = page.getByRole('button', {
      name: 'Chọn phim Phim 15 có tên dài để kiểm tra bố cục giao diện',
      exact: true,
    })
    await expect(selected).toBeVisible()
    await expect(selected).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('button', { name: 'Trang phim trước', exact: true }).click()
    await expect(selected).toHaveCount(0)
    expect(ai.contexts.at(-1)?.state.movieId).toBe('cinestar:315')
    await expect(page.getByRole('button', { name: 'Xem suất chiếu', exact: true })).toBeEnabled()
    await page.getByRole('button', { name: 'Sắp chiếu', exact: true }).click()
    await expect(page.getByRole('button', { name: /^Chọn phim Phim/ })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Xem suất chiếu', exact: true })).toHaveCount(0)
    await page.getByRole('button', { name: 'Đang chiếu', exact: true }).click()
    await expect(selected).toBeVisible()
    await page.getByRole('button', { name: 'Sắp chiếu', exact: true }).click()
    actions.push({ movieId: 'cinestar:314', step: 'movies' })
    await ai.send('Chọn phim số 14 đang chiếu')
    selected = page.getByRole('button', {
      name: 'Chọn phim Phim 14 có tên dài để kiểm tra bố cục giao diện',
      exact: true,
    })
    await expect(selected).toBeVisible()
    await expect(page.getByRole('button', { name: 'Đang chiếu', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    // The same picker also serves the manual page at browser zoom100%.
    await page.goto('/?ai=local#cinema')
    await expect(selected).toBeVisible()
    if (viewport.width >= 1000)
      await expect(
        page.getByRole('button', { name: 'Xem suất chiếu', exact: true }),
      ).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => window.visualViewport?.scale ?? 1)).toBe(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await captureUi(page, { path: `../artifacts/ui/cinema-movie-pagination-${viewport.width}.png` })
  })
}

test('cinema starter sends no invented party size or movie preference', async ({ page }) => {
  const ai = await fixture(page, 'cinema', [{ step: 'theaters' }])
  await page.goto('/?ai=local#voice')
  await page.getByRole('button', { name: 'Đặt vé xem phim' }).click()
  await expect.poll(() => ai.texts.length).toBe(1)
  expect(ai.texts[0]).toBe('Mình muốn đặt vé xem phim')
  await expect.poll(() => ai.results.length).toBe(1)
  expect(ai.contexts.at(-1)?.state.availableMovies).toEqual([])
})

test('closing cinema clears model context and reopening the same service mounts it again', async ({
  page,
}) => {
  const ai = await fixture(page, 'cinema', [{ step: 'theaters' }, { step: 'theaters' }])
  await ai.start('Mình muốn đặt vé xem phim')
  await expect(page.locator('[data-film-step=branch]')).toBeVisible()
  await page.getByRole('button', { name: 'Đổi dịch vụ', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Đặt vé xem phim' })).toBeVisible()
  await expect.poll(() => ai.contexts.at(-1)?.service).toBe(null)
  expect(ai.contexts.at(-1)?.state).toEqual({})
  await page.getByRole('button', { name: 'Đặt vé xem phim' }).click()
  await expect.poll(() => ai.results.length).toBe(2)
  await expect(page.locator('[data-film-step=branch]')).toBeVisible()
  expect(ai.contexts.at(-1)?.service).toBe('cinema')
})

test.beforeEach(async ({ page }) => {
  await page.route('**/partner-cinema/**', (route) => route.fulfill({ status: 503 }))
})

for (const manualChange of [false, true]) {
  test(`combined first cinema action waits for partner data; manual change ${manualChange}`, async ({
    page,
  }) => {
    const date = futureDay(1)
    let loading = false
    let release = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    await page.route('**/partner-cinema/**', async (route) => {
      const path = new URL(route.request().url()).pathname
      if (!path.includes('/cinestar/')) return route.fulfill({ json: [] })
      let body: unknown = []
      if (path.endsWith('/cinemas')) body = [{ id: 101, name: 'Cinestar Sandbox', active: true }]
      if (path.endsWith('/movies'))
        body = [{ id: 301, title: 'Phim sandbox mới', status: 'NOW_SHOWING' }]
      if (path.endsWith('/showtimes')) {
        loading = true
        await gate
        body = [{ id: 501, movieId: 301, startsAt: `${date}T22:45:00+07:00`, capacity: 20 }]
      }
      if (path.endsWith('/501/seats'))
        body = {
          seats: [
            { id: 1, row: 'G', number: 5, state: 'AVAILABLE', price: 100000 },
            { id: 2, row: 'G', number: 6, state: 'AVAILABLE', price: 100000 },
          ],
        }
      await route.fulfill({ json: body })
    })
    const ai = await fixture(page, 'cinema', [
      { theater: 'Cinestar Sandbox', movieId: 'cinestar:301', date, time: '22:45', step: 'seats' },
    ])
    const request = ai.start('Đặt phim sandbox mới tại Cinestar Sandbox, tối mai suất 22:45')
    await expect.poll(() => loading).toBe(true)
    if (manualChange) await page.getByRole('button', { name: 'CGV', exact: true }).click()
    release()
    await request
    if (manualChange) {
      expect(ai.results.at(-1)).toMatchObject({ ok: false, error: 'STALE_UI_CONTEXT' })
      expect(ai.contexts.at(-1)?.state.chain).toBe('CGV')
      expect(ai.contexts.at(-1)?.state.sessionId).toBe('')
    } else {
      expect(ai.results.at(-1)?.ok).toBe(true)
      expect(ai.contexts.at(-1)?.state).toMatchObject({
        branchId: 'cinestar:101',
        movieId: 'cinestar:301',
        sessionId: 'cinestar:501',
        date,
        time: '22:45',
        seats: [],
      })
    }
  })
}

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
      if (!seatsReady) return route.fulfill({ status: 503 })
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
  expect(ai.results.at(-1)).toMatchObject({ ok: false, error: 'PARTNER_UNAVAILABLE' })
  expect(ai.contexts.at(-1)?.state.sessionId).toBe('')
  expect(ai.contexts.at(-1)?.state.seats).toEqual([])
  seatsReady = true
  actions.push({ movieId: 'cinestar:301', date, time: '22:45', step: 'seats' })
  await ai.send('Thử chọn lại suất vừa yêu cầu')
  expect(ai.results.at(-1)?.ok).toBe(true)
  await expect(page.locator('[data-film-step=seat]')).toBeVisible()
  actions.push({ seats: ['D5', 'D6'] })
  await ai.send('Chọn D5 D6')
  expect(ai.results.at(-1)?.ok).toBe(false)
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
  const texts: string[] = []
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
        texts.push(packet.text)
        const initial = requests === 0
        const patch = actions[requests++]!
        const opening = initial || contexts.at(-1)?.service !== service
        if (opening)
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
          expectedRevision: opening ? null : contexts.at(-1)!.revision - (stale ? 1 : 0),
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
    texts,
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
    { origin: 'Đà Lạt', destination: 'Vũng Tàu', date, step: 'search' },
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
  expect(ai.results.at(-1)).toMatchObject({ ok: false, error: 'PASSENGERS_DERIVED_FROM_SEATS' })
  expect(ai.contexts.at(-1)?.state.count).toBe(0)
  expect(ai.contexts.at(-1)?.state.date).toBe(manual)
  await expect(page.locator('input[name=departureDate]')).toHaveValue(manual)
  await ai.send('Tìm chuyến nhé')
  await expect(
    page.getByRole('heading', { name: 'Chưa có chuyến cho hành trình này' }),
  ).toBeVisible()
  expect(ai.contexts.at(-1)?.state.availableTripIds).toEqual([])
  await ai.send('Đổi lại chiều Sài Gòn đi Đà Lạt rồi tìm chuyến')
  await expect(page.getByRole('button', { name: 'Chọn chuyến', exact: true })).toHaveCount(3)
  expect(ai.results.map((r) => r.ok)).toEqual([true, false, true, true])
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

test('live cinema reopens from service welcome after its old context is cleared', async ({
  page,
}, testInfo) => {
  test.skip(process.env.MIMI_LIVE_UI !== '1', 'Opt-in: calls the running local DeepSeek backend')
  test.setTimeout(120000)
  await page.unroute('**/partner-cinema/**')
  const replies: string[] = []
  const contexts: { service: string | null }[] = []
  let ready = false
  page.on('websocket', (socket) => {
    socket.on('framereceived', (frame) => {
      const event = JSON.parse(String(frame.payload))
      if (event.type === 'session.ready') ready = true
      if (event.type === 'assistant.final') replies.push(event.text)
      if (['error', 'ui.proposal', 'tool.result', 'assistant.final'].includes(event.type))
        console.log(
          'Cinema reopen QA',
          JSON.stringify({
            type: event.type,
            code: event.code,
            service: event.service,
            ok: event.ok,
            text: event.type === 'assistant.final' ? event.text : undefined,
          }),
        )
    })
    socket.on('framesent', (frame) => {
      const packet = JSON.parse(String(frame.payload))
      if (packet.type === 'ui.context') contexts.push({ service: packet.service })
    })
  })
  await page.goto('/?ai=local#voice')
  await expect.poll(() => ready).toBe(true)
  await page.getByRole('button', { name: /Đặt vé xem phim/ }).click({ timeout: 5000 })
  await expect(page.locator('[data-film-step=branch]')).toBeVisible({ timeout: 45000 })
  await expect.poll(() => replies.length, { timeout: 45000 }).toBe(1)
  await page.getByRole('button', { name: 'Đổi dịch vụ', exact: true }).click()
  await expect(page.locator('[data-film-step]')).toHaveCount(0)
  await expect.poll(() => contexts.at(-1)?.service).toBe(null)
  await page.getByRole('button', { name: /Đặt vé xem phim/ }).click({ timeout: 5000 })
  await expect(page.locator('[data-film-step=branch]')).toBeVisible({ timeout: 45000 })
  await expect.poll(() => replies.length, { timeout: 45000 }).toBe(2)
  expect(contexts.at(-1)?.service).toBe('cinema')
  await testInfo.attach('cinema-reopen-live-evidence', {
    body: JSON.stringify({ replies, contexts }),
    contentType: 'application/json',
  })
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
  const catalog = await page.request.get('/partner-cinema/cinestar/movies')
  expect(catalog.ok()).toBe(true)
  const movies = (await catalog.json()) as { title: string; status?: string }[]
  await expect.poll(() => reply, { timeout: 45000 }).not.toBe('')
  const normalizeTitle = (s: string) => s.normalize('NFC').toLocaleLowerCase('vi')
  expect(
    movies
      .filter((m) => m.status === 'NOW_SHOWING')
      .some((m) => normalizeTitle(reply).includes(normalizeTitle(m.title))),
  ).toBe(true)
  expect(reply).not.toMatch(
    /Dune: Phần Hai|Những mảnh ghép cảm xúc 2|Deadpool & Wolverine|(?:2|hai) người/i,
  )
  expect(reply).not.toMatch(/chưa rõ bạn muốn xem phim ở rạp nào|cần biết bạn đang tìm phim gì/i)
  expect(proposals).toBe(0)
  await expect(page).toHaveURL(/#home$/)
})

test('live public cinema movie list matches the partner API and its poster', async ({ page }) => {
  test.skip(process.env.MIMI_LIVE_UI !== '1', 'Opt-in: reads the running public cinema sandbox')
  await page.unroute('**/partner-cinema/**')
  const cinemas = (await (await page.request.get('/partner-cinema/cinestar/cinemas')).json()) as {
    name: string
    active: boolean
  }[]
  const branch = cinemas.find((c) => c.active && /hiệp phú/i.test(c.name))!
  expect(branch).toBeTruthy()
  const movies = (await (await page.request.get('/partner-cinema/cinestar/movies')).json()) as {
    id: number
    title: string
    status: string
    posterUrl: string
  }[]
  const movie = movies.find((m) => /MẸ MÌN/i.test(m.title) && m.status === 'NOW_SHOWING')!
  expect(movie).toBeTruthy()
  const ai = await fixture(page, 'cinema', [{ theater: branch.name, step: 'movies' }])
  await ai.start('Mở danh sách phim tại Cinestar Hiệp Phú')
  const choice = page.getByRole('button', { name: `Chọn phim ${movie.title}`, exact: true })
  await expect(choice).toBeVisible()
  await expect(choice.locator('img')).toHaveAttribute('src', movie.posterUrl)
  expect(ai.contexts.at(-1)?.state.availableMovies).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: `cinestar:${movie.id}`, title: movie.title }),
    ]),
  )
  await expect(
    page.getByRole('button', { name: 'Chọn phim Quỹ Đạo Cuối Cùng', exact: true }),
  ).toHaveCount(0)
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((img) => img.decode().catch(() => {})))
  })
  await captureUi(page, { path: '../artifacts/ui/cinema-public-catalog-1440.png' })
  await page.setViewportSize({ width: 390, height: 1000 })
  await captureUi(page, { path: '../artifacts/ui/cinema-public-catalog-390.png' })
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
