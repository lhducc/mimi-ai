import { test, expect, type Page } from '@playwright/test'
import { registerAndOnboard } from './helpers/account'

// Browsers may keep a new AudioContext "suspended" (autoplay policy, iOS Safari, tab in background) while MiMi's
// TTS chunks are already arriving. Those chunks must be queued and played once audio is allowed — not dropped.
// Needs the full stack for sign-in (MIMI_CALENDAR_E2E_URL, as in personal-calendar.spec.ts); the AI session is faked.

test.use({
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
})

async function gateAudio(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { mimiPlayed: number; mimiAudioAllowed: boolean; AudioContext: typeof AudioContext }
    w.mimiPlayed = 0
    w.mimiAudioAllowed = false
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      w.mimiPlayed++
      return start.apply(this, args)
    }
    const Real = window.AudioContext
    // Reports "suspended" and holds resume() until the test allows audio, like a browser waiting for permission.
    class GatedAudioContext extends Real {
      get state() {
        return w.mimiAudioAllowed ? super.state : 'suspended'
      }
      resume() {
        return new Promise<void>((resolve, reject) => {
          const timer = setInterval(() => {
            if (!w.mimiAudioAllowed) return
            clearInterval(timer)
            Real.prototype.resume.call(this).then(resolve, reject)
          }, 20)
        })
      }
    }
    w.AudioContext = GatedAudioContext
  })
}

async function fakeSession(page: Page, chunks: number, endAfterMs: number, spacingMs = 0) {
  const cancels: string[] = []
  await page.routeWebSocket('**/api/session', (socket) => {
    let sequence = 0
    const emit = (type: string, turnId: string | null, payload = {}) =>
      socket.send(JSON.stringify({ ...payload, version: 1, sessionId: 'audio-resume', sequence: ++sequence, type, turnId }))
    emit('session.ready', null, { capabilities: { llm: true, stt: true, tts: true, demoTools: true } })
    socket.onMessage((raw) => {
      const packet = JSON.parse(String(raw))
      if (packet.type === 'turn.cancel') cancels.push(packet.turnId)
      if (packet.type !== 'turn.text') return
      emit('assistant.final', packet.turnId, { text: 'Dạ, MiMi nghe đây.' })
      emit('state', packet.turnId, { state: 'speaking' })
      const sendChunk = (i: number) =>
        emit('audio.chunk', packet.turnId, {
          format: 'pcm_s16le',
          sampleRate: 48000,
          channels: 1,
          audioSequence: i,
          data: Buffer.alloc(4800).toString('base64'),
        })
      for (let i = 0; i < chunks; i++) {
        if (spacingMs && i) setTimeout(() => sendChunk(i), i * spacingMs)
        else sendChunk(i)
      }
      setTimeout(() => emit('turn.end', packet.turnId), endAfterMs)
    })
  })
  return cancels
}

async function ask(page: Page) {
  const url = process.env.MIMI_CALENDAR_E2E_URL!
  await page.goto(`${url}/?ai=local#login`)
  await registerAndOnboard(page, '09' + String(Date.now()).slice(-8))
  await expect(page).toHaveURL(/#home$/)
  const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await expect(card).toHaveAttribute('data-ai-connected', 'true')
  await card.getByRole('button', { name: 'Hỏi MiMi ngay', exact: true }).click()
  await card.getByLabel('Yêu cầu cho trợ lý').fill('Mình muốn hỏi một câu mới')
  await card.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  return card
}

const played = (page: Page) => page.evaluate(() => (window as unknown as { mimiPlayed: number }).mimiPlayed)

test('audio that arrives while the browser keeps sound suspended plays once sound is allowed', async ({ page }) => {
  test.skip(!process.env.MIMI_CALENDAR_E2E_URL)
  await gateAudio(page)
  await fakeSession(page, 3, 100)
  const card = await ask(page)
  await expect(card.getByRole('region', { name: 'Nội dung cuộc nói chuyện' })).toContainText('Dạ, MiMi nghe đây.')
  // The server can finish before the browser lets the queued chunks play.
  await page.waitForTimeout(250)
  expect(await played(page)).toBe(0)
  await page.evaluate(() => ((window as unknown as { mimiAudioAllowed: boolean }).mimiAudioAllowed = true))
  await expect.poll(() => played(page)).toBe(3)
  await expect(card).not.toContainText('Trình duyệt chưa cho phát tiếng')
})

test('short delays between PCM chunks do not leave gaps in playback', async ({ page }) => {
  test.skip(!process.env.MIMI_CALENDAR_E2E_URL)
  await page.addInitScript(() => {
    const w = window as unknown as { mimiAudioStarts: number[] }
    w.mimiAudioStarts = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      w.mimiAudioStarts.push(args[0] ?? 0)
      return start.apply(this, args)
    }
  })
  await fakeSession(page, 3, 235, 100)
  await ask(page)
  const starts = () => page.evaluate(() => (window as unknown as { mimiAudioStarts: number[] }).mimiAudioStarts)
  await expect.poll(async () => (await starts()).length).toBe(3)
  const [first, second, third] = await starts()
  expect(second - first).toBeCloseTo(0.05, 5)
  expect(third - second).toBeCloseTo(0.05, 5)
})

test('ending the conversation drops audio still waiting for the browser', async ({ page }) => {
  test.skip(!process.env.MIMI_CALENDAR_E2E_URL)
  await gateAudio(page)
  const cancels = await fakeSession(page, 3, 10000)
  const card = await ask(page)
  await expect(card.getByRole('region', { name: 'Nội dung cuộc nói chuyện' })).toContainText('Dạ, MiMi nghe đây.')
  await card.getByRole('button', { name: 'Kết thúc cuộc nói chuyện' }).click()
  await expect.poll(() => cancels.length).toBe(1)
  await page.evaluate(() => ((window as unknown as { mimiAudioAllowed: boolean }).mimiAudioAllowed = true))
  await page.waitForTimeout(500)
  expect(await played(page)).toBe(0)
})
