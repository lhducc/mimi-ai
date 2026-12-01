import { test, expect } from '@playwright/test'
import { resolveRequest } from '../src/features/assistant/resolveRequest'
import { registerAndOnboard } from './helpers/account'
import { captureUi } from './helpers/captureUi'

const context = {
  profile: { name: 'An', phone: '0901234567', email: 'an@example.com', area: 'TP. Hồ Chí Minh' },
  signedIn: true,
  orders: [],
  reminders: [],
}
test('ordinary questions stay put; new services route, saved data and reminders stay local', () => {
  for (const text of [
    'Chào MiMi',
    'Cảm ơn nha',
    'Bây giờ mấy giờ?',
    'Highlands là gì?',
    'Hôm nay mình mệt',
    'Đơn Highlands của tôi',
    'Lịch trình sắp tới',
    'Nghe nhạc',
  ]) {
    expect(resolveRequest(text, context).kind, text).toBe('answer')
  }
  for (const [text, service] of [
    ['Chào MiMi, mình muốn đặt vé xe đi Đà Lạt', 'bus'],
    ['Đặt Highlands giao đến địa chỉ của tôi', 'highlands'],
    ['Mình muốn xem phim Dune', 'cinema'],
  ])
    expect(resolveRequest(text!, context)).toEqual({ kind: 'service', service })
  expect(resolveRequest('Nhắc tôi đặt vé xe ngày mai', context)).toMatchObject({
    kind: 'answer',
    addReminder: true,
  })
  for (const text of [
    'đọc từ này "Jollibee"',
    'MiMi phát âm Jollibee giúp mình',
    'Đánh vần Highlands',
    'Đọc tên phim Dune',
  ])
    expect(resolveRequest(text, context)).toMatchObject({ kind: 'answer', unrecognized: true })
  expect(resolveRequest('Jollibee', context)).toMatchObject({
    kind: 'answer',
    text: expect.stringContaining('đang sắp mở'),
  })
  for (const text of ['Mình muốn ăn gà rán', 'Đặt gà chiên giúp mình', 'Mình không muốn ăn gà rán'])
    expect(resolveRequest(text, context)).toMatchObject({ kind: 'answer', unrecognized: true })
})

for (const width of [1440, 1920]) {
  test(`conversation stays inside the original purple card without moving the page at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/#login')
    await registerAndOnboard(page)
    const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
    await expect(card).toHaveClass(/companion/)
    await expect(card).toHaveAttribute('data-assistant-active', 'false')
    const main = page.locator('#main-content')
    await page.evaluate(() => document.fonts.ready)
    const before = await main.boundingBox()
    const cardBefore = await card.boundingBox()
    await captureUi(page, { path: `../artifacts/ui/card-idle-${width}.png` })
    await card.getByRole('button', { name: 'Hỏi MiMi ngay', exact: true }).click()
    await expect(card).toHaveAttribute('data-assistant-active', 'true')
    expect(await main.boundingBox()).toEqual(before)
    expect(await card.boundingBox()).toEqual(cardBefore)
    const send = async (text: string) => {
      await card.getByLabel('Yêu cầu cho trợ lý').fill(text)
      await card.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
    }
    await send('Thông tin cá nhân')
    await expect(card.getByRole('status')).toContainText('An')
    await expect(page).toHaveURL(/#home$/)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('[class*="experience"] > [role="region"]')).toHaveCount(0)
    await send('Nhắc tôi gọi mẹ')
    const tasks = card.locator('details')
    await expect(tasks).toHaveAttribute('open', '')
    await tasks.getByLabel('Thời gian').fill('2099-11-30T10:00')
    await tasks.getByRole('button', { name: 'Lưu việc' }).click()
    await expect(tasks).toContainText('gọi mẹ')
    await captureUi(page, { path: `../artifacts/ui/card-active-${width}.png` })
    await page.keyboard.press('Escape')
    await expect(card).toHaveAttribute('data-assistant-active', 'false')
    await expect(card.getByRole('heading', { name: /Bạn cứ nói,\s*MiMi lo!/ })).toBeVisible()
    expect(await main.boundingBox()).toEqual(before)
  })
}

test('new service uses Stinger and transfers the request once; reduced motion skips animation', async ({
  page,
}) => {
  await page.goto('/#home')
  await page
    .locator(
      (page.viewportSize()?.width ?? 1440) <= 1050
        ? '.bottom-nav .bottom-voice'
        : '.companion-call',
    )
    .click()
  const assistant = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  const request = 'Mình muốn đặt vé xe đi Vũng Tàu cho 2 người ngày mai'
  await assistant.getByLabel('Yêu cầu cho trợ lý').fill(request)
  await assistant.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  await expect(page.getByText('Đang mở Vé xe khách', { exact: true })).toBeVisible()
  await expect(page).toHaveURL(/#voice$/)
  await expect(assistant).toHaveCount(0)
  await expect(page.getByLabel('Điểm đến')).toHaveValue('Vũng Tàu')
  await page.getByRole('button', { name: /Xem nội dung trao đổi/ }).click()
  await expect(page.getByRole('dialog').getByText(request, { exact: true })).toHaveCount(1)
  await page.keyboard.press('Escape')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#home')
  await page
    .locator(
      (page.viewportSize()?.width ?? 1440) <= 1050
        ? '.bottom-nav .bottom-voice'
        : '.companion-call',
    )
    .click()
  await assistant.getByLabel('Yêu cầu cho trợ lý').fill('Mình muốn đặt Highlands')
  await assistant.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  await expect(page).toHaveURL(/#voice$/)
  await expect(page.getByText('Đang mở Highlands Coffee', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Thêm Phin sữa đá', exact: true })).toBeVisible()
})

for (const width of [320, 390]) {
  test(`mobile keeps the original Calling entry and never adds a bottom assistant at ${width}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/#home')
    await page.locator('.bottom-nav').getByRole('button', { name: 'Gọi MiMi', exact: true }).click()
    await expect(page).toHaveURL(/#voice$/)
    await expect(page.getByRole('complementary', { name: 'Trạng thái MiMi' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'MiMi bên bạn', exact: true })).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    )
  })
}
