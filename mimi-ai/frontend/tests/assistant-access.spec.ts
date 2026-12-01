import { test, expect } from '@playwright/test'
import { register } from './helpers/account'
import { captureUi } from './helpers/captureUi'

test.use({
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
})

async function artworkReady(page: import('@playwright/test').Page) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      [...document.images].map(async (image) => {
        image.loading = 'eager'
        await image.decode().catch(() => {})
      }),
    )
  })
}

for (const width of [1440, 390]) {
  test(`quick-call controls stay out of introduction and setup screens at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.addInitScript(() => {
      Object.assign(window, { mimiMicRequests: 0 })
      navigator.mediaDevices.getUserMedia = async () => {
        const state = window as unknown as { mimiMicRequests: number }
        state.mimiMicRequests++
        throw new DOMException('Unexpected microphone request', 'NotAllowedError')
      }
    })
    await page.goto('/#landing')
    const quickCall = page.getByRole('button', { name: /^(Bật|Tắt) micro$/ })
    await expect(quickCall).toHaveCount(0)
    await page.goto('/#login')
    await expect(page.getByRole('heading', { name: 'Đăng nhập', exact: true })).toBeVisible()
    await expect(quickCall).toHaveCount(0)
    await artworkReady(page)
    await captureUi(page, { path: `../artifacts/ui/assistant-access-login-${width}.png` })
    await page.getByRole('button', { name: 'Đăng ký', exact: true }).click()
    await expect(quickCall).toHaveCount(0)
    await register(page)
    await expect(quickCall).toHaveCount(0)
    await artworkReady(page)
    await captureUi(page, { path: `../artifacts/ui/assistant-access-onboarding-${width}.png` })
    await page.getByRole('button', { name: 'Tiếp tục đến địa chỉ' }).click()
    await expect(quickCall).toHaveCount(0)
    await page.getByLabel('Địa chỉ chi tiết', { exact: true }).fill('Đường thử nghiệm')
    await page.getByLabel('Phường / xã, tỉnh / thành phố', { exact: true }).fill('TP. Hồ Chí Minh')
    await page.getByRole('checkbox').check()
    await page.getByRole('button', { name: 'Bắt đầu cùng MiMi' }).click()
    await expect(quickCall).toBeVisible()
    await expect(quickCall).toBeDisabled()
    for (const route of ['voice', 'highlands', 'profile']) {
      await page.goto(`/#${route}`)
      await expect(quickCall).toBeVisible()
    }
    await page.goto('/#jollibee')
    await expect(page.getByRole('heading', { name: 'Chưa hỗ trợ đặt món' })).toBeVisible()
    await expect(quickCall).toHaveCount(0)
    await expect(page.getByRole('region', { name: 'MiMi bên bạn', exact: true })).toHaveCount(0)
    await artworkReady(page)
    await captureUi(page, { path: `../artifacts/ui/assistant-access-unavailable-${width}.png` })
    expect(
      await page.evaluate(() => (window as unknown as { mimiMicRequests: number }).mimiMicRequests),
    ).toBe(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    )
  })
}

test('entering login from an active call releases the mic and does not resume invisibly', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    const tracks: MediaStreamTrack[] = []
    Object.assign(window, { mimiAccessTracks: tracks })
    navigator.mediaDevices.getUserMedia = async (options) => {
      const stream = await original(options)
      tracks.push(...stream.getTracks())
      return stream
    }
  })
  const packets: { type: string }[] = []
  await page.routeWebSocket('**/api/session', (socket) => {
    socket.send(
      JSON.stringify({
        version: 1,
        sessionId: 'access',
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
  const mic = page.getByRole('button', { name: 'Bật micro', exact: true })
  await expect(mic).toBeEnabled()
  await mic.click()
  await expect(card).toHaveAttribute('data-voice-state', 'listening')
  await expect(page).toHaveURL(/#home$/)
  await expect(page.getByRole('button', { name: 'Tắt micro', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.getByRole('button', { name: 'Tắt micro', exact: true }).click()
  await expect(mic).toHaveAttribute('aria-pressed', 'false')
  const startsBeforePause = packets.filter((packet) => packet.type === 'audio.start').length
  await page.waitForTimeout(700)
  expect(packets.filter((packet) => packet.type === 'audio.start')).toHaveLength(startsBeforePause)
  await mic.click()
  await expect(card).toHaveAttribute('data-voice-state', 'listening')
  await page.evaluate(() => {
    location.hash = 'voice'
  })
  await expect(page.getByRole('button', { name: 'Tắt micro', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(
    page.getByRole('button', { name: 'Kết thúc cuộc nói chuyện', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
  await page.evaluate(() => {
    location.hash = 'login'
  })
  await expect(page.getByRole('heading', { name: 'Đăng nhập', exact: true })).toBeVisible()
  await expect
    .poll(() =>
      page.evaluate(() => {
        const tracks = (window as unknown as { mimiAccessTracks: MediaStreamTrack[] })
          .mimiAccessTracks
        return tracks.length > 0 && tracks.every((track) => track.readyState === 'ended')
      }),
    )
    .toBe(true)
  await expect.poll(() => packets.some((packet) => packet.type === 'turn.cancel')).toBe(true)
  const starts = packets.filter((packet) => packet.type === 'audio.start').length
  await page.waitForTimeout(700) // exceed the automatic listen-again delay
  expect(packets.filter((packet) => packet.type === 'audio.start')).toHaveLength(starts)
  await expect(page.getByRole('button', { name: /^(Bật|Tắt) micro$/ })).toHaveCount(0)
})
