import { test, expect } from '@playwright/test'
import { registerAndOnboard } from './helpers/account'
import { captureUi } from './helpers/captureUi'

test('transport reconnect restores context without replaying text or opening microphone', async ({
  page,
}) => {
  let connections = 0
  let dropped = false
  const sent: { type: string; service?: string }[] = []
  await page.routeWebSocket('**/api/session', (socket) => {
    const connection = ++connections
    socket.send(
      JSON.stringify({
        version: 1,
        sessionId: `reconnect-${connection}`,
        sequence: 1,
        type: 'session.ready',
        turnId: null,
        capabilities: { llm: true, stt: true, tts: false, demoTools: true },
      }),
    )
    socket.onMessage((raw) => {
      const packet = JSON.parse(String(raw))
      sent.push(packet)
      if (packet.type === 'turn.text' && !dropped) {
        dropped = true
        socket.close({ code: 1012, reason: 'QA restart' })
      }
    })
  })
  await page.goto('/?ai=local#home')
  const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await expect(card).toHaveAttribute('data-ai-connected', 'true')
  const before = connections
  await card.getByLabel('Yêu cầu cho trợ lý').fill('Giới thiệu một bộ phim đang chiếu')
  await card.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  await expect.poll(() => connections, { timeout: 10000 }).toBe(before + 1)
  await expect(card).toHaveAttribute('data-ai-connected', 'true')
  expect(sent.filter((packet) => packet.type === 'turn.text')).toHaveLength(1)
  expect(sent.filter((packet) => packet.type === 'audio.start')).toHaveLength(0)
})

