import { captureUi } from './helpers/captureUi'
import { test, expect, type Page } from '@playwright/test'

const chapters = [
  'landing-top',
  'landing-story',
  'landing-everyday',
  'landing-accessibility',
  'landing-platform',
  'landing-questions',
]
async function ready(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      [...document.images].map(async (image) => {
        image.loading = 'eager'
        await image.decode()
      }),
    )
  })
}

test('landing explains voice and touch, lets visitors change a choice, and opens the app', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#landing')
  await expect(page.getByRole('heading', { name: 'Bạn cứ nói, MiMi lo!' })).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Đến nội dung chính' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main-content')).toBeFocused()
  await page.getByRole('button', { name: 'Xem cách MiMi giúp bạn' }).click()
  await expect(page.locator('#landing-story')).toBeFocused()
  await page.locator('#landing-story').getByRole('button', { name: /20:30/ }).click()
  await expect(page.getByRole('status')).toContainText('Đã chọn 20:30')
  await expect(page.locator('#landing-story').getByRole('button', { name: /20:30/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#landing-story').getByRole('button', { name: /19:15/ })).toHaveAttribute('aria-pressed', 'false')
  await page.getByRole('button', { name: 'Chạm chọn', exact: true }).click()
  await page.getByRole('button', { name: 'Bình thường', exact: true }).click()
  await expect(page.getByText('Bình thường, mình nhớ rồi.', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Giọng nói', exact: true }).click()
  await expect(page.getByText('“MiMi ơi, một ly bạc xỉu ít đá.”', { exact: true })).toBeVisible()
  await expect(page.locator('#landing-dynamic')).toHaveCount(0)
  await expect(page.locator('#landing-page')).not.toContainText(/đang phát triển|demo|mô phỏng|lịch trình/i)
  await expect(
    page.locator('#landing-platform').getByRole('img', { name: /Wallpaper/ }),
  ).toHaveCount(2)
  await expect(page.locator('#landing-platform img.mascot-welcome')).toHaveCount(0)
  await page.getByText('MiMi có tự quyết định thay mình không?', { exact: true }).click()
  await expect(
    page.getByText('Bạn có thể xem, sửa và kiểm tra lựa chọn', { exact: false }),
  ).toBeVisible()
  await page.getByRole('link', { name: 'Mở MiMi', exact: true }).last().click()
  await expect(page).toHaveURL(/#login$/)
  await expect(page.getByRole('textbox', { name: 'Số điện thoại', exact: true })).toBeVisible()
})

test('signature greeting plays only on activation, can stop, ends and leaves with the page', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    Math.random = () => 0
  })
  await page.goto('/#landing')
  const art = page.locator('img.mascot-welcome').locator('..')
  await expect(art).toHaveCSS('animation-iteration-count', 'infinite')
  const audio = page.locator('audio')
  expect(await audio.evaluate((element: HTMLAudioElement) => element.paused)).toBe(true)
  const mascot = page.getByRole('button', { name: 'Nghe MiMi chào', exact: true })
  await mascot.hover()
  expect(await audio.evaluate((element: HTMLAudioElement) => element.paused)).toBe(true)
  await mascot.click()
  await expect(
    page.getByRole('button', { name: 'Dừng lời chào của MiMi', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('status').filter({ hasText: 'Hôm nay MiMi' })).toHaveText(
    'Xin chào! Hôm nay MiMi có thể giúp gì cho bạn?',
  )
  await page.getByRole('button', { name: 'Dừng lời chào của MiMi', exact: true }).click()
  expect(await audio.evaluate((element: HTMLAudioElement) => element.paused)).toBe(true)
  await mascot.click()
  await expect(mascot).toBeVisible({ timeout: 10000 })
  expect(await audio.evaluate((element: HTMLAudioElement) => element.ended)).toBe(true)
  await expect(art).toHaveCSS('animation-iteration-count', 'infinite')
  const animationTime = await art.evaluate((element) =>
    Number(element.getAnimations()[0]!.currentTime),
  )
  await expect
    .poll(() => art.evaluate((element) => Number(element.getAnimations()[0]!.currentTime)))
    .toBeGreaterThan(animationTime + 100)
  await expect(page.getByRole('status').filter({ hasText: 'Hôm nay MiMi' })).toHaveCount(0)
  await page.evaluate(() => { Math.random = () => 0.5 })
  await mascot.click()
  await expect(audio).toHaveAttribute('src', '/audio/mimi-greeting-helo.wav?v=1')
  await expect(page.getByRole('status').filter({ hasText: 'Hello, MiMi' })).toContainText('Để MiMi giúp bạn nha!')
  expect(await audio.evaluate((element: HTMLAudioElement) => element.duration)).toBeCloseTo(5, 1)
  await page.getByRole('button', { name: 'Dừng lời chào của MiMi', exact: true }).click()
  await page.evaluate(() => {
    Math.random = () => 0.99
  })
  await mascot.click()
  await expect(page.getByRole('status').filter({ hasText: 'Bạn cứ nói' })).toHaveText(
    'Bạn cứ nói, MiMi lo!',
  )
  await expect(audio).toHaveAttribute('src', '/audio/mimi-greeting-tagline.mp3?v=1')
  await page.getByRole('link', { name: 'Mở MiMi', exact: true }).first().click()
  await expect(audio).toHaveCount(0)
})

for (const [width, height] of [
  [1920, 1080],
  [1440, 900],
  [1366, 768],
  [1024, 768],
  [820, 1180],
  [768, 1024],
  [390, 844],
  [320, 640],
]) {
  test(`landing layout, images, menu and chapters at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width: width!, height: height! })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto('/#landing')
    await ready(page)
    const root = page.locator('#landing-page')
    for (const id of chapters) {
      const section = page.locator('#' + id)
      await section.evaluate((element) => element.scrollIntoView({ block: 'start' }))
      expect(await root.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(
        true,
      )
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      )
      await captureUi(page, { path: `../artifacts/ui/landing-${id}-${width}.png` })
      if (id === 'landing-accessibility') {
        await page.getByRole('button', { name: 'Chạm chọn', exact: true }).click()
        await page.getByRole('button', { name: 'Bình thường', exact: true }).click()
        await expect(page.getByText('Bình thường, mình nhớ rồi.', { exact: true })).toBeVisible()
        expect(await root.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true)
        await section.evaluate(element => element.scrollIntoView({ block: 'start' }))
        await captureUi(page, { path: `../artifacts/ui/landing-access-touch-${width}.png` })
      }
      if (width! >= 1024) {
        const header = await page.locator('#landing-page > header').boundingBox()
        expect(
          await section.evaluate((element) => element.getBoundingClientRect().height),
          `${id} at ${width}×${height}`,
        ).toBeLessThanOrEqual(height! - header!.height + 2)
      }
    }
    await page.getByRole('button', { name: 'Về đầu trang', exact: true }).click()
    if (width! <= 640) {
      await page.getByRole('button', { name: 'Mở menu', exact: true }).click()
      await expect(page.getByRole('button', { name: 'Đóng menu' })).toHaveAttribute(
        'aria-expanded',
        'true',
      )
      await page.getByRole('button', { name: 'Mỗi ngày', exact: true }).click()
      await expect(page.getByRole('button', { name: 'Mở menu', exact: true })).toHaveAttribute(
        'aria-expanded',
        'false',
      )
    } else await page.getByRole('button', { name: 'Mỗi ngày', exact: true }).click()
    await expect(page.locator('#landing-everyday')).toBeFocused()
    await expect(page).toHaveURL(/#landing$/)
    expect(errors).toEqual([])
  })
}

test('reduced motion keeps every chapter readable and stops decorative animation', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/#landing')
  await expect(page.locator('img.mascot-welcome').locator('..')).not.toHaveCSS(
    'animation-name',
    'none',
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('img.mascot-welcome').locator('..')).toHaveCSS('animation-name', 'none')
  await expect(page.locator('[class*=phoneDevice]')).toHaveCSS('animation-name', 'none')
  for (const id of chapters) await expect(page.locator('#' + id)).toHaveCSS('opacity', '1')
})

test('keyboard navigation keeps focused landing controls below the header', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#landing')
  await ready(page)
  await page.locator('#landing-story').getByRole('button', { name: /18:00/ }).focus()
  await page.keyboard.press('Tab')
  for (let index = 0; index < 12; index++) {
    await page.keyboard.press('Tab')
    await expect
      .poll(() =>
        page.evaluate(() => {
          const target = document.activeElement as HTMLElement
          if (!target || target === document.body || target.closest('header,dialog,.skip-link'))
            return true
          const rect = target.getBoundingClientRect()
          const header = document.querySelector('#landing-page > header')!.getBoundingClientRect()
          return rect.top >= header.bottom - 1 && rect.bottom <= innerHeight + 1
        }),
      )
      .toBe(true)
  }
})

test('landing voice and accessibility links preserve destinations through login', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#landing')
  await page.getByRole('link', { name: 'Trò chuyện cùng MiMi', exact: true }).click()
  await expect(page).toHaveURL(/#login$/)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mimi.demo.returnTo')!))).toBe('voice')
  await expect(page.locator('#landing-page')).toHaveCount(0)
  await page.goto('/#landing')
  await page.getByRole('link', { name: 'Mở chế độ trợ năng', exact: true }).click()
  await expect(page).toHaveURL(/#login$/)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mimi.demo.returnTo')!))).toBe('accessibility')
})

for (const width of [1440, 390]) {
  test(`device frames move together and closing invitation stays still at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/#landing')
    await expect(page.getByRole('button', { name: /Tạm dừng hiệu ứng|Bật hiệu ứng/ })).toHaveCount(0)
    const stage = page.locator('#landing-platform [class*=deviceStage]')
    await stage.scrollIntoViewIfNeeded()
    await expect(stage).toHaveCSS('animation-name', /floatOnce/)
    await expect(stage).toHaveCSS('animation-play-state', 'running')
    await expect(stage.locator('[class*=desktopDevice]')).toHaveCSS('animation-name', 'none')
    await expect(stage.locator('[class*=phoneDevice]')).toHaveCSS('animation-name', 'none')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(stage).toHaveCSS('animation-name', 'none')
    const closing = page.locator('#landing-questions [class*=closingArt]')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await closing.scrollIntoViewIfNeeded()
    await expect(closing).toHaveCSS('animation-name', 'none')
    const open = page.locator('#landing-questions').getByRole('link', { name: 'Mở MiMi', exact: true })
    await open.hover()
    await expect(open).toHaveCSS('transform', 'none')
  })
}

for (const width of [1440, 390]) {
  test(`everyday showcase gives visible selection feedback at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/#landing')
    const showcase = page.locator('#landing-everyday')
    for (const [service, request, action, key] of [
      ['Vé xe khách', '“Cuối tuần mình muốn đi Đà Lạt.”', 'Tìm chuyến xe', 'bus'],
      ['Đồ uống', '“Một ly cà phê sữa, ít đá nhé.”', 'Chọn đồ uống', 'coffee'],
      ['Vé xem phim', '“Tối nay mình muốn đi xem phim.”', 'Chọn phim', 'cinema'],
    ]) {
      const button = showcase.getByRole('button', { name: service, exact: true })
      await button.focus()
      await page.keyboard.press('Enter')
      await expect(button).toHaveAttribute('aria-pressed', 'true')
      await expect(button).toHaveCSS('background-color', 'rgb(142, 58, 172)')
      await expect(showcase.getByText(request, { exact: true })).toBeVisible()
      await expect(showcase.getByRole('link', { name: action, exact: true })).toHaveAttribute('href', '#login')
      await expect(showcase.getByRole('group', { name: 'Khám phá dịch vụ cùng MiMi' }).getByRole('button', { pressed: true })).toHaveCount(1)
      const choices = showcase.locator('fieldset')
      const option = choices.getByRole('button').last()
      await option.click()
      await expect(option).toHaveAttribute('aria-pressed', 'true')
      await expect(showcase.getByText(`Đã chọn ${(await option.innerText()).toLocaleLowerCase('vi-VN')}`, { exact: true })).toBeVisible()
      await showcase.locator('img').evaluate(async (img: HTMLImageElement) => { await img.decode() })
      await showcase.locator('[class*=dayShowcase]').evaluate(element => element.scrollIntoView({ block: 'start' }))
      await captureUi(page, { path: `../artifacts/ui/everyday-${key}-${width}.png` })
    }
  })
}
