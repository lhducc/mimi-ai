import { captureUi } from './helpers/captureUi'
import { test, expect } from '@playwright/test'

test('production manifest, iPhone metadata and original icon are served correctly', async ({
  page,
  request,
}) => {
  await page.goto('/')
  const manifestLink = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(manifestLink).toBeTruthy()
  const manifest = await (await request.get(manifestLink!)).json()
  expect(manifest.display).toBe('standalone')
  expect(manifest.scope).toBe('/')
  expect(manifest.id).toBe('/')
  expect(manifest.start_url).toBe('/?source=pwa#home')
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute(
    'content',
    'yes',
  )
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute(
    'content',
    'MiMi',
  )
  const iconPath = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href')
  const response = await request.get(iconPath!)
  expect(response.status()).toBe(200)
  const icon = await response.body()
  expect(`${icon.readUInt32BE(16)}x${icon.readUInt32BE(20)}`).toBe('180x180')
  for (const entry of manifest.icons) {
    const response = await request.get(entry.src)
    expect(response.status()).toBe(200)
    const bytes = await response.body()
    expect(`${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`).toBe(entry.sizes)
  }
  await page.goto(manifest.start_url)
  await expect(page.getByRole('heading', { name: 'Hôm nay xem gì?' })).toBeVisible()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  const devtools = await page.context().newCDPSession(page)
  const installability = await devtools.send('Page.getInstallabilityErrors')
  // Playwright contexts are incognito; this restriction is unrelated to the app manifest.
  expect(
    installability.installabilityErrors.filter((error) => error.errorId !== 'in-incognito'),
  ).toEqual([])
})

test('installed iPhone mode opens the app and a controlled reload works offline', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'standalone', { get: () => true }),
  )
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Hôm nay xem gì?' })).toBeVisible()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForFunction(() =>
    [...document.images]
      .filter((image) => {
        const box = image.getBoundingClientRect()
        return box.width > 0 && box.top < innerHeight && box.bottom > 0
      })
      .every((image) => image.complete && image.naturalWidth > 0),
  )
  await context.setOffline(true)
  await page.goto('/?source=pwa#home')
  await expect(page.getByRole('heading', { name: 'Hôm nay xem gì?' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Điều hướng điện thoại' })).toBeInViewport({
    ratio: 1,
  })
  await page.waitForFunction(() =>
    [...document.images]
      .filter((image) => {
        const box = image.getBoundingClientRect()
        return box.width > 0 && box.top < innerHeight && box.bottom > 0
      })
      .every((image) => image.complete && image.naturalWidth > 0),
  )
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await captureUi(page, { path: '../artifacts/ui/pwa-offline-iphone-size.png' })
  await context.setOffline(false)
})
