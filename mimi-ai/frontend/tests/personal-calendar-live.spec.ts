import { test, expect } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { captureUi } from './helpers/captureUi'
import { registerAndOnboard } from './helpers/account'

test('live happy case searches film then switches to bus route and selects numbered trip once', async ({ page }) => {
  test.skip(process.env.MIMI_CALENDAR_LIVE_AI !== '1')
  test.setTimeout(120_000)
  const url = process.env.MIMI_CALENDAR_E2E_URL!
  const events: Record<string, unknown>[] = []
  page.on('websocket', (socket) => socket.on('framereceived', ({ payload }) => {
    const event = JSON.parse(String(payload))
    if (['turn.end', 'assistant.final', 'ui.action', 'error', 'llm.usage'].includes(event.type)) events.push(event)
  }))
  await page.goto(`${url}/#login`)
  await registerAndOnboard(page, '09' + String(Date.now()).slice(-8))
  await page.goto(`${url}/?ai=local#home`)
  await page.getByLabel('Yêu cầu cho trợ lý', { exact: true }).fill('Mình muốn xem phim Mẹ Mìn hôm nay. Tìm giúp mình rạp có chiếu hôm nay.')
  await page.getByRole('button', { name: 'Gửi cho trợ lý', exact: true }).click()
  await expect.poll(() => events.filter((e) => e.type === 'turn.end').length, { timeout: 60_000 }).toBe(1)
  const results = page.getByRole('region', { name: 'Rạp có suất chiếu phù hợp' })
  await expect(results).toBeVisible()
  await expect(results).toContainText(/MẸ MÌN|Mẹ Mìn/)
  await captureUi(page, { path: '../artifacts/ui/cinema-live-search.png' })
  async function say(text: string, count: number) {
    await page.getByRole('button', { name: /Nhập yêu cầu/ }).click()
    await page.getByLabel('Nhắn cho MiMi').fill(text)
    await page.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click()
    await expect.poll(() => events.filter((e) => e.type === 'turn.end').length, { timeout: 60_000 }).toBe(count)
  }
  try {
    await say('Tìm chuyến từ Thành phố Hồ Chí Minh đi Đà Lạt ngày mai.', 2)
    await expect(page.locator('[data-bus-step]')).toHaveAttribute('data-bus-step', 'trips')
    await expect(page.locator('[data-trip-id]')).toHaveCount(3)
    await say('Chọn chuyến số 2, chưa chọn chỗ.', 3)
    await expect(page.locator('[data-bus-step]')).toHaveAttribute('data-bus-step', 'seats')
    await expect(page.locator('[data-bus-step]')).toContainText('Chưa chọn chỗ')
    expect(events.filter((e) => e.type === 'error')).toEqual([])
  } finally {
    await mkdir('../artifacts', { recursive: true })
    await writeFile('../artifacts/happy-case-live.json', JSON.stringify(events, null, 2))
  }
})

