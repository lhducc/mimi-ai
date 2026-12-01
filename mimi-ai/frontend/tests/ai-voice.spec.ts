import { test, expect } from '@playwright/test'
import { captureUi } from './helpers/captureUi'

test.use({
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
})

for (const width of [1440, 1920]) {
  test(`one click listens, ends on silence and listens again without Send at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript(() => {
      const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
      const tracks: MediaStreamTrack[] = []
      Object.assign(window, { mimiTracks: tracks })
      navigator.mediaDevices.getUserMedia = async (options) => {
        const stream = await original(options)
        tracks.push(...stream.getTracks())
        return stream
      }
    })
    const packets: Record<string, unknown>[] = []
    let turns = 0
    let firstTurn = ''
    let beginReply: () => void = () => {}
    let finishReply: () => void = () => {}
    await page.routeWebSocket('**/api/session', (socket) => {
      let sequence = 0
      let ended = false
      const emit = (type: string, turnId: string | null, payload = {}) =>
        socket.send(
          JSON.stringify({
            ...payload,
            version: 1,
            sessionId: 'handsfree',
            sequence: ++sequence,
            type,
            turnId,
          }),
        )
      emit('session.ready', null, {
        capabilities: { llm: true, stt: true, tts: false, demoTools: true },
      })
      socket.onMessage((raw) => {
        const p = JSON.parse(String(raw))
        packets.push(p)
        if (p.type === 'audio.start') {
          turns++
          if (turns === 1) firstTurn = p.turnId
          emit('state', p.turnId, { state: 'listening' })
        }
        if (p.type === 'audio.chunk' && p.turnId === firstTurn && p.sequence === 5 && !ended) {
          ended = true
          emit('input.end', p.turnId, { reason: 'speech-end' })
          emit('transcript.final', p.turnId, { text: 'Chào MiMi' })
          emit('state', p.turnId, { state: 'thinking' })
          beginReply = () => {
            emit('assistant.final', p.turnId, { text: 'MiMi ở đây.' })
            emit('state', p.turnId, { state: 'speaking' })
          }
          finishReply = () => emit('turn.end', p.turnId)
        }
        if (p.type === 'audio.chunk' && p.turnId === firstTurn && p.sequence === 1)
          emit('transcript.partial', p.turnId, { text: 'Chào MiMi' })
      })
    })
    await page.goto('/?ai=local#home')
    const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
    await expect(card).toHaveAttribute('data-ai-connected', 'true')
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(
        [...document.images].map(async (image) => {
          image.loading = 'eager'
          await image.decode().catch(() => {})
        }),
      )
    })
    await page.waitForFunction(() =>
      [...document.images].every((image) => image.complete && image.naturalWidth > 0),
    )
    const main = await page.locator('#main-content').boundingBox()
    const description = card.getByText('Một lời nói, bớt nhiều thao tác.')
    await expect(description).toBeVisible()
    await expect(card.locator('.mascot')).toHaveClass(/mascot-callIdle/)
    const callBefore = await card
      .getByRole('button', { name: 'Hỏi MiMi ngay', exact: true })
      .boundingBox()
    const inputBefore = await card.getByLabel('Yêu cầu cho trợ lý').boundingBox()
    await captureUi(page, { path: `../artifacts/ui/card-final-idle-${width}.png` })
    await card.getByRole('button', { name: 'Hỏi MiMi ngay', exact: true }).click()
    await expect(card).toHaveAttribute('data-voice-state', 'listening')
    await expect(card.locator('.mascot')).toHaveClass(/mascot-callListening/)
    await expect(card.getByRole('status')).toHaveText('MiMi đang nghe bạn.')
    const conversation = card.getByRole('region', { name: 'Nội dung cuộc nói chuyện' })
    await expect(conversation).toContainText('Chào MiMi')
    await expect(card.getByRole('heading', { name: /Bạn cứ nói/ })).toHaveCount(0)
    await captureUi(page, { path: `../artifacts/ui/card-final-listening-${width}.png` })
    await expect(card).toHaveAttribute('data-voice-state', 'thinking')
    await expect(card.locator('.mascot')).toHaveClass(/mascot-callThinking/)
    await expect(card.getByRole('status')).toHaveText('MiMi đang suy nghĩ…')
    beginReply()
    await expect(card).toHaveAttribute('data-voice-state', 'speaking')
    await expect(card.locator('.mascot')).toHaveClass(/mascot-callSuggesting/)
    await expect(card.getByRole('status')).toHaveText('MiMi đang nói với bạn.')
    await expect(conversation).toContainText('MiMi ở đây.')
    await captureUi(page, { path: `../artifacts/ui/card-conversation-response-${width}.png` })
    finishReply()
    await expect.poll(() => turns).toBe(2)
    await expect(card).toHaveAttribute('data-voice-state', 'listening')
    expect(packets.some((p) => p.type === 'audio.end')).toBe(false)
    await expect(card.getByRole('button', { name: 'Gửi lời nói' })).toHaveCount(0)
    await expect(card).not.toContainText('Bạn luôn là người xác nhận thanh toán')
    expect(await page.locator('#main-content').boundingBox()).toEqual(main)
    await expect(conversation).toContainText('MiMi ở đây.')
    expect(
      await card.getByRole('button', { name: 'Kết thúc cuộc nói chuyện' }).boundingBox(),
    ).toEqual(callBefore)
    expect(await card.getByLabel('Yêu cầu cho trợ lý').boundingBox()).toEqual(inputBefore)
    const input = await card.getByLabel('Yêu cầu cho trợ lý').boundingBox()
    const suggestion = await card
      .getByRole('button', { name: /Cùng mình lên kế hoạch chuyến đi/ })
      .boundingBox()
    expect(input!.y).toBeGreaterThan(suggestion!.y + suggestion!.height)
    await card.getByRole('button', { name: 'Kết thúc cuộc nói chuyện' }).click()
    await expect(card.getByRole('heading', { name: /Bạn cứ nói/ })).toBeVisible()
    await expect
      .poll(() =>
        page.evaluate(() =>
          (window as unknown as { mimiTracks: MediaStreamTrack[] }).mimiTracks.every(
            (t) => t.readyState === 'ended',
          ),
        ),
      )
      .toBe(true)
  })
}

test('a long Calling response scrolls without moving controls on a short desktop', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 760 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  let respond = () => {}
  await page.routeWebSocket('**/api/session', (socket) => {
    let sequence = 0
    const emit = (type: string, turnId: string | null, payload = {}) =>
      socket.send(
        JSON.stringify({
          ...payload,
          version: 1,
          sessionId: 'long-response',
          sequence: ++sequence,
          type,
          turnId,
        }),
      )
    emit('session.ready', null, {
      capabilities: { llm: true, stt: true, tts: false, demoTools: true },
    })
    socket.onMessage((raw) => {
      const packet = JSON.parse(String(raw))
      if (packet.type !== 'audio.start') return
      respond = () => {
        emit('input.end', packet.turnId)
        emit('transcript.final', packet.turnId, { text: 'Giúp mình lên kế hoạch cuối tuần nhé.' })
        emit('assistant.final', packet.turnId, {
          text: 'Mình cùng lên kế hoạch nhé. '.repeat(50) + 'Hẹn bạn cuối tuần!',
        })
        emit('state', packet.turnId, { state: 'speaking' })
      }
    })
  })
  await page.goto('/?ai=local#home')
  const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await expect(card).toHaveAttribute('data-ai-connected', 'true')
  const before = await card
    .getByRole('button', { name: 'Hỏi MiMi ngay', exact: true })
    .boundingBox()
  await card.getByRole('button', { name: 'Hỏi MiMi ngay', exact: true }).click()
  await expect(card).toHaveAttribute('data-voice-state', 'listening')
  respond()
  const content = card.getByRole('region', { name: 'Nội dung cuộc nói chuyện' })
  await expect(content).toContainText('Hẹn bạn cuối tuần!')
  expect(await content.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(
    true,
  )
  await content.focus()
  await page.keyboard.press('End')
  await expect.poll(() => content.evaluate((element) => element.scrollTop)).toBeGreaterThan(0)
  expect(
    await card.getByRole('button', { name: 'Kết thúc cuộc nói chuyện' }).boundingBox(),
  ).toEqual(before)
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      [...document.images].map(async (image) => {
        image.loading = 'eager'
        await image.decode().catch(() => {})
      }),
    )
  })
  await captureUi(page, { path: '../artifacts/ui/card-conversation-long-1440.png' })
  await card.getByRole('button', { name: 'Kết thúc cuộc nói chuyện' }).click()
})

test('the same voice session survives intent and Stinger into the original Calling UI', async ({
  page,
}) => {
  let connections = 0
  let starts = 0
  await page.routeWebSocket('**/api/session', (socket) => {
    connections++
    let sequence = 0
    let routed = false
    const emit = (type: string, turnId: string | null, payload = {}) =>
      socket.send(
        JSON.stringify({
          ...payload,
          version: 1,
          sessionId: 'handoff',
          sequence: ++sequence,
          type,
          turnId,
        }),
      )
    emit('session.ready', null, {
      capabilities: { llm: true, stt: true, tts: false, demoTools: true },
    })
    socket.onMessage((raw) => {
      const p = JSON.parse(String(raw))
      if (p.type === 'audio.start') starts++
      if (p.type === 'audio.chunk' && p.sequence === 3 && !routed) {
        routed = true
        emit('input.end', p.turnId)
        emit('transcript.final', p.turnId, { text: 'Đặt vé xe đi Đà Lạt cho ba người' })
        emit('state', p.turnId, { state: 'thinking' })
        emit('ui.proposal', p.turnId, {
          catalogVersion: 'mimi-sandbox-v1',
          service: 'bus',
          surface: 'search',
        })
        emit('ui.action', p.turnId, {
          catalogVersion: 'mimi-sandbox-v1',
          actionId: 'voice-action',
          service: 'bus',
          expectedRevision: null,
          patch: { destination: 'Đà Lạt', count: 3, step: 'search' },
        })
      }
      if (p.type === 'ui.result' && p.actionId === 'voice-action') {
        expect(p.ok).toBe(true)
        emit('assistant.final', p.turnId, { text: 'Đã điền hành trình cho ba người.' })
        emit('turn.end', p.turnId)
      }
    })
  })
  await page.goto('/?ai=local#home')
  const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await expect(card).toHaveAttribute('data-ai-connected', 'true')
  const openedConnections = connections
  await card.getByRole('button', { name: 'Hỏi MiMi ngay', exact: true }).click()
  await expect(page.getByText('Đang mở Vé xe khách', { exact: true })).toBeVisible()
  await expect(page).toHaveURL(/#voice$/)
  await expect(page.getByLabel('Điểm đến')).toHaveValue('Đà Lạt')
  await expect(page.locator('[data-bus-step="search"]')).toBeVisible()
  await expect(page.locator('select[name=count]')).toHaveCount(0)
  await expect.poll(() => starts).toBe(2)
  expect(connections).toBe(openedConnections)
  await expect(page.getByRole('complementary', { name: 'Trạng thái MiMi' })).toContainText(
    'MiMi đang nghe',
  )
  await page.getByRole('button', { name: 'Kết thúc phiên gọi' }).click()
})

test('local text replies keep Calling listening and explicit End still stops it', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start
    Object.assign(window, { mimiPlayed: 0 })
    AudioBufferSourceNode.prototype.start = function (...args) {
      const state = window as unknown as { mimiPlayed: number }
      state.mimiPlayed++
      return start.apply(this, args)
    }
  })
  const packets: Record<string, unknown>[] = []
  await page.routeWebSocket('**/api/session', (socket) => {
    let sequence = 1
    socket.send(
      JSON.stringify({
        version: 1,
        sessionId: 'local-reply',
        sequence: 1,
        turnId: null,
        type: 'session.ready',
        capabilities: { llm: true, stt: true, tts: true, demoTools: true },
      }),
    )
    socket.onMessage((raw) => {
      const packet = JSON.parse(String(raw))
      packets.push(packet)
      if (packet.type !== 'turn.speak') return
      const emit = (type: string, payload = {}) =>
        socket.send(
          JSON.stringify({
            ...payload,
            version: 1,
            sessionId: 'local-reply',
            sequence: ++sequence,
            turnId: packet.turnId,
            type,
          }),
        )
      emit('state', { state: 'speaking' })
      // 750ms of queued PCM; turn.end arrives before playback is done.
      emit('audio.chunk', {
        format: 'pcm_s16le',
        sampleRate: 48000,
        channels: 1,
        audioSequence: 0,
        data: Buffer.alloc(72000).toString('base64'),
      })
      emit('turn.end')
    })
  })
  await page.goto('/?ai=local#home')
  const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await expect(card).toHaveAttribute('data-ai-connected', 'true')
  await card.getByRole('button', { name: 'Hỏi MiMi ngay', exact: true }).click()
  await expect(card).toHaveAttribute('data-voice-state', 'listening')
  for (const [text, reply] of [
    ['Jollibee', 'Jollibee đang sắp mở'],
    ['Cảm ơn nha', 'Có MiMi đây!'],
  ]) {
    const starts = packets.filter((packet) => packet.type === 'audio.start').length
    await card.getByLabel('Yêu cầu cho trợ lý').fill(text)
    await card.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
    await expect(card.getByRole('region', { name: 'Nội dung cuộc nói chuyện' })).toContainText(
      reply,
    )
    await expect(card).toHaveAttribute('data-voice-state', 'speaking')
    await page.waitForTimeout(450)
    expect(packets.filter((packet) => packet.type === 'audio.start')).toHaveLength(starts)
    await expect
      .poll(() => packets.filter((packet) => packet.type === 'audio.start').length)
      .toBeGreaterThan(starts)
    await expect(card).toHaveAttribute('data-voice-state', 'listening')
    await expect(card.getByRole('button', { name: 'Kết thúc cuộc nói chuyện' })).toBeVisible()
  }
  expect(packets.some((packet) => packet.type === 'turn.text')).toBe(false)
  expect(
    packets.filter((packet) => packet.type === 'turn.speak').map((packet) => packet.text),
  ).toEqual([
    expect.stringContaining('Jollibee đang sắp mở'),
    expect.stringContaining('Có MiMi đây!'),
  ])
  expect(await page.evaluate(() => (window as unknown as { mimiPlayed: number }).mimiPlayed)).toBe(
    2,
  )
  await card.getByRole('button', { name: 'Kết thúc cuộc nói chuyện' }).click()
  await expect(card.getByRole('button', { name: 'Hỏi MiMi ngay', exact: true })).toBeVisible()
  const startsAfterEnd = packets.filter((packet) => packet.type === 'audio.start').length
  // Also allow the normal automatic-listen delay to elapse after explicit End.
  await page.waitForTimeout(600)
  expect(packets.filter((packet) => packet.type === 'audio.start')).toHaveLength(startsAfterEnd)
  await expect(card).toHaveAttribute('data-voice-state', 'idle')
})

test('reading a brand sends the original request to AI and plays audio without ending Calling', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start
    Object.assign(window, { mimiPlayed: 0 })
    AudioBufferSourceNode.prototype.start = function (...args) {
      const state = window as unknown as { mimiPlayed: number }
      state.mimiPlayed++
      return start.apply(this, args)
    }
  })
  const requests: string[] = []
  let starts = 0
  await page.routeWebSocket('**/api/session', (socket) => {
    let sequence = 0
    const emit = (type: string, turnId: string | null, payload = {}) =>
      socket.send(
        JSON.stringify({
          ...payload,
          version: 1,
          sessionId: 'read-brand',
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
      if (packet.type === 'audio.start') starts++
      if (packet.type !== 'turn.text') return
      requests.push(packet.text)
      emit('assistant.final', packet.turnId, { text: 'Jollibee.' })
      emit('state', packet.turnId, { state: 'speaking' })
      emit('audio.chunk', packet.turnId, {
        format: 'pcm_s16le',
        sampleRate: 48000,
        channels: 1,
        audioSequence: 0,
        data: Buffer.alloc(4800).toString('base64'),
      })
      setTimeout(() => emit('turn.end', packet.turnId), 300)
    })
  })
  await page.goto('/?ai=local#home')
  const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await expect(card).toHaveAttribute('data-ai-connected', 'true')
  await card.getByRole('button', { name: 'Hỏi MiMi ngay', exact: true }).click()
  await expect(card).toHaveAttribute('data-voice-state', 'listening')
  const text = 'đọc từ này "Jollibee"'
  await card.getByLabel('Yêu cầu cho trợ lý').fill(text)
  await card.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  await expect.poll(() => requests).toEqual([text])
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { mimiPlayed: number }).mimiPlayed))
    .toBe(1)
  await expect.poll(() => starts).toBe(2)
  await expect(card).toHaveAttribute('data-voice-state', 'listening')
  await expect(card.getByRole('region', { name: 'Nội dung cuộc nói chuyện' })).toContainText(
    'Jollibee.',
  )
  await expect(card).not.toContainText('Jollibee đang sắp mở')
  await card.getByRole('button', { name: 'Kết thúc cuộc nói chuyện' }).click()
})

test('denied microphone keeps the bottom-of-card text input available', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException('Denied', 'NotAllowedError')
    }
  })
  const packets: Record<string, unknown>[] = []
  await page.routeWebSocket('**/api/session', (socket) => {
    socket.send(
      JSON.stringify({
        version: 1,
        sessionId: 'denied',
        sequence: 1,
        turnId: null,
        type: 'session.ready',
        capabilities: { llm: true, stt: true, tts: false, demoTools: true },
      }),
    )
    socket.onMessage((raw) => packets.push(JSON.parse(String(raw))))
  })
  await page.goto('/?ai=local#home')
  const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await expect(card).toHaveAttribute('data-ai-connected', 'true')
  await card.getByRole('button', { name: 'Hỏi MiMi ngay', exact: true }).click()
  await expect(card.getByRole('status')).toContainText('Chưa mở được micro')
  expect(packets).toHaveLength(0)
  await card.getByLabel('Yêu cầu cho trợ lý').fill('Kể chuyện nhé')
  await card.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  await expect.poll(() => packets.some((p) => p.type === 'turn.text')).toBe(true)
})

test('a late microphone grant is released after the conversation was ended', async ({ page }) => {
  await page.addInitScript(() => {
    const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    const tracks: MediaStreamTrack[] = []
    let grant: () => void
    const permission = new Promise<void>((resolve) => {
      grant = resolve
    })
    Object.assign(window, { mimiLateTracks: tracks, mimiGrant: () => grant() })
    navigator.mediaDevices.getUserMedia = async (options) => {
      await permission
      const stream = await original(options)
      tracks.push(...stream.getTracks())
      return stream
    }
  })
  const packets: unknown[] = []
  await page.routeWebSocket('**/api/session', (socket) => {
    socket.send(
      JSON.stringify({
        version: 1,
        sessionId: 'late',
        sequence: 1,
        turnId: null,
        type: 'session.ready',
        capabilities: { llm: true, stt: true, tts: false, demoTools: true },
      }),
    )
    socket.onMessage((raw) => packets.push(raw))
  })
  await page.goto('/?ai=local#home')
  const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await expect(card).toHaveAttribute('data-ai-connected', 'true')
  await card.getByRole('button', { name: 'Hỏi MiMi ngay', exact: true }).click()
  await expect(card).toContainText('Đang mở micro')
  await card.getByRole('button', { name: 'Kết thúc cuộc nói chuyện' }).click()
  await page.evaluate(() => (window as unknown as { mimiGrant: () => void }).mimiGrant())
  await expect
    .poll(() =>
      page.evaluate(() => {
        const tracks = (window as unknown as { mimiLateTracks: MediaStreamTrack[] }).mimiLateTracks
        return tracks.length > 0 && tracks.every((track) => track.readyState === 'ended')
      }),
    )
    .toBe(true)
  expect(packets).toHaveLength(0)
})
