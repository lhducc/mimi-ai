import { captureUi } from './helpers/captureUi'
import { test, expect } from '@playwright/test'

test('install prompt can be dismissed and only appinstalled marks installation complete', async ({
  page,
}) => {
  await page.goto('/#landing')
  const card = page.getByLabel('Cài MiMi lên thiết bị')
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true })
    Object.assign(event, {
      prompt: async () => {},
      userChoice: Promise.resolve({ outcome: 'dismissed' }),
    })
    window.dispatchEvent(event)
  })
  await card.getByRole('button', { name: 'Cài MiMi', exact: true }).click()
  await expect(card).toContainText('Bạn có thể cài MiMi sau')
  await expect(card.getByRole('button', { name: 'Cách cài MiMi' })).toBeVisible()
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true })
    Object.assign(event, {
      prompt: async () => {},
      userChoice: Promise.resolve({ outcome: 'accepted' }),
    })
    window.dispatchEvent(event)
  })
  await card.getByRole('button', { name: 'Cài MiMi', exact: true }).click()
  await expect(card).toContainText('Đã gửi yêu cầu cài')
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')))
  await expect(card.getByRole('link', { name: 'Mở MiMi' })).toBeVisible()
  await expect(card.getByRole('button')).toHaveCount(0)
})

test('fallback guide stays accessible and usable on small screens', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#landing')
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    const trigger = page.getByRole('button', { name: 'Cách cài MiMi' })
    await trigger.scrollIntoViewIfNeeded()
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(() =>
      [...document.images]
        .filter((i) => {
          const box = i.getBoundingClientRect()
          return box.width > 0 && box.bottom > 0 && box.top < innerHeight
        })
        .every((i) => i.complete && i.naturalWidth),
    )
    await captureUi(page, { path: `../artifacts/ui/pwa-install-landing-${width}.png` })
    await trigger.click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'iPhone / iPad', exact: true }).click()
    await expect(dialog).toContainText('Thêm vào Màn hình chính')
    await dialog.getByRole('button', { name: 'Android', exact: true }).click()
    await expect(dialog).toContainText('Cài đặt ứng dụng')
    const web = dialog.getByRole('link', { name: 'Dùng MiMi trên web' })
    await web.scrollIntoViewIfNeeded()
    await expect(web).toBeInViewport({ ratio: 1 })
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    await captureUi(page, { path: `../artifacts/ui/pwa-install-guide-${width}.png` })
    await page.keyboard.press('Escape')
    await expect(dialog).not.toBeVisible()
    await expect(trigger).toBeFocused()
  }
})

test('prompt failure opens instructions and standalone keeps only the open action', async ({
  page,
}) => {
  await page.goto('/#landing')
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true })
    Object.assign(event, {
      prompt: async () => {
        throw new Error('not available')
      },
      userChoice: Promise.resolve({ outcome: 'dismissed' }),
    })
    window.dispatchEvent(event)
  })
  await page.getByRole('button', { name: 'Cài MiMi', exact: true }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'standalone', { get: () => true }),
  )
  await page.reload()
  const card = page.getByLabel('Cài MiMi lên thiết bị')
  await expect(card.getByRole('link', { name: 'Mở MiMi' })).toBeVisible()
  await expect(card.getByRole('button')).toHaveCount(0)
})