for (const width of [1440, 1920]) {
  test(`opt-in AI streams text, keeps personal queries local and cancels at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const requests: Record<string, unknown>[] = []
    await page.routeWebSocket('**/api/session', (socket) => {
      let sequence = 0
      const emit = (type: string, turnId: string | null, payload = {}) =>
        socket.send(
          JSON.stringify({
            ...payload,
            version: 1,
            sessionId: 'fixture-session',
            sequence: ++sequence,
            type,
            turnId,
          }),
        )
      emit('session.ready', null, {
        capabilities: { llm: true, tts: false, stt: false, demoTools: true },
      })
      socket.onMessage((raw) => {
        const request = JSON.parse(String(raw))
        requests.push(request)
        if (request.type === 'turn.cancel') {
          emit('turn.cancelled', null, { cancelledTurnId: request.turnId })
          emit('assistant.delta', request.turnId, { text: 'Phản hồi cũ không được hiện' })
          return
        }
        if (request.type !== 'turn.text') return
        emit('state', request.turnId, { state: 'thinking' })
        if (request.text.includes('chờ lâu')) return
        emit('assistant.delta', request.turnId, { text: 'MiMi đã nhận ' })
        emit('assistant.delta', request.turnId, { text: 'yêu cầu thử nghiệm.' })
        emit('assistant.final', request.turnId, { text: 'MiMi đã nhận yêu cầu thử nghiệm.' })
        emit('turn.end', request.turnId)
      })
    })
    await page.goto('/?ai=local#login')
    await registerAndOnboard(page)
    await page
      .locator(
        (page.viewportSize()?.width ?? 1440) <= 1050
          ? '.bottom-nav .bottom-voice'
          : '.companion-call',
      )
      .click()
    const assistant = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
    await expect(assistant).toContainText('Nhập yêu cầu')
    const send = async (text: string) => {
      await assistant.getByLabel('Yêu cầu cho trợ lý').fill(text)
      await assistant.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
    }
    await send('Hãy giải thích một điều thú vị')
    await expect(assistant.getByRole('status')).toHaveText('MiMi đã nhận yêu cầu thử nghiệm.')
    const sent = requests.filter((r) => r.type === 'turn.text')
    expect(sent).toHaveLength(1)
    expect(Object.keys(sent[0]!).sort()).toEqual(['text', 'turnId', 'type', 'version'])
    await send('Thông tin cá nhân')
    await expect(assistant.getByRole('status')).toContainText('An')
    expect(requests.filter((r) => r.type === 'turn.text')).toHaveLength(1)
    await send('Một câu hỏi cần chờ lâu')
    await expect(assistant.getByRole('button', { name: 'Dừng phản hồi' })).toBeVisible()
    await assistant.getByRole('button', { name: 'Dừng phản hồi' }).click()
    await expect(assistant.getByRole('button', { name: 'Dừng phản hồi' })).toHaveCount(0)
    await expect(assistant.getByRole('status')).not.toContainText('Phản hồi cũ')
    expect(requests.some((r) => r.type === 'turn.cancel')).toBe(true)
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map((image) => image.decode().catch(() => {})))
    })
    await captureUi(page, { path: `../artifacts/ui/ai-assistant-${width}.png` })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    )
  })
}

test('AI disabled reports the limitation and does not invent a response', async ({ page }) => {
  let sent = 0
  await page.routeWebSocket('**/api/session', (socket) => {
    socket.send(
      JSON.stringify({
        version: 1,
        sessionId: 'disabled',
        sequence: 1,
        turnId: null,
        type: 'session.ready',
        capabilities: { llm: false, tts: false, stt: false, demoTools: true },
      }),
    )
    socket.onMessage(() => sent++)
  })
  await page.goto('/?ai=local#login')
  await registerAndOnboard(page)
  await page
    .locator(
      (page.viewportSize()?.width ?? 1440) <= 1050
        ? '.bottom-nav .bottom-voice'
        : '.companion-call',
    )
    .click()
  const assistant = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await expect(assistant).toContainText('AI chưa bật · Chưa thu âm')
  await assistant.getByLabel('Yêu cầu cho trợ lý').fill('Kể mình một câu chuyện')
  await assistant.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  await expect(assistant.getByRole('status')).toContainText('AI chưa được bật')
  expect(sent).toBe(0)
})

test('a validated intent runs the Stinger and opens Calling before the old turn finishes', async ({
  page,
}) => {
  await page.routeWebSocket('**/api/session', (socket) => {
    let sequence = 0
    const emit = (type: string, turnId: string | null, payload = {}) =>
      socket.send(
        JSON.stringify({
          ...payload,
          version: 1,
          sessionId: 'routing',
          sequence: ++sequence,
          type,
          turnId,
        }),
      )
    emit('session.ready', null, {
      capabilities: { llm: true, tts: false, stt: false, demoTools: true },
    })
    socket.onMessage((raw) => {
      const r = JSON.parse(String(raw))
      if (r.type !== 'turn.text') return
      emit('ui.proposal', r.turnId, {
        catalogVersion: 'mimi-sandbox-v1',
        service: 'cinema',
        surface: 'theaters',
      })
      // Intentionally no final/turn.end: intent must be enough to transition.
    })
  })
  await page.goto('/?ai=local#login')
  await registerAndOnboard(page)
  await page
    .locator(
      (page.viewportSize()?.width ?? 1440) <= 1050
        ? '.bottom-nav .bottom-voice'
        : '.companion-call',
    )
    .click()
  const assistant = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await expect(assistant).toContainText('Nhập yêu cầu')
  await assistant.getByLabel('Yêu cầu cho trợ lý').fill('Mình muốn xem phim Dune')
  await assistant.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  await expect(page).toHaveURL(/#voice$/)
  await expect(page.locator('[data-film-step="branch"]')).toBeVisible()
})

for (const [service, surface, text, expected] of [
  ['cinema', 'theaters', 'Mình muốn đi Đà Lạt xem phim Dune', '[data-film-step="branch"]'],
  ['bus', 'search', 'Đặt vé xe tới rạp xem phim Dune', '[data-surface="bus.search"]'],
  [
    'highlands',
    'menu',
    'Đặt Highlands trước khi đi Đà Lạt xem phim',
    '[data-surface="highlands.menu"]',
  ],
]) {
  test(`Calling keeps the validated ${service} proposal instead of reclassifying the handoff`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.routeWebSocket('**/api/session', (socket) => {
      let sequence = 0
      const emit = (type: string, turnId: string | null, payload = {}) =>
        socket.send(
          JSON.stringify({
            ...payload,
            version: 1,
            sessionId: 'service-handoff',
            sequence: ++sequence,
            type,
            turnId,
          }),
        )
      emit('session.ready', null, {
        capabilities: { llm: true, tts: false, stt: false, demoTools: true },
      })
      socket.onMessage((raw) => {
        const request = JSON.parse(String(raw))
        if (request.type !== 'turn.text') return
        emit('ui.proposal', request.turnId, { catalogVersion: 'mimi-sandbox-v1', service, surface })
        emit('assistant.final', request.turnId, { text: 'Bạn chọn dịch vụ nhé.' })
        emit('turn.end', request.turnId)
      })
    })
    await page.goto('/?ai=local#home')
    const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
    await expect(card).toHaveAttribute('data-ai-connected', 'true')
    await card.getByLabel('Yêu cầu cho trợ lý').fill(text!)
    await card.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
    await expect(page).toHaveURL(/#voice$/)
    if (service === 'bus')
      await expect(page.getByRole('combobox', { name: 'Điểm đi', exact: true })).toBeVisible()
    else if (service === 'highlands')
      await expect(page.getByRole('button', { name: 'Nhận tại quán', exact: true })).toBeVisible()
    else await expect(page.locator(expected!)).toBeVisible()
    if (service === 'cinema')
      await expect(page.getByLabel('Điểm đi', { exact: true })).toHaveCount(0)
  })
}

test('transport rejects invalid sessions and closes without replaying requests', async ({
  page,
}) => {
  await page.routeWebSocket('**/api/session', (socket) => {
    socket.send(
      JSON.stringify({
        version: 1,
        sessionId: 'one',
        sequence: 1,
        turnId: null,
        type: 'session.ready',
        capabilities: { llm: true, tts: false, stt: false, demoTools: true },
      }),
    )
    socket.onMessage((raw) => {
      const r = JSON.parse(String(raw))
      socket.send(
        JSON.stringify({
          version: 1,
          sessionId: 'wrong-session',
          sequence: 2,
          turnId: r.turnId,
          type: 'assistant.delta',
          text: 'Không được hiện',
        }),
      )
    })
  })
  await page.goto('/?ai=local#login')
  await registerAndOnboard(page)
  await page
    .locator(
      (page.viewportSize()?.width ?? 1440) <= 1050
        ? '.bottom-nav .bottom-voice'
        : '.companion-call',
    )
    .click()
  const assistant = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await expect(assistant).toContainText('Nhập yêu cầu')
  await assistant.getByLabel('Yêu cầu cho trợ lý').fill('Kể mình một câu chuyện')
  await assistant.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  await expect(assistant.getByRole('status')).toContainText('dữ liệu không hợp lệ')
  await expect(assistant.getByRole('status')).not.toContainText('Không được hiện')
})

test('PCM playback accepts a separate audio sequence and ignores audio after cancellation', async ({
  page,
}) => {
  await page.routeWebSocket('**/api/session', (socket) => {
    let sequence = 0
    const emit = (type: string, turnId: string | null, payload = {}) =>
      socket.send(
        JSON.stringify({
          ...payload,
          version: 1,
          sessionId: 'pcm-fixture',
          sequence: ++sequence,
          type,
          turnId,
        }),
      )
    const audio = {
      format: 'pcm_s16le',
      sampleRate: 48000,
      channels: 1,
      audioSequence: 0,
      data: Buffer.alloc(4800).toString('base64'),
    }
    emit('session.ready', null, {
      capabilities: { llm: true, tts: true, stt: false, demoTools: true },
    })
    socket.onMessage((raw) => {
      const request = JSON.parse(String(raw))
      if (request.type === 'turn.cancel') {
        emit('audio.chunk', request.turnId, { ...audio, audioSequence: 1 })
        return
      }
      if (request.type !== 'turn.text') return
      emit('assistant.final', request.turnId, { text: 'Phản hồi có audio fixture.' })
      emit('state', request.turnId, { state: 'speaking' })
      emit('audio.chunk', request.turnId, audio)
    })
  })
  await page.goto('/?ai=local#login')
  await registerAndOnboard(page)
  await page
    .locator(
      (page.viewportSize()?.width ?? 1440) <= 1050
        ? '.bottom-nav .bottom-voice'
        : '.companion-call',
    )
    .click()
  const assistant = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await expect(assistant).toContainText('Nhập yêu cầu')
  await assistant.getByLabel('Yêu cầu cho trợ lý').fill('Đọc giúp mình một câu mới')
  await assistant.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  await expect(assistant.getByRole('status')).toHaveText('MiMi đang nói với bạn.')
  await expect(assistant.getByRole('alert')).toHaveCount(0)
  await assistant.getByRole('button', { name: 'Dừng phản hồi' }).click()
  await expect(assistant.getByRole('status')).toHaveText('Đã dừng phản hồi.')
  await expect(assistant.getByRole('alert')).toHaveCount(0)
})
