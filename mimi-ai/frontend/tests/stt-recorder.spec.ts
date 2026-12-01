import { test, expect } from '@playwright/test'
import { captureUi } from './helpers/captureUi'

test.use({
  launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
})
const base = process.env.MIMI_STT_RECORDER_URL
test.skip(
  !base,
  'Opt-in: requires a recorder backed by a temporary QA directory, never user training data',
)

test('local recorder requires consent, playback and label review before saving fake QA audio', async ({
  page,
}) => {
  await page.goto(base!)
  await expect(page.getByRole('heading', { name: 'Giúp MiMi nghe rõ hơn.' })).toBeVisible()
  const record = page.getByRole('button', { name: 'Bắt đầu thu', exact: true })
  await expect(record).toBeDisabled()
  await page.locator('#speaker').fill(`qa${Date.now()}`)
  await page.locator('#consent').check()
  await expect(record).toBeEnabled()
  await record.click()
  await expect(page.locator('#status')).toContainText('Đang thu')
  // A real worklet needs enough samples to create a valid utterance.
  await page.waitForTimeout(800)
  await page.getByRole('button', { name: 'Dừng thu', exact: true }).click()
  await expect(page.locator('audio')).toBeVisible()
  const save = page.getByRole('button', { name: 'Lưu và câu tiếp', exact: true })
  await expect(save).toBeDisabled()
  await page.locator('audio').evaluate((audio: HTMLAudioElement) => audio.play())
  await expect
    .poll(() => page.locator('audio').evaluate((audio: HTMLAudioElement) => audio.ended))
    .toBe(true)
  await expect(save).toBeDisabled()
  await page.locator('#reviewed').check()
  await expect(save).toBeEnabled()
  const response = page.waitForResponse(
    (r) => r.url().endsWith('/api/recordings') && r.request().method() === 'POST',
  )
  await save.click()
  expect((await response).status()).toBe(201)
  await expect(page.locator('#status')).toContainText('Đã lưu trên máy')
  await expect(page.locator('#count')).toContainText('1 / 84')
  await expect(page.locator('#position')).toContainText('Câu 2')
})

test('recording prompts and controls remain readable on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(base!)
  await expect(page.locator('#prompt')).toContainText('MiMi')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.locator('#split').selectOption('test')
  await expect(page.locator('#position')).toContainText('1 / 12')
  await captureUi(page, { path: '../artifacts/ui/stt-recorder-mobile.png' })
})
