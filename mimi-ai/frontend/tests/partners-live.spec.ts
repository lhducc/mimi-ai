import { expect, test, type Page } from '@playwright/test'
import { captureUi } from './helpers/captureUi'
import type { HighlandsCatalog } from '../src/features/food/highlandsPartnerApi'
import type { FutaDetail } from '../src/features/bus/futaPartnerApi'
import type { UiPatch } from '../src/shared/lib/uiActions'
import { readFile } from 'node:fs/promises'

test.afterEach(async ({ page, baseURL }) => {
  // Repeated QA must not consume the server's bounded session pool or leave holds.
  // Revoke only this test browser's cookie; never reset shared sandbox data.
  await page.request
    .delete('/api/v1/partners/session', {
      headers: { Origin: new URL(baseURL!).origin },
      timeout: 5000,
    })
    .catch(() => undefined)
})

async function seed(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('mimi.demo.signedIn', 'true')
    localStorage.setItem(
      'mimi.demo.profile',
      JSON.stringify({
        name: 'QA MiMi',
        phone: '0901234567',
        email: 'qa@example.com',
        area: 'TP. Hồ Chí Minh',
        ready: true,
        addresses: [{ id: 'home', label: 'Nhà', detail: 'Địa chỉ QA', area: 'TP. Hồ Chí Minh' }],
        defaultAddressId: 'home',
        consent: { version: '2026-11-23', acceptedAt: '2026-11-23T00:00:00Z' },
      }),
    )
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
}
async function noOverflow(page: Page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
  ).toBeTruthy()
}
async function reviewContextOnMobile(page: Page, name: string, label: string) {
  const original = page.viewportSize()
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 })
    const panel = page.getByRole('complementary', { name, exact: true })
    await panel.scrollIntoViewIfNeeded()
    await expect(panel).toBeVisible()
    const close = panel.getByRole('button', { name: 'Đóng so sánh', exact: true })
    await expect(close).toBeVisible()
    const bounds = (await panel.boundingBox())!
    const control = (await close.boundingBox())!
    expect(control.x + control.width).toBeLessThanOrEqual(bounds.x + bounds.width)
    await noOverflow(page)
    await page.evaluate(() => document.fonts.ready)
    await captureUi(page, {
      path: `artifacts/ui/partners-context-${label}-${width}.png`,
      fullPage: true,
    })
  }
  if (original) await page.setViewportSize(original)
}
test('Highlands live catalog, options, cart totals and order confirmation', async ({
  page,
}, info) => {
  await seed(page)
  const writes: string[] = []
  page.on('request', (r) => {
    if (r.method() === 'POST') writes.push(r.url())
  })
  await page.goto('/#food')
  const data = (await (
    await page.request.get('/api/v1/partners/highlands/catalog')
  ).json()) as HighlandsCatalog
  const store = data.stores.find((s) => s.supports_pickup && s.is_open_now)!
  await page.getByRole('button').filter({ hasText: store.name }).first().click()
  await page.getByRole('button', { name: 'Chọn món', exact: true }).click()
  const product = data.products.find((p) => p.available)!
  await expect(page.locator('[data-food-step]')).toHaveAttribute('data-food-step', 'menu')
  await page.getByRole('button', { name: `Chọn ${product.name}`, exact: true }).click()
  const editor = page.getByRole('dialog')
  await expect(editor).toBeVisible()
  await noOverflow(page)
  await captureUi(page, {
    path: `artifacts/ui/partners-highlands-options-${info.project.name}.png`,
    fullPage: true,
  })
  await editor.getByLabel('Số lượng', { exact: true }).fill('2')
  await editor.getByRole('button', { name: 'Lưu vào giỏ' }).click()
  await expect(editor).not.toBeVisible()
  await page.reload()
  await expect(page.locator('[data-food-step]')).toHaveAttribute('data-food-step', 'menu')
  await expect(page.getByRole('button', { name: 'Kiểm tra đơn', exact: true })).toBeEnabled()
  await page.getByRole('button', { name: 'Kiểm tra đơn', exact: true }).click()
  await expect(page.locator('[data-food-step]')).toHaveAttribute('data-food-step', 'review')
  await noOverflow(page)
  await captureUi(page, {
    path: `artifacts/ui/partners-highlands-review-${info.project.name}.png`,
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click()
  expect(writes.some((u) => u.endsWith('/highlands/orders'))).toBeFalsy()
  await page.getByRole('button', { name: 'Xác nhận gửi đơn', exact: true }).click()
  await expect(page.locator('[data-food-step]')).toHaveAttribute('data-food-step', 'saved')
  await expect(page.getByText(/Chờ thanh toán/).first()).toBeVisible()
  await page.getByRole('button', { name: 'Tiếp tục thanh toán', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Mở trang thanh toán' })).toHaveAttribute(
    'href',
    /localhost:5175\/thanh-toan\//,
  )
  const checkoutUrl = await page
    .getByRole('link', { name: 'Mở trang thanh toán' })
    .getAttribute('href')
  const checkout = await page.context().newPage()
  await checkout.goto(checkoutUrl!)
  await checkout.getByRole('button', { name: 'Xác nhận thanh toán', exact: true }).click()
  await expect(checkout.getByTestId('payment-status')).toContainText(/thành công/i)
  await page.getByRole('button', { name: 'Kiểm tra trạng thái', exact: true }).click()
  await expect(page.getByText(/Đã thanh toán/).first()).toBeVisible()
  await checkout.close()
  expect(writes.some((u) => u.includes('/simulate'))).toBeFalsy()
})
test('FUTA live route, seats, hold, quote and guest booking', async ({ page }, info) => {
  await seed(page)
  await page.goto('/#bus')
  await page.getByRole('combobox', { name: 'Điểm đi', exact: true }).selectOption('TP. Hồ Chí Minh')
  await page.getByRole('combobox', { name: 'Điểm đến', exact: true }).selectOption('Đà Lạt')
  await page.getByRole('combobox', { name: 'Số khách', exact: true }).selectOption('2')
  await page.getByRole('button', { name: 'Tìm chuyến', exact: true }).click()
  await expect(page.locator('[data-bus-step]')).toHaveAttribute('data-bus-step', 'trips')
  const detailResponse = page.waitForResponse(
    (r) => /\/partners\/futa\/trips\/[^?]+$/.test(r.url()) && r.request().method() === 'GET',
  )
  await page.getByRole('button', { name: 'Chọn chuyến', exact: true }).first().click()
  const detail = (await (await detailResponse).json()) as FutaDetail
  const seats = detail.decks[0]!.seats.filter((s) => s.status === 'AVAILABLE').slice(0, 2)
  for (const s of seats)
    await page.getByRole('button', { name: `Chỗ ${s.code}`, exact: true }).click()
  await page.reload()
  await expect(page.locator('[data-bus-step]')).toHaveAttribute('data-bus-step', 'seats')
  for (const s of seats)
    await expect(page.getByRole('button', { name: `Chỗ ${s.code}`, exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  await noOverflow(page)
  await captureUi(page, {
    path: `artifacts/ui/partners-futa-seats-${info.project.name}.png`,
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Chọn điểm đón trả', exact: true }).click()
  await expect(page.locator('[data-bus-step]')).toHaveAttribute('data-bus-step', 'stops')
  await page.getByRole('button').filter({ hasText: detail.pickup_points[0]!.name }).first().click()
  await page.getByRole('button').filter({ hasText: detail.dropoff_points[0]!.name }).first().click()
  await page.getByRole('button', { name: 'Kiểm tra vé xe', exact: true }).click()
  await expect(page.locator('[data-bus-step]')).toHaveAttribute('data-bus-step', 'review')
  await noOverflow(page)
  await captureUi(page, {
    path: `artifacts/ui/partners-futa-review-${info.project.name}.png`,
    fullPage: true,
  })
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click()
  await page.getByRole('button', { name: 'Xác nhận đặt vé', exact: true }).click()
  await expect(page.locator('[data-bus-step]')).toHaveAttribute('data-bus-step', 'saved')
  await expect(page.getByRole('link', { name: 'Mở trang thanh toán' })).toHaveAttribute(
    'href',
    /localhost:5174\/thanh-toan\//,
  )
  const checkout = await page.context().newPage()
  await checkout.goto(
    (await page.getByRole('link', { name: 'Mở trang thanh toán' }).getAttribute('href'))!,
  )
  await checkout.getByRole('button', { name: 'Thanh toán', exact: true }).click()
  await expect(checkout.getByRole('heading', { name: 'Đã thanh toán', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Kiểm tra trạng thái', exact: true }).click()
  await expect(page.getByText(/Đã thanh toán/).first()).toBeVisible()
  await checkout.close()
})
test('Partner outage shows an error without fixture stores or invented trips', async ({ page }) => {
  await seed(page)
  await page.route('**/api/v1/partners/highlands/catalog', (r) =>
    r.fulfill({ status: 503, json: { detail: 'PARTNER_UNAVAILABLE' } }),
  )
  await page.goto('/#food')
  await expect(page.getByRole('alert')).toContainText('Chưa kết nối được dịch vụ')
  await expect(page.getByRole('button', { name: 'Chọn món', exact: true })).toHaveCount(0)
})

async function uiDriver(page: Page, service: 'bus' | 'highlands') {
  const contexts: { service: string; revision: number; state: Record<string, unknown> }[] = []
  const results: { ok: boolean; error?: string }[] = []
  let patch: UiPatch = {}
  let actions = 0
  await page.routeWebSocket('**/api/session', (socket) => {
    let sequence = 0
    const emit = (type: string, turnId: string | null, body = {}) =>
      socket.send(
        JSON.stringify({
          ...body,
          version: 1,
          sessionId: 'partners-qa',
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
      if (packet.type === 'turn.text')
        emit('ui.action', packet.turnId, {
          catalogVersion: 'mimi-sandbox-v1',
          service,
          actionId: `partner${++actions}`,
          expectedRevision: contexts.at(-1)?.revision ?? null,
          patch,
        })
      if (packet.type === 'ui.result') {
        results.push(packet)
        emit('assistant.final', packet.turnId, {
          text: packet.ok ? 'Đã cập nhật lựa chọn.' : 'Chưa cập nhật lựa chọn.',
        })
        emit('turn.end', packet.turnId)
      }
    })
  })
  await page.goto(`/?ai=local#${service === 'bus' ? 'bus' : 'food'}`)
  const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await expect(card).toHaveAttribute('data-ai-connected', 'true')
  await expect.poll(() => contexts.at(-1)?.state.catalogReady).toBe(true)
  async function start(next: UiPatch) {
    patch = next
    await card.getByLabel('Yêu cầu cho trợ lý').fill('Cập nhật lựa chọn giúp mình')
    await card.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  }
  return {
    contexts,
    results,
    start,
    async send(next: UiPatch) {
      const before = results.length
      await start(next)
      await expect.poll(() => results.length).toBe(before + 1)
    },
  }
}
test('AI actions use live Highlands options and preserve server-priced cart', async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== 'desktop',
    'The companion input is a desktop entry point; mobile booking is covered separately',
  )
  await seed(page)
  const ai = await uiDriver(page, 'highlands')
  const catalog = (await (
    await page.request.get('/api/v1/partners/highlands/catalog')
  ).json()) as HighlandsCatalog
  const store = catalog.stores.find((s) => s.supports_pickup && s.is_open_now)!
  const product = catalog.products.find((p) => p.available)!
  await ai.send({ storeId: store.id, productId: product.id, quantity: 2, step: 'menu' })
  expect(ai.results.at(-1)?.ok).toBe(true)
  expect(ai.contexts.at(-1)?.state.lines).toMatchObject([{ productId: product.id, quantity: 2 }])
  const before = ai.contexts.at(-1)?.state.pricing
  await ai.send({ partnerView: 'sizes', focusProductId: product.id })
  expect(ai.results.at(-1)?.ok).toBe(true)
  await expect(page.getByRole('complementary', { name: 'Góc nhìn món của MiMi' })).toBeVisible()
  await reviewContextOnMobile(page, 'Góc nhìn món của MiMi', 'highlands-sizes')
  expect(ai.contexts.at(-1)?.state.pricing).toEqual(before)
  await ai.send({ lineIndex: 1, size: 'L' })
  expect(ai.results.at(-1)?.ok).toBe(true)
  expect(ai.contexts.at(-1)?.state.lines).toMatchObject([
    { productId: product.id, quantity: 2, size: 'L' },
  ])
  await ai.send({ unitIndex: 2, size: 'S' })
  expect(ai.results.at(-1)?.ok).toBe(true)
  expect(ai.contexts.at(-1)?.state.lines).toMatchObject([
    { productId: product.id, quantity: 1, size: 'L' },
    { productId: product.id, quantity: 1, size: 'S' },
  ])
  const afterSplit = ai.contexts.at(-1)?.state.pricing
  await ai.send({ productId: product.id, quantity: 2, options: ['made-up-option'] })
  expect(ai.results.at(-1)?.ok).toBe(false)
  expect(ai.contexts.at(-1)?.state.pricing).toEqual(afterSplit)
  expect(JSON.stringify(ai.contexts)).not.toContain('0901234567')
  await ai.send({ lineIndex: 1, quantity: 20 })
  expect(ai.results.at(-1)?.ok).toBe(true)
  await page.getByRole('button', { name: 'Sửa món', exact: true }).first().click()
  const editor = page.getByRole('dialog')
  await expect(editor.getByLabel('Số lượng', { exact: true })).toHaveValue('20')
  await editor.getByLabel('Ghi chú món', { exact: true }).fill('Ghi chú QA')
  await editor.getByRole('button', { name: 'Lưu vào giỏ', exact: true }).click()
  await expect(editor).not.toBeVisible()
  expect(
    (await (await page.request.get('/api/v1/partners/highlands/cart')).json()).cart.items[0]
      .quantity,
  ).toBe(20)
})

test('Stopping an in-flight Highlands AI change restores the server cart before reopening', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'desktop', 'Companion input is desktop-only')
  await seed(page)
  const ai = await uiDriver(page, 'highlands')
  const catalog = (await (
    await page.request.get('/api/v1/partners/highlands/catalog')
  ).json()) as HighlandsCatalog
  const store = catalog.stores.find((s) => s.supports_pickup && s.is_open_now)!
  const product = catalog.products.find((p) => p.available && p.sizes.some((s) => s.code === 'L'))!
  await ai.send({ storeId: store.id, productId: product.id, quantity: 2, step: 'menu' })
  const before = await (await page.request.get('/api/v1/partners/highlands/cart')).json()
  let notifyApplied!: () => void
  let releaseReply!: () => void
  const applied = new Promise<void>((resolve) => {
    notifyApplied = resolve
  })
  const released = new Promise<void>((resolve) => {
    releaseReply = resolve
  })
  await page.route('**/api/v1/partners/highlands/cart', async (route) => {
    if (route.request().method() !== 'PUT') return route.continue()
    const response = await route.fetch()
    notifyApplied()
    await released
    await route.fulfill({ response })
  })
  await ai.start({ lineIndex: 1, size: 'L' })
  await applied
  await page
    .getByRole('region', { name: 'MiMi bên bạn', exact: true })
    .getByRole('button', { name: 'Dừng phản hồi', exact: true })
    .click()
  releaseReply()
  await expect
    .poll(
      async () =>
        (await (await page.request.get('/api/v1/partners/highlands/cart')).json()).cart?.id,
    )
    .toBe(before.cart.id)
  await page.reload()
  await expect
    .poll(() => ai.contexts.at(-1)?.state.lines)
    .toMatchObject([{ size: before.cart.items[0].size, quantity: 2 }])
  expect((await (await page.request.get('/api/v1/partners/highlands/cart')).json()).revision).toBe(
    before.revision + 2,
  )
})

test('A rejected Highlands review does not leave a hidden cart or stale revision', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'desktop', 'Companion input is desktop-only')
  await seed(page)
  const ai = await uiDriver(page, 'highlands')
  const catalog = (await (
    await page.request.get('/api/v1/partners/highlands/catalog')
  ).json()) as HighlandsCatalog
  const store = catalog.stores.find((s) => s.supports_pickup && s.is_open_now)!
  await ai.send({ storeId: store.id, step: 'review' })
  expect(ai.results.at(-1)?.ok).toBe(false)
  expect((await (await page.request.get('/api/v1/partners/highlands/cart')).json()).cart).toBeNull()
  const product = catalog.products.find((p) => p.available)!
  await ai.send({ storeId: store.id, productId: product.id, quantity: 1, step: 'menu' })
  expect(ai.results.at(-1)?.ok).toBe(true)
  expect(ai.contexts.at(-1)?.state.lines).toMatchObject([{ productId: product.id, quantity: 1 }])
})
test('AI bus search and selection share live trip inventory with the form', async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== 'desktop',
    'The companion input is a desktop entry point; mobile booking is covered separately',
  )
  await seed(page)
  const ai = await uiDriver(page, 'bus')
  const date = new Date(Date.now() + 86400000).toLocaleDateString('sv-SE', {
    timeZone: 'Asia/Ho_Chi_Minh',
  })
  await ai.send({ origin: 'Đà Lạt', destination: 'TP. Hồ Chí Minh', date, count: 2, step: 'trips' })
  expect(ai.results.at(-1)?.ok).toBe(true)
  const state = ai.contexts.at(-1)!.state
  const trips = state.availableTrips as { id: string; price: number }[]
  expect(trips.length).toBeGreaterThan(0)
  expect(state.count).toBe(2)
  await ai.send({ partnerView: 'price' })
  expect(ai.results.at(-1)?.ok).toBe(true)
  expect(ai.contexts.at(-1)?.state.tripId).toBe('')
  await expect(
    page.getByRole('complementary', { name: 'Góc nhìn chuyến xe của MiMi' }),
  ).toBeVisible()
  await reviewContextOnMobile(page, 'Góc nhìn chuyến xe của MiMi', 'futa-prices')
  await ai.send({ referenceIndex: 1 })
  expect(ai.results.at(-1)?.ok).toBe(true)
  const inventory = ai.contexts.at(-1)!.state.seatInventory as { id: string; available: boolean }[]
  const seats = inventory
    .filter((s) => s.available)
    .slice(0, 2)
    .map((s) => s.id)
  await ai.send({ partnerView: 'seats' })
  expect(ai.results.at(-1)?.ok).toBe(true)
  expect(ai.contexts.at(-1)?.state.seats).toEqual([])
  await reviewContextOnMobile(page, 'Góc nhìn chuyến xe của MiMi', 'futa-seat-options')
  await ai.send({ seats, step: 'stops' })
  expect(ai.results.at(-1)?.ok).toBe(true)
  expect(ai.contexts.at(-1)?.state.seats).toEqual(seats)
  expect(Object.keys(ai.contexts.at(-1)!.state).length).toBeLessThanOrEqual(20)
  expect(JSON.stringify(ai.contexts)).not.toContain('hold_token')
  await page.request.delete('/api/v1/partners/futa/hold', {
    headers: { Origin: new URL(page.url()).origin },
  })
})

test('FUTA rejects an incomplete review and releases a hold from a canceled AI turn', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'desktop', 'Companion input is desktop-only')
  await seed(page)
  const ai = await uiDriver(page, 'bus')
  const date = new Date(Date.now() + 86400000).toLocaleDateString('sv-SE', {
    timeZone: 'Asia/Ho_Chi_Minh',
  })
  await ai.send({ origin: 'Đà Lạt', destination: 'TP. Hồ Chí Minh', date, count: 2, step: 'trips' })
  await ai.send({ referenceIndex: 1 })
  const seats = (ai.contexts.at(-1)!.state.seatInventory as { id: string; available: boolean }[])
    .filter((s) => s.available)
    .slice(0, 2)
    .map((s) => s.id)
  await ai.send({ seats, step: 'review' })
  expect(ai.results.at(-1)?.ok).toBe(false)
  expect((await (await page.request.get('/api/v1/partners/futa/state')).json()).hold).toBeNull()
  let notifyHeld!: () => void
  let releaseReply!: () => void
  const held = new Promise<void>((resolve) => {
    notifyHeld = resolve
  })
  const released = new Promise<void>((resolve) => {
    releaseReply = resolve
  })
  await page.route('**/api/v1/partners/futa/hold', async (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    const response = await route.fetch()
    notifyHeld()
    await released
    await route.fulfill({ response })
  })
  await ai.start({ seats, step: 'stops' })
  await held
  await page
    .getByRole('region', { name: 'MiMi bên bạn', exact: true })
    .getByRole('button', { name: 'Dừng phản hồi', exact: true })
    .click()
  releaseReply()
  await expect
    .poll(async () => (await (await page.request.get('/api/v1/partners/futa/state')).json()).hold)
    .toBeNull()
  expect(ai.contexts.at(-1)?.state.seats).toEqual([])
})

async function realConversation(page: Page, service: 'bus' | 'food' | 'home') {
  const contexts: { service: string; state: Record<string, unknown> }[] = []
  const events: Record<string, unknown>[] = []
  page.on('websocket', (socket) => {
    if (!socket.url().includes('/api/session')) return
    socket.on('framesent', ({ payload }) => {
      try {
        const packet = JSON.parse(String(payload))
        if (packet.type === 'ui.context') contexts.push(packet)
      } catch {
        /* Non JSON frame. */
      }
    })
    socket.on('framereceived', ({ payload }) => {
      try {
        const packet = JSON.parse(String(payload))
        if (packet.type === 'audio.chunk')
          events.push({ type: 'audio.chunk', bytes: Buffer.from(packet.data, 'base64').length })
        if (
          ['assistant.final', 'tool.result', 'error', 'turn.end', 'transcript.final'].includes(
            packet.type,
          )
        )
          events.push(packet)
      } catch {
        /* Non JSON frame. */
      }
    })
  })
  await page.goto(`/?ai=local#${service}`)
  await expect(page.getByRole('region', { name: 'MiMi bên bạn', exact: true })).toHaveAttribute(
    'data-ai-connected',
    'true',
  )
  if (service !== 'home') await expect.poll(() => contexts.at(-1)?.state.catalogReady).toBe(true)
  return {
    contexts,
    events,
    async say(text: string) {
      const before = events.filter((e) => e.type === 'turn.end').length
      const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
      if (await card.isVisible()) {
        await card.getByLabel('Yêu cầu cho trợ lý').fill(text)
        await card.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
      } else {
        await page.getByRole('button', { name: 'Nhập yêu cầu', exact: true }).click()
        await page.getByRole('textbox', { name: 'Nhắn cho MiMi' }).fill(text)
        await page.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click()
      }
      await expect
        .poll(() => events.filter((e) => e.type === 'turn.end').length, { timeout: 65000 })
        .toBeGreaterThan(before)
      await test.info().attach(`turn-${before + 1}`, {
        body: JSON.stringify({ text, events, context: contexts.at(-1) }, null, 2),
        contentType: 'application/json',
      })
      const current = events.slice(events.findLastIndex((e) => e.type === 'turn.end') - 8)
      expect(current.filter((e) => e.type === 'error')).toEqual([])
      return events.filter((e) => e.type === 'assistant.final').at(-1)?.text
    },
  }
}

test('live DeepSeek opens services from Home, asks for a store and preserves the cart when switching to FUTA', async ({
  page,
}, info) => {
  test.skip(
    process.env.MIMI_LIVE_PARTNER_AI !== '1' || info.project.name !== 'desktop',
    'Opt-in paid DeepSeek with running QA sandboxes',
  )
  test.setTimeout(240000)
  await seed(page)
  const ai = await realConversation(page, 'home')
  await ai.say(
    'Mình muốn đặt Highlands hai ly cà phê sữa đá size vừa để nhận tại quán. Mình chưa chọn cửa hàng, hỏi mình cửa hàng trước nhé.',
  )
  expect(ai.contexts.at(-1)?.service).toBe('highlands')
  expect(ai.contexts.at(-1)?.state.lines).toEqual([])
  expect(ai.contexts.at(-1)?.state.step).toBe('receive')
  const catalog = (await (
    await page.request.get('/api/v1/partners/highlands/catalog')
  ).json()) as HighlandsCatalog
  const store = catalog.stores.find(
    (s) => s.supports_pickup && s.is_open_now && s.name.includes('Nguyễn Huệ'),
  )!
  expect(store).toBeTruthy()
  await ai.say(
    `Mình chọn ${store.name}, thêm hai ly cà phê sữa đá size M để nhận tại quán này nhé.`,
  )
  expect(ai.contexts.at(-1)?.state.storeId).toBe(store.id)
  expect(ai.contexts.at(-1)?.state.lines).toMatchObject([
    { productId: 'ca-phe-sua-da', quantity: 2, size: 'M' },
  ])
  const date = new Date(Date.now() + 86400000 * 2).toLocaleDateString('sv-SE', {
    timeZone: 'Asia/Ho_Chi_Minh',
  })
  await ai.say(
    `Giữ giỏ Highlands đó, bây giờ mở vé xe FUTA và tìm chuyến từ Đà Lạt đến TP. Hồ Chí Minh ngày ${date} cho ba người, chưa chọn chuyến.`,
  )
  expect(ai.contexts.at(-1)?.service).toBe('bus')
  expect(ai.contexts.at(-1)?.state).toMatchObject({
    origin: 'Đà Lạt',
    destination: 'TP. Hồ Chí Minh',
    date,
    count: 3,
  })
  expect((ai.contexts.at(-1)?.state.availableTrips as unknown[]).length).toBeGreaterThan(0)
  expect(ai.contexts.at(-1)?.state.tripId).toBe('')
  expect(
    (await (await page.request.get('/api/v1/partners/highlands/cart')).json()).cart.items,
  ).toMatchObject([{ product_id: 'ca-phe-sua-da', quantity: 2 }])
  await info.attach('conversation', {
    body: JSON.stringify({ events: ai.events, contexts: ai.contexts }, null, 2),
    contentType: 'application/json',
  })
})

test('live DeepSeek compares Highlands sizes and edits a numbered cart line', async ({
  page,
}, info) => {
  test.skip(
    process.env.MIMI_LIVE_PARTNER_AI !== '1' || info.project.name !== 'desktop',
    'Opt-in paid DeepSeek, running QA backend and sandboxes',
  )
  test.setTimeout(180000)
  await seed(page)
  const ai = await realConversation(page, 'food')
  const data = (await (
    await page.request.get('/api/v1/partners/highlands/catalog')
  ).json()) as HighlandsCatalog
  const store = data.stores.find((s) => s.supports_pickup && s.is_open_now)!
  await page.getByRole('button').filter({ hasText: store.name }).first().click()
  await page.getByRole('button', { name: 'Chọn món', exact: true }).click()
  const p = data.products.find((p) => p.available && p.sizes.some((s) => s.code === 'L'))!
  await page.getByRole('button', { name: `Chọn ${p.name}`, exact: true }).click()
  await page.getByRole('dialog').getByLabel('Số lượng', { exact: true }).fill('2')
  await page.getByRole('dialog').getByRole('button', { name: 'Lưu vào giỏ' }).click()
  await expect.poll(() => (ai.contexts.at(-1)?.state.lines as unknown[])?.length).toBe(1)
  const before = ai.contexts.at(-1)?.state.lines
  const comparison = await ai.say(
    `So sánh giá các size của ${p.name} giúp mình, chỉ xem thôi, đừng đổi giỏ nhé.`,
  )
  expect(ai.contexts.at(-1)?.state.lines).toEqual(before)
  expect(ai.contexts.at(-1)?.state.partnerContext).toMatchObject({ productId: p.id })
  const edited = await ai.say(
    'Đổi dòng thứ nhất trong giỏ sang size L, giữ nguyên hai ly và những tùy chọn khác nhé.',
  )
  expect(ai.contexts.at(-1)?.state.lines).toMatchObject([
    { productId: p.id, size: 'L', quantity: 2 },
  ])
  const unitEdited = await ai.say(
    'Giờ chỉ đổi ly thứ hai sang size S, giữ ly thứ nhất size L và tổng hai ly nhé.',
  )
  expect(ai.contexts.at(-1)?.state.lines).toMatchObject([
    { productId: p.id, size: 'L', quantity: 1 },
    { productId: p.id, size: 'S', quantity: 1 },
  ])
  await info.attach('conversation', {
    body: JSON.stringify({ comparison, edited, unitEdited, events: ai.events }, null, 2),
    contentType: 'application/json',
  })
})

test('live DeepSeek compares FUTA then explicitly selects a numbered trip', async ({
  page,
}, info) => {
  test.skip(
    process.env.MIMI_LIVE_PARTNER_AI !== '1' || info.project.name !== 'desktop',
    'Opt-in paid DeepSeek, running QA backend and sandboxes',
  )
  test.setTimeout(180000)
  await seed(page)
  const ai = await realConversation(page, 'bus')
  await page.getByRole('combobox', { name: 'Điểm đi', exact: true }).selectOption('Đà Lạt')
  await page
    .getByRole('combobox', { name: 'Điểm đến', exact: true })
    .selectOption('TP. Hồ Chí Minh')
  await page.getByRole('combobox', { name: 'Số khách', exact: true }).selectOption('2')
  await page.getByRole('button', { name: 'Tìm chuyến', exact: true }).click()
  await expect(page.locator('[data-bus-step]')).toHaveAttribute('data-bus-step', 'trips')
  const items = ai.contexts.at(-1)?.state.availableTrips as { id: string }[]
  const comparison = await ai.say(
    'Chuyến nào rẻ nhất trong danh sách này? Chỉ so sánh, chưa chọn chuyến nhé.',
  )
  expect(ai.contexts.at(-1)?.state.tripId).toBe('')
  expect(ai.contexts.at(-1)?.state.partnerContext).toMatchObject({ view: 'price' })
  const selected = await ai.say(
    'Chọn chuyến thứ hai trong danh sách đang hiển thị cho mình, chưa chọn ghế.',
  )
  expect(ai.contexts.at(-1)?.state.tripId).toBe(items[1]!.id)
  expect(ai.contexts.at(-1)?.state.seats).toEqual([])
  const suggested = await ai.say(
    'Gợi ý hai chỗ cùng hàng còn trống cho mình, chưa chọn hoặc giữ chỗ nhé.',
  )
  expect(ai.contexts.at(-1)?.state.seats).toEqual([])
  expect(ai.contexts.at(-1)?.state.partnerContext).toMatchObject({ view: 'seats' })
  await info.attach('conversation', {
    body: JSON.stringify({ comparison, selected, suggested, events: ai.events }, null, 2),
    contentType: 'application/json',
  })
})

for (const service of ['food', 'bus'] as const)
  test(`voice ${service} synthetic mic to PhoWhisper DeepSeek d3 and live UI`, async ({
    page,
  }, info) => {
    test.skip(
      process.env.MIMI_LIVE_PARTNER_VOICE !== '1' || info.project.name !== 'desktop',
      'Opt-in: local voice models, synthetic QA WAVs, paid DeepSeek and sandbox APIs',
    )
    test.setTimeout(180000)
    const audio = (
      await readFile(`../tmp/partner-work/voice/input-${service === 'food' ? 0 : 1}.wav`)
    ).toString('base64')
    await page.addInitScript((source) => {
      let consumed = false
      navigator.mediaDevices.getUserMedia = async () => {
        const audio = new AudioContext({ sampleRate: 48000 })
        await audio.resume()
        const output = audio.createMediaStreamDestination()
        if (!consumed) {
          consumed = true
          const buffer = await audio.decodeAudioData(
            Uint8Array.from(atob(source), (c) => c.charCodeAt(0)).buffer,
          )
          const node = audio.createBufferSource()
          node.buffer = buffer
          node.connect(output)
          node.start(audio.currentTime + 0.4)
        }
        const track = output.stream.getAudioTracks()[0]!
        const stop = track.stop.bind(track)
        track.stop = () => {
          stop()
          void audio.close()
        }
        return output.stream
      }
    }, audio)
    await seed(page)
    const ai = await realConversation(page, service)
    if (service === 'food') {
      const data = (await (
        await page.request.get('/api/v1/partners/highlands/catalog')
      ).json()) as HighlandsCatalog
      const store = data.stores.find((s) => s.supports_pickup && s.is_open_now)!
      await page.getByRole('button').filter({ hasText: store.name }).first().click()
      await page.getByRole('button', { name: 'Chọn món', exact: true }).click()
    } else {
      await page.getByRole('combobox', { name: 'Điểm đi', exact: true }).selectOption('Đà Lạt')
      await page
        .getByRole('combobox', { name: 'Điểm đến', exact: true })
        .selectOption('TP. Hồ Chí Minh')
      await page.getByRole('combobox', { name: 'Số khách', exact: true }).selectOption('2')
      await page.getByRole('button', { name: 'Tìm chuyến', exact: true }).click()
      await expect(page.locator('[data-bus-step]')).toHaveAttribute('data-bus-step', 'trips')
    }
    const before = ai.contexts.at(-1)!.state
    await page.getByRole('button', { name: 'Bật micro', exact: true }).click()
    await expect
      .poll(() => ai.events.some((e) => e.type === 'turn.end'), { timeout: 120000 })
      .toBe(true)
    await page.getByRole('button', { name: 'Tắt micro', exact: true }).click()
    await info.attach('voice-evidence', {
      body: JSON.stringify(
        {
          scope:
            'Synthetic d3 WAV -> virtual microphone -> real PhoWhisper -> DeepSeek -> real UI and d3; not human microphone',
          events: ai.events,
          after: ai.contexts.at(-1),
        },
        null,
        2,
      ),
      contentType: 'application/json',
    })
    expect(ai.events.filter((e) => e.type === 'error')).toEqual([])
    expect(ai.events.some((e) => e.type === 'transcript.final')).toBe(true)
    expect(ai.events.filter((e) => e.type === 'audio.chunk').length).toBeGreaterThan(0)
    expect(ai.events.some((e) => e.type === 'assistant.final')).toBe(true)
    if (service === 'food') {
      expect(ai.contexts.at(-1)?.state.lines).toEqual(before.lines)
      expect(ai.contexts.at(-1)?.state.partnerContext).toMatchObject({ productId: 'ca-phe-sua-da' })
    } else {
      expect(ai.contexts.at(-1)?.state.tripId).toBe('')
      expect(ai.contexts.at(-1)?.state.partnerContext).toMatchObject({ view: 'price' })
    }
  })
