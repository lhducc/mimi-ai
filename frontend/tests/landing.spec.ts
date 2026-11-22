import { test, expect } from '@playwright/test'

test('landing explains the demo, lets visitors try a group and opens the app', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Bạn cứ nói, MiMi lo!' })).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Đến nội dung chính' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main-content')).toBeFocused()
  await page.getByRole('button', { name: 'Xem cách MiMi giúp bạn' }).click()
  await expect(page.locator('#landing-story')).toBeFocused()
  await page.getByRole('button', { name: '2 người', exact: true }).click()
  await page.getByRole('button', { name: 'MiMi tìm ghế', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Đã tìm thấy 2 ghế liền nhau')
  await expect(page.getByRole('img', { name: /Sơ đồ minh họa, 2 ghế/ })).toBeVisible()
  await page.getByText('MiMi đã kết nối MoMo chưa?', { exact: true }).click()
  await expect(page.getByText('Chưa. Đây là dự án đang phát triển', { exact: false })).toBeVisible()
  await page.getByRole('link', { name: 'Khám phá bản demo', exact: true }).last().click()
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
    await page.screenshot({ path: `../artifacts/ui/landing-entry-${width}.png` })
    for (const id of ['landing-top', 'landing-story', 'landing-everyday', 'landing-questions']) {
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
      await page.screenshot({ path: `../artifacts/ui/landing-${id}-${width}.png` })
    }
    if (width! <= 640) {
      await page.getByRole('button', { name: 'Về đầu trang' }).click()
      await page.getByRole('button', { name: 'Mở menu', exact: true }).click()
      await expect(page.getByRole('button', { name: 'Đóng menu' })).toHaveAttribute(
        'aria-expanded',
        'true',
      )
      await page.getByRole('button', { name: 'Một ngày cùng MiMi', exact: true }).click()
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
