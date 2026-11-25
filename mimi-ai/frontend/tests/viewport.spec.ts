import { captureUi } from './helpers/captureUi'
import { test, expect } from '@playwright/test'

test('app chrome stays in the viewport while only content regions scroll', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    for (const route of [
      'home',
      'cinema',
      'food',
      'voice',
      'profile',
      'tickets',
      'history',
      'login',
    ]) {
      await page.goto(`/#${route}`)
      await page
        .locator(
          route === 'voice'
            ? '[aria-label="Không gian tác vụ với MiMi"]'
            : 'h1:visible, h2:visible',
        )
        .first()
        .waitFor()
      const bounds = await page.evaluate(() => ({
        pageHeight: document.documentElement.scrollHeight,
        pageWidth: document.documentElement.scrollWidth,
        viewportHeight: innerHeight,
        viewportWidth: innerWidth,
      }))
      if (route !== 'login')
        expect(
          bounds.pageHeight,
          `${route}: page height at ${width}×${height}`,
        ).toBeLessThanOrEqual(bounds.viewportHeight + 1)
      expect(bounds.pageWidth, `${route}: page width at ${width}×${height}`).toBeLessThanOrEqual(
        bounds.viewportWidth + 1,
      )
      if (route !== 'login') {
        if (width === 1440 && (route === 'food' || route === 'history' || route === 'home')) {
          await page.waitForFunction(() =>
            [...document.images]
              .filter((image) => {
                const box = image.getBoundingClientRect()
                return box.width > 0 && box.top < innerHeight && box.bottom > 0
              })
              .every((image) => image.complete && image.naturalWidth > 0),
          )
          await captureUi(page, { path: `../artifacts/ui/branding-${route}-desktop.png` })
        }
        const nav =
          width! <= 760
            ? page.getByRole('navigation', { name: 'Điều hướng điện thoại' })
            : page.getByRole('navigation', { name: 'Điều hướng chính' })
        await expect(nav).toBeInViewport({ ratio: 1 })
        await expect(page.locator('.topbar')).toBeInViewport({ ratio: 1 })
        if (route === 'voice') {
          await expect(
            page.getByRole('button', { name: 'Nhập yêu cầu', exact: true }),
          ).toBeInViewport({
            ratio: 1,
          })
          await expect(page.getByRole('button', { name: 'Kết thúc phiên gọi' })).toBeInViewport({
            ratio: 1,
          })
          if (width === 390)
            await captureUi(page, { path: '../artifacts/ui/viewport-voice-mobile.png' })
        }
        if (width! > 1050 && route !== 'voice')
          await expect(
            page.getByRole('button', { name: 'Hỏi MiMi ngay', exact: true }),
          ).toBeInViewport({ ratio: 1 })
      }
    }
  }
})

test('expanded home directory scrolls while desktop and mobile retain access to lower content', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.goto('/#home')
    expect(
      await page
        .locator('#main-content')
        .evaluate((element) => element.scrollHeight - element.clientHeight),
    ).toBeGreaterThan(2)
    await page.getByRole('heading', { name: 'Hôm nay xem gì?' }).scrollIntoViewIfNeeded()
    await expect(page.getByRole('heading', { name: 'Hôm nay xem gì?' })).toBeInViewport({
      ratio: 1,
    })
    await page.getByRole('button', { name: 'Chọn phim Dune: Phần Hai' }).scrollIntoViewIfNeeded()
    await expect(page.getByRole('button', { name: 'Chọn phim Dune: Phần Hai' })).toBeInViewport({
      ratio: 1,
    })
    await captureUi(page, { path: `../artifacts/ui/viewport-home-${width}.png` })
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#home')
  await page
    .getByRole('button', { name: 'Chọn phim Deadpool & Wolverine', exact: true })
    .scrollIntoViewIfNeeded()
  expect(
    await page.locator('#main-content').evaluate((element) => element.scrollTop),
  ).toBeGreaterThan(0)
  expect(await page.evaluate(() => scrollY)).toBe(0)
  await expect(page.getByRole('navigation', { name: 'Điều hướng điện thoại' })).toBeInViewport({
    ratio: 1,
  })
})