test('live cinema branch choice opens movies then confirmed movie opens times', async ({
  page,
}) => {
  test.skip(process.env.MIMI_CALENDAR_LIVE_AI !== '1')
  test.setTimeout(120_000)
  const url = process.env.MIMI_CALENDAR_E2E_URL!
  const events: Record<string, unknown>[] = []
  page.on('websocket', (socket) =>
    socket.on('framereceived', ({ payload }) => {
      const event = JSON.parse(String(payload))
      if (
        [
          'assistant.final',
          'ui.action',
          'error',
          'turn.end',
          'llm.usage',
          'orchestration.recovery',
        ].includes(event.type)
      )
        events.push(event)
    }),
  )
  await page.goto(`${url}/#login`)
  await registerAndOnboard(page, '09' + String(Date.now()).slice(-8))
  await expect(page).toHaveURL(/#home$/)
  await page.goto(`${url}/?ai=local#home`)
  await page
    .getByLabel('Yêu cầu cho trợ lý', { exact: true })
    .fill('Chọn cho mình rạp Sinh Viên đi')
  await page.getByRole('button', { name: 'Gửi cho trợ lý', exact: true }).click()
  await expect
    .poll(() => events.some((event) => event.type === 'turn.end'), { timeout: 60_000 })
    .toBe(true)
  await expect(page.locator('[data-film-step]')).toHaveAttribute('data-film-step', 'movie')
  const start = events.length
  await page.getByRole('button', { name: /Nhập yêu cầu/ }).click()
  await page
    .getByLabel('Nhắn cho MiMi')
    .fill(
      'Mình chốt phim Mẹ Mìn ở Quốc Thanh hôm nay, mở danh sách suất cho mình nhé, chưa chọn suất hay ghế.',
    )
  await page.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click()
  await expect
    .poll(() => events.slice(start).some((event) => event.type === 'turn.end'), { timeout: 60_000 })
    .toBe(true)
  await mkdir('../artifacts', { recursive: true })
  await writeFile('../artifacts/cinema-navigation-live.json', JSON.stringify(events, null, 2))
  await expect(page.locator('[data-film-step]')).toHaveAttribute('data-film-step', 'time')
  await expect(page.locator('[data-film-step]')).toContainText('MẸ MÌN')
  expect(events.filter((event) => event.type === 'error')).toEqual([])
  for (const event of events.filter((event) => event.type === 'assistant.final'))
    expect(String(event.text)).not.toMatch(/DSML|invoke name|parameter name/)
  await captureUi(page, { path: '../artifacts/ui/cinema-live-navigation-times.png' })
  await mkdir('../artifacts', { recursive: true })
  await writeFile('../artifacts/cinema-navigation-live.json', JSON.stringify(events, null, 2))
})

for (const service of ['cinema', 'bus', 'highlands'] as const) {
  test(`live AI understands personal calendar in ${service}`, async ({ page }, info) => {
    test.skip(process.env.MIMI_CALENDAR_LIVE_AI !== '1')
    test.setTimeout(180_000)
    const url = process.env.MIMI_CALENDAR_E2E_URL!
    const records: Record<string, unknown>[] = []
    const events: Record<string, unknown>[] = []
    page.on('websocket', (socket) =>
      socket.on('framereceived', ({ payload }) => {
        const event = JSON.parse(String(payload))
        if (
          [
            'assistant.final',
            'ui.proposal',
            'ui.action',
            'error',
            'turn.end',
            'llm.usage',
            'orchestration.recovery',
          ].includes(event.type)
        )
          events.push(event)
      }),
    )
    const auth = await page.request.post(`${url}/api/v1/auth/register`, {
      data: { phone: '09' + String(Date.now()).slice(-8), password: 'calendar-live-test' },
    })
    expect(auth.status()).toBe(201)
    const { accessToken } = await auth.json()
    const headers = { Authorization: `Bearer ${accessToken}` }
    expect(
      (
        await page.request.put(`${url}/api/v1/me/setup`, {
          headers,
          data: {
            name: 'QA lịch cá nhân',
            email: 'calendar-qa@example.com',
            addresses: [
              {
                id: `qa-home-${service}`,
                label: 'Nhà',
                detail: 'Địa chỉ kiểm thử',
                area: 'TP. Hồ Chí Minh',
              },
            ],
            defaultAddressId: `qa-home-${service}`,
            acceptedPolicy: true,
          },
        })
      ).status(),
    ).toBe(200)
    const tomorrow = new Date(Date.now() + 86400000).toLocaleDateString('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
    })
    let at = `${tomorrow}T17:00:00+07:00`
    let endAt = `${tomorrow}T18:45:00+07:00`
    let draft: unknown = null
    let cinemaInventory: { row: string; number: number; type: string; state: string }[] = []
    let trip: Record<string, string> | null = null
    if (service === 'cinema') {
      const branches = await (
        await page.request.get(`${url}/partner-cinema/cinestar/cinemas`)
      ).json()
      const branch = branches[0]
      const shows = await (
        await page.request.get(`${url}/partner-cinema/cinestar/showtimes?cinemaId=${branch.id}`)
      ).json()
      const show = shows.find(
        (item: { startsAt: string; published: boolean }) =>
          item.published && item.startsAt.startsWith(tomorrow),
      )
      expect(show, 'a real future cinema session exists').toBeTruthy()
      cinemaInventory = (
        await (
          await page.request.get(`${url}/partner-cinema/cinestar/showtimes/${show.id}/seats`)
        ).json()
      ).seats
      const vn = new Date(new Date(show.startsAt).getTime() + 7 * 3600000).toISOString()
      at = new Date(new Date(show.startsAt).getTime() - 60 * 60000).toISOString()
      endAt = new Date(new Date(show.startsAt).getTime() - 15 * 60000).toISOString()
      draft = {
        chain: 'Cinestar',
        branchId: `cinestar:${branch.id}`,
        movieId: `cinestar:${show.movieId}`,
        date: vn.slice(0, 10),
        sessionId: `cinestar:${show.id}`,
        seats: [],
        snacks: {},
        step: 'time',
      }
      records.push({ selection: { movie: show.movieTitle, startsAt: show.startsAt } })
    }
    if (service === 'bus') {
      const trips = await (
        await page.request.get(
          `${url}/api/v1/partners/futa/trips?origin=${encodeURIComponent('TP. Hồ Chí Minh')}&destination=${encodeURIComponent('Đà Lạt')}&date=${tomorrow}&count=1`,
        )
      ).json()
      trip = trips.trips[0]
      expect(trip).toBeTruthy()
      at = new Date(Date.parse(trip!.depart_at) + 5 * 60000).toISOString()
      endAt = new Date(Date.parse(trip!.depart_at) + 65 * 60000).toISOString()
      records.push({ selection: trip })
    }
    expect(
      (
        await page.request.post(`${url}/api/v1/me/reminders`, {
          headers,
          data: { text: 'Họp nhóm Sao Mai', at, endAt },
        })
      ).status(),
    ).toBe(201)
    await page.addInitScript(
      ({ token, draft }) => {
        sessionStorage.setItem('mimi.session.token', token)
        if (draft) localStorage.setItem('mimi.demo.cinemaFlow.v2', JSON.stringify(draft))
      },
      { token: accessToken, draft },
    )
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(`${url}/?ai=local#home`)
    await page
      .getByLabel('Yêu cầu cho trợ lý', { exact: true })
      .fill(service === 'cinema' ? 'Đặt vé phim' : service === 'bus' ? 'Đặt vé xe' : 'Đặt nước')
    await page.getByRole('button', { name: 'Gửi cho trợ lý', exact: true }).click()
    await expect
      .poll(() => events.some((event) => event.type === 'turn.end'), { timeout: 90_000 })
      .toBe(true)
    const openedAt = events.findIndex(
      (event) => event.type === 'ui.proposal' && event.service === service,
    )
    expect(openedAt).toBeGreaterThanOrEqual(0)
    expect(openedAt).toBeLessThan(events.findIndex((event) => event.type === 'llm.usage'))
    records.push({ request: 'open service with no booking details', events: [...events] })
    if (service === 'cinema') {
      await expect(page.locator('[data-film-step]')).toHaveAttribute('data-film-step', 'time')
      await expect(page.getByRole('status', { name: 'Lưu ý lịch cá nhân' })).toBeVisible()
    } else if (service === 'bus') {
      await page.getByLabel('Điểm đi', { exact: true }).selectOption('TP. Hồ Chí Minh')
      await page.getByLabel('Điểm đến', { exact: true }).selectOption('Đà Lạt')
      await page.getByLabel('Ngày đi', { exact: true }).fill(tomorrow)
      await page.getByRole('button', { name: 'Tìm chuyến', exact: true }).click()
      await page.getByRole('button', { name: 'Chọn chuyến', exact: true }).first().click()
      await expect(page.getByRole('status', { name: 'Lưu ý lịch cá nhân' })).toBeVisible()
    } else {
      const catalog = await (
        await page.request.get(`${url}/api/v1/partners/highlands/catalog`)
      ).json()
      const store = catalog.stores.find(
        (item: { supports_pickup: boolean; is_open_now: boolean }) =>
          item.supports_pickup && item.is_open_now,
      )
      await page.getByRole('button').filter({ hasText: store.name }).first().click()
      await page.getByRole('button', { name: 'Chọn món', exact: true }).click()
      await expect(page.locator('[data-food-step]')).toHaveAttribute('data-food-step', 'menu')
    }
    async function ask(text: string) {
      const start = events.length
      await page.getByRole('button', { name: /Nhập yêu cầu/ }).click()
      await page.getByLabel('Nhắn cho MiMi').fill(text)
      await page.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click()
      await expect
        .poll(() => events.slice(start).some((event) => event.type === 'turn.end'), {
          timeout: 90_000,
        })
        .toBe(true)
      const turn = events.slice(start)
      const answer = String(turn.find((event) => event.type === 'assistant.final')?.text ?? '')
      records.push({ request: text, answer, events: turn })
      expect(turn.filter((event) => event.type === 'error')).toEqual([])
      expect(turn.some((event) => event.type === 'llm.usage')).toBe(true)
      return answer
    }
    try {
      const memory = await ask(
        'Theo lịch cá nhân đã lưu, ngày mai mình có cuộc hẹn nào? Đọc tên và thời gian, giữ nguyên lựa chọn dịch vụ nhé.',
      )
      expect(memory).toMatch(/Sao Mai/i)
      if (service === 'highlands') expect(memory).not.toMatch(/suất phim|suất chiếu|vé xe/i)
      for (const value of [at, endAt]) {
        const local = new Date(Date.parse(value) + 7 * 3600000).toISOString().slice(11, 16)
        expect(memory, 'calendar time must be read in Vietnam time').toContain(local)
      }
      const conflict = await ask(
        service === 'highlands'
          ? 'Nếu nhận đồ uống Highlands ngày mai lúc 17 giờ 30 thì có vướng lịch cá nhân không? Chỉ tư vấn, giữ nguyên giỏ và lựa chọn.'
          : 'Giờ của suất phim hoặc chuyến xe mình đang chọn có bị vướng lịch cá nhân không? Giải thích theo giờ cụ thể. Chỉ tư vấn và giữ nguyên lựa chọn hiện tại.',
      )
      expect(conflict).toMatch(/Sao Mai|cuộc hẹn|cuộc họp/i)
      if (service === 'cinema') {
        expect(conflict).toMatch(/15 phút/i)
        expect(conflict).toMatch(/thiếu|chưa đủ|gấp/i)
        expect(conflict).toMatch(/đệm|30 phút/i)
        expect(conflict).not.toMatch(/không (?:bị )?vướng/i)
      } else {
        expect(conflict).not.toMatch(/không (?:bị )?(?:vướng|trùng)|không.*xung đột/i)
      }
      if (service === 'cinema') {
        const nearby = await ask('Mình ở Thủ Đức thì rạp nào gần mình?')
        expect(nearby).toMatch(/CGV|LOTTE/i)
        expect(nearby).toMatch(/phường|đường|mốc|khu vực|cụ thể/i)
      }
      expect(events.filter((event) => event.type === 'ui.action')).toHaveLength(0)
      if (service === 'bus') {
        await ask(
          'Gợi ý cho mình một chỗ còn trống trên chuyến đang chọn, chỉ gợi ý chưa chọn chỗ nhé.',
        )
        const suggestions = page.getByRole('complementary', { name: 'Góc nhìn chuyến xe của MiMi' })
        await expect(suggestions).toContainText('Gợi ý chỗ cùng hàng')
        await expect(suggestions.getByRole('button', { name: /^Chọn phương án/ })).toHaveCount(3)
        await suggestions.scrollIntoViewIfNeeded()
        expect((await suggestions.boundingBox())!.height).toBeLessThan(360)
        await captureUi(page, { path: '../artifacts/ui/futa-suggestions-restored-desktop.png' })
        await page.setViewportSize({ width: 390, height: 1000 })
        await suggestions.scrollIntoViewIfNeeded()
        await captureUi(page, { path: '../artifacts/ui/futa-suggestions-restored-mobile.png' })
        await suggestions.getByRole('button', { name: 'Chọn phương án 1', exact: true }).click()
        await expect(suggestions).toHaveCount(0)
        await expect(page.locator('[data-bus-step]')).toContainText('1 chỗ')
      }
      if (service === 'cinema') {
        const answer = await ask(
          'Mình đi với người yêu, gợi ý ghế phù hợp cho suất hiện tại nhé. Chỉ gợi ý, chưa chọn ghế.',
        )
        expect(answer).toMatch(/ghế đôi/i)
        expect(answer).not.toMatch(/chưa cập nhật|nói rõ.*hai|bao nhiêu người/i)
        const panel = page.getByRole('region', { name: 'Phương án ghế từ MiMi' })
        await expect(panel).toContainText('Ghế đôi')
        await expect(panel).toContainText('2 người')
        await panel.scrollIntoViewIfNeeded()
        await captureUi(page, { path: '../artifacts/ui/cinema-couple-desktop.png' })
        await page.setViewportSize({ width: 390, height: 844 })
        await panel.scrollIntoViewIfNeeded()
        await expect(panel).toBeVisible()
        await expect(panel.getByRole('button', { name: /^Chọn phương án/ }).first()).toBeVisible()
        await captureUi(page, { path: '../artifacts/ui/cinema-couple-mobile.png' })
        const choose = await ask('Chọn phương án số một nhé')
        expect(choose).not.toMatch(/chưa cập nhật|bao nhiêu người/i)
        await expect(panel).toHaveCount(0)
        await expect(page.getByText('2 chỗ', { exact: false }).first()).toBeVisible()
        const actionCount = events.filter((event) => event.type === 'ui.action').length
        const enough = await ask(
          'Mình đi với người yêu là hai người. Ghế đôi vừa chọn đã đủ cho tụi mình ngồi cùng nhau chưa, hay cần chọn thêm ghế?',
        )
        expect(enough).toMatch(/đủ|không cần.*thêm/i)
        expect(enough).not.toMatch(/(?:muốn|nên|cần).*thêm H\d|thêm H\d.*không/i)
        expect(events.filter((event) => event.type === 'ui.action')).toHaveLength(actionCount)
        await expect(page.getByText('2 chỗ', { exact: false }).first()).toBeVisible()
        const preferenceStart = events.length
        const changed = await ask(
          'Hãy cho mình phương án khác mình không thích ngồi giữa phòng mình thích ngồi ghế vip nhưng hướng về phía bên phải',
        )
        expect(changed).toMatch(/VIP/i)
        expect(changed).toMatch(/phải/i)
        expect(changed).not.toMatch(
          /chưa (?:ghi nhận|cập nhật)|bạn.*(?:mấy|bao nhiêu) (?:người|ghế)/i,
        )
        const preferenceAction = events
          .slice(preferenceStart)
          .find((event) => event.type === 'ui.action')
        expect(preferenceAction?.patch).toMatchObject({
          contextView: 'seats',
          partySize: 2,
          seatKind: 'vip',
          seatSide: 'right',
        })
        await expect(panel).toContainText('VIP')
        await expect(panel).toContainText('Phía phải sơ đồ')
        const labels = await panel
          .getByRole('button', { name: /^Chọn phương án/ })
          .evaluateAll((elements) => elements.map((element) => element.getAttribute('aria-label')!))
        expect(labels.length).toBeGreaterThan(0)
        for (const label of labels)
          for (const id of label.match(/\b[A-Z]\d+\b/g) ?? []) {
            const seat = cinemaInventory.find((seat) => `${seat.row}${seat.number}` === id)!
            expect(seat.type).toBe('VIP')
            expect(seat.state).toBe('AVAILABLE')
            const row = cinemaInventory.filter((s) => s.row === seat.row)
            expect(seat.number).toBeGreaterThan(
              (Math.min(...row.map((s) => s.number)) + Math.max(...row.map((s) => s.number))) / 2,
            )
          }
        await expect(page.getByText('2 chỗ', { exact: false }).first()).toBeVisible()
        await panel.scrollIntoViewIfNeeded()
        await captureUi(page, { path: '../artifacts/ui/cinema-vip-right-mobile.png' })
        await ask('Đổi lại, nhóm mình đi năm người. Ghi nhận số người, chưa chọn thêm ghế nhé.')
        const beforeDirect = events.length
        const direct = await ask('Chọn giúp mình ghế H2')
        expect(direct).not.toMatch(
          /bao nhiêu|mấy (?:người|ghế)|cho (?:mình|MiMi) biết.*(?:người|ghế)/i,
        )
        expect(
          events
            .slice(beforeDirect)
            .some(
              (event) =>
                event.type === 'ui.action' &&
                (event.patch as { seats?: string[] })?.seats?.includes('H2'),
            ),
        ).toBe(true)
      }
      await captureUi(page, {
        path: `../artifacts/ui/calendar-live-${service}.png`,
        fullPage: true,
      })
    } finally {
      await mkdir('../artifacts/calendar-live', { recursive: true })
      await writeFile(
        `../artifacts/calendar-live/${service}.json`,
        JSON.stringify({ service, at, endAt, records }, null, 2),
      )
      await page.request
        .delete(`${url}/api/v1/partners/session`, { headers: { Origin: url } })
        .catch(() => undefined)
      await info.attach('live-calendar-evidence', {
        body: JSON.stringify(records),
        contentType: 'application/json',
      })
    }
  })
}
