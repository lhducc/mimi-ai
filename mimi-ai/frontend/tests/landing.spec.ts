import { captureUi } from './helpers/captureUi'
import { test, expect } from '@playwright/test'

test('landing presents the product, lets visitors try dynamic UI and opens the app', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Bạn cứ nói, MiMi lo!' })).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Đến nội dung chính' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main-content')).toBeFocused()
  await page.getByRole('button', { name: 'Xem cách MiMi giúp bạn' }).click()
  await expect(page.locator('#landing-story')).toBeFocused()
  await page.locator('#landing-dynamic').scrollIntoViewIfNeeded()
  await page.getByRole('button', { name: '2 người', exact: true }).click()
  await page.getByRole('button', { name: 'MiMi tìm ghế', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Đã tìm thấy 2 ghế liền nhau')
  await expect(page.getByRole('img', { name: /Sơ đồ chọn ghế, 2 ghế/ })).toBeVisible()
  await expect(page.locator('#landing-page')).not.toContainText(/demo|mô phỏng|minh họa/i)
  await page.getByText('MiMi có tự quyết định thay mình không?', { exact: true }).click()
  await expect(
    page.getByText('Bạn có thể xem, sửa và kiểm tra lựa chọn', { exact: false }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Bắt đầu cùng MiMi', exact: true }).last().click()
  await expect(page).toHaveURL(/#home$/)
  await expect(page.getByRole('navigation', { name: 'Điều hướng chính' })).toBeVisible()
  await page.getByRole('button', { name: 'Giới thiệu MiMi' }).click()
  await expect(page).toHaveURL(/#landing$/)
  await expect(page.getByRole('heading', { name: 'Bạn cứ nói, MiMi lo!' })).toBeVisible()
})

test('landing fits each width and mobile menu reaches its sections without changing the route', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.goto('/#landing')
    await page.evaluate(() => document.fonts.ready)
    await page.evaluate(() => document.getElementById('landing-page')?.scrollTo(0, 0))
    await page.waitForFunction(() =>
      [...document.images]
        .filter((image) => {
          const rect = image.getBoundingClientRect()
          return rect.top < innerHeight && rect.bottom > 0 && rect.width > 0
        })
        .every((image) => image.complete && image.naturalWidth > 0),
    )
    await captureUi(page, { path: `../artifacts/ui/landing-entry-${width}.png` })
    for (const id of [
      'landing-top',
      'landing-platform',
      'landing-story',
      'landing-dynamic',
      'landing-everyday',
      'landing-questions',
    ]) {
      const section = page.locator(`#${id}`)
      await section.evaluate((element) => element.scrollIntoView({ block: 'start' }))
      await page.waitForFunction(() =>
        [...document.images]
          .filter((image) => {
            const rect = image.getBoundingClientRect()
            return rect.top < innerHeight && rect.bottom > 0 && rect.width > 0
          })
          .every((image) => image.complete && image.naturalWidth > 0),
      )
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
      expect(
        await page
          .locator(`#${id}`)
          .evaluate((element) => element.getBoundingClientRect().right <= innerWidth + 1),
      ).toBe(true)
      await captureUi(page, { path: `../artifacts/ui/landing-${id}-${width}.png` })
    }
    if (width! <= 640) {
      await page.getByRole('button', { name: 'Về đầu trang' }).click()
      await page.getByRole('button', { name: 'Mở menu', exact: true }).click()
      await expect(page.getByRole('button', { name: 'Đóng menu' })).toHaveAttribute(
        'aria-expanded',
        'true',
      )
      await page.getByRole('button', { name: 'Dịch vụ', exact: true }).click()
      await expect(page.locator('#landing-everyday')).toBeFocused()
      await expect(page.getByRole('button', { name: 'Mở menu', exact: true })).toHaveAttribute(
        'aria-expanded',
        'false',
      )
      await expect(page).toHaveURL(/#landing$/)
    }
  }
  expect(errors).toEqual([])
})

test('scroll reveals remain readable and reduced motion disables decorative loops', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const mascot = page.locator('[data-enter="visual"] > img')
  await expect(mascot).not.toHaveCSS('animation-name', 'none')
  const section = page.locator('#landing-platform')
  await page.getByRole('button', { name: 'Đa thiết bị', exact: true }).click()
  await expect(section).toBeFocused()
  await expect(section).toHaveAttribute('data-revealed', '')
  await expect(section).toHaveCSS('opacity', '1')
  const phone = section.locator('img[alt*="điện thoại"]').locator('..')
  await expect(phone).not.toHaveCSS('animation-name', 'none')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(phone).toHaveCSS('animation-name', 'none')
  await expect(mascot).toHaveCSS('animation-name', 'none')
  for (const id of ['landing-story', 'landing-dynamic', 'landing-everyday', 'landing-questions']) {
    await expect(page.locator(`#${id}`)).toHaveCSS('opacity', '1')
  }
})

test('desktop landing chapters fit below the header and menu scrolls without moving the document', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [width, height] of [
    [1920, 1080],
    [1440, 900],
    [1366, 768],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.goto('/#landing')
    await page.evaluate(() => document.fonts.ready)
    await expect(page.locator('#landing-top')).toBeInViewport({ ratio: 1 })
    const header = await page.locator('#landing-page > header').boundingBox()
    for (const id of [
      'landing-top',
      'landing-platform',
      'landing-story',
      'landing-dynamic',
      'landing-everyday',
      'landing-questions',
    ]) {
      const section = page.locator(`#${id}`)
      await expect
        .poll(
          async () => section.evaluate((e) => Math.round(e.getBoundingClientRect().height)),
          `${id} fits ${width}×${height}`,
        )
        .toBeLessThanOrEqual(height! - header!.height + 1)
    }
    for (const [label, id] of [
      ['Đa thiết bị', 'landing-platform'],
      ['MiMi có gì?', 'landing-story'],
      ['Dịch vụ', 'landing-everyday'],
      ['Bạn muốn biết', 'landing-questions'],
    ]) {
      await page.getByRole('button', { name: label!, exact: true }).click()
      await expect(page.locator(`#${id}`)).toBeFocused()
      const rect = await page.locator(`#${id}`).boundingBox()
      expect(rect!.y).toBeCloseTo(header!.height, 0)
      expect(rect!.y + rect!.height).toBeLessThanOrEqual(height! + 1)
      expect(await page.evaluate(() => scrollY)).toBe(0)
    }
    await page.getByRole('button', { name: 'Về đầu trang' }).click()
    await expect(page.locator('#landing-top')).toBeInViewport({ ratio: 1 })
  }
})
