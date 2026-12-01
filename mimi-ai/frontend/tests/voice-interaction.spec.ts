import { captureUi } from './helpers/captureUi'
import { test, expect, type Page } from '@playwright/test'
import { isTimePreferenceOnly } from '../src/shared/lib/requestIntent'

test('time constraints stay suggestions until a selection or delegation', () => {
  for (const text of [
    'Mình rảnh sau 20 giờ',
    'Chỉ xem sau 20h',
    'Mình bận trước tám giờ',
    'Rảnh sau 20 giờ, gợi ý suất phù hợp nhé',
  ])
    expect(isTimePreferenceOnly(text)).toBe(true)
  for (const text of [
    'Bạn chọn suất 21:15',
    'Đặt suất 20:30 sau đó chọn ghế',
    'Rảnh sau 20 giờ, chọn suất 21:15, chưa chọn ghế',
    'Rảnh sau 20 giờ, bạn tự chọn suất giúp mình',
  ])
    expect(isTimePreferenceOnly(text)).toBe(false)
})

async function send(page: Page, text: string) {
  await page.getByRole('button', { name: 'Nhập yêu cầu', exact: true }).click()
  await page.getByLabel('Nhắn cho MiMi').fill(text)
  await page.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(
    page.getByRole('complementary', { name: 'Trạng thái MiMi' }).getByRole('status'),
  ).not.toHaveText(text)
}
async function start(page: Page) {
  await page.getByRole('button', { name: /Đặt vé xem phim/ }).click()
  await expect(page.locator('[data-surface="cinema.theaters"]')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(() =>
    [...document.images].every((img) => img.complete && img.naturalWidth > 0),
  )
  await captureUi(page, {
    path: `../artifacts/ui/dynamic-theaters-${page.viewportSize()!.width}.png`,
  })
  await page.getByRole('button', { name: /Quốc Thanh/ }).click()
  await page.getByRole('button', { name: 'Chọn phim Dune: Phần Hai', exact: true }).click()
}

test('availability with a clock time never auto-selects the local demo showtime', async ({
  page,
}) => {
  await page.goto('/#voice')
  await start(page)
  await send(page, 'Mình rảnh sau 20:30, gợi ý suất phù hợp nhé')
  await expect(
    page.getByRole('complementary', { name: 'Trạng thái MiMi' }).getByRole('status'),
  ).toContainText('Mình giữ lựa chọn hiện có')
  await expect(page.locator('[data-surface="cinema.times"]')).toBeVisible()
  await expect(page.locator('[data-surface="cinema.seats"]')).toHaveCount(0)
  await send(page, 'Chọn suất 21:15')
  await expect(page.locator('[data-surface="cinema.seats"]')).toBeVisible()
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('mimi.demo.booking')!).time),
  ).toBe('21:15')
})

test('theater-first task remembers a named movie, compares real fixtures and invalidates seats on changes', async ({
  page,
}) => {
  await page.goto('/#voice')
  await send(page, 'Mình muốn xem Dune cho 5 người')
  await expect(page.getByRole('heading', { name: /Bạn muốn xem .*ở rạp nào/ })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Lựa chọn hiện tại' })).toContainText('Dune')
  await page.getByRole('button', { name: /Quốc Thanh/ }).click()
  await expect(page.locator('[data-surface="cinema.times"]')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Chọn suất 18:00, hết chỗ' })).toBeDisabled()
  await expect(page.getByText('49 / 60 ghế trống')).toHaveCount(0)
  await send(page, 'Suất nào còn nhiều ghế đẹp?')
  await expect(page.getByText('49 / 60 ghế trống')).toBeVisible()
  await page.getByRole('button', { name: 'Chọn suất 20:30', exact: true }).click()
  await page.getByRole('button', { name: 'MiMi chọn giúp', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Ghế D4', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByRole('button', { name: 'Ghế B4, đã đặt' })).toBeDisabled()
  await page.getByRole('button', { name: 'Xem lại lựa chọn', exact: true }).click()
  await expect(page.getByText('325.000 ₫')).toBeVisible()
  await page.getByRole('button', { name: 'Đổi rạp: Cinestar Quốc Thanh', exact: true }).click()
  await page.getByRole('button', { name: /Hai Bà Trưng/ }).click()
  await expect(page.locator('[data-surface="cinema.times"]')).toBeVisible()
  await page.getByRole('button', { name: 'Chọn suất 21:15', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Ghế D4', exact: true })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await expect(page.getByLabel('Số người')).toHaveValue('5')
  await page.getByRole('button', { name: 'MiMi chọn giúp', exact: true }).click()
  await page.getByRole('button', { name: 'Xem lại lựa chọn', exact: true }).click()
  await page.getByRole('button', { name: 'Tự chọn dịch vụ' }).click()
  await page.getByRole('button', { name: 'Gọi MiMi', exact: true }).first().click()
  await expect(page).toHaveURL(/#voice$/)
  await expect(page.getByRole('region', { name: 'MiMi bên bạn', exact: true })).toHaveCount(0)
  await expect(page.locator('[data-surface="cinema.review"]')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: /Tiếp tục lựa chọn đang có/ }).click()
  await expect(page.getByText('325.000 ₫')).toBeVisible()
  await page.getByRole('button', { name: 'Tiếp tục với lựa chọn này' }).click()
  await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible()
})

test('empty catalog, unsupported requests and interrupted work preserve a usable task', async ({
  page,
}) => {
  await page.goto('/#voice')
  await page.getByRole('button', { name: /Đặt vé xem phim/ }).click()
  await page.getByRole('button', { name: 'Ngắt lời MiMi' }).click()
  await page.waitForTimeout(600)
  await expect(page.getByRole('button', { name: /Đặt vé xem phim/ })).toBeVisible()
  await send(page, 'Đặt máy bay đi Nhật')
  await expect(page.getByRole('complementary', { name: 'Trạng thái MiMi' })).toContainText(
    'MiMi hiện có vé phim, vé xe và Highlands demo',
  )
  await send(page, 'Mình muốn xem Trại Giam Hạnh Phúc')
  await page.getByRole('button', { name: /Sinh Viên/ }).click()
  await expect(page.getByText('Chưa có Trại Giam Hạnh Phúc')).toBeVisible()
  await page.getByRole('button', { name: 'Chọn phim Deadpool & Wolverine' }).click()
  await expect(page.getByText('Chưa có suất chiếu phù hợp')).toBeVisible()
  await page.getByRole('button', { name: 'Chọn rạp khác' }).click()
  await page.getByRole('button', { name: /Quốc Thanh/ }).click()
  await expect(page.locator('[data-surface="cinema.times"]')).toBeVisible()
  await send(page, '22:00')
  await expect(page.getByRole('complementary', { name: 'Trạng thái MiMi' })).toContainText(
    'chưa có suất còn chỗ',
  )
})

test('input and history are accessible optional layers, voice demo does not request a microphone', async ({
  page,
}) => {
  await page.goto('/#voice')
  await expect(page.getByRole('textbox', { name: 'Nhắn cho MiMi' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Xem nội dung trao đổi (0)' }).click()
  await expect(page.getByRole('dialog')).toContainText('Chưa có nội dung trao đổi')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Xem nội dung trao đổi (0)' })).toBeFocused()
  await page.getByRole('button', { name: 'Bật chế độ giọng nói' }).click()
  await expect(page.getByText('Chưa thu âm')).toBeVisible()
  await page.getByRole('button', { name: 'Nhập yêu cầu', exact: true }).click()
  await expect(page.getByLabel('Nhắn cho MiMi')).toBeFocused()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Nhập yêu cầu', exact: true })).toHaveAttribute(
    'aria-expanded',
    'true',
  )
  await page.getByLabel('Nhắn cho MiMi').fill('Dune')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Nhập yêu cầu', exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Nhập yêu cầu', exact: true }).click()
  await expect(page.getByLabel('Nhắn cho MiMi')).toHaveValue('Dune')
  await page.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click()
  await expect(page.getByRole('complementary', { name: 'Trạng thái MiMi' })).toContainText(
    'Bạn · MiMi đang xử lý',
  )
  await expect(
    page.getByRole('complementary', { name: 'Trạng thái MiMi' }).getByRole('heading'),
  ).toHaveText('Dune')
  await expect(page.locator('[data-surface="cinema.theaters"]')).toBeVisible()
  await page.getByRole('button', { name: /Xem nội dung trao đổi/ }).click()
  await expect(page.getByRole('dialog')).toContainText('Dune')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: /Bạn muốn xem .*ở rạp nào/ })).toBeVisible()
  await page.getByRole('button', { name: 'Nhập yêu cầu', exact: true }).click()
  await page.getByLabel('Nhắn cho MiMi').fill('Đổi suất chiếu')
  await page.getByRole('button', { name: /Quốc Thanh/ }).click()
  await expect(page.locator('[data-surface="cinema.times"]')).toBeVisible()
  await expect(page.getByLabel('Nhắn cho MiMi')).toHaveValue('Đổi suất chiếu')
  await page.getByLabel('Nhắn cho MiMi').focus()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Nhập yêu cầu', exact: true })).toBeFocused()
})

test('dynamic tasks render with scroll access and no document overflow on web and mobile', async ({
  page,
}) => {
  test.setTimeout(90000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  async function capture(name: string, width: number) {
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(() =>
      [...document.images].every((img) => img.complete && img.naturalWidth > 0),
    )
    await captureUi(page, { path: `../artifacts/ui/dynamic-${name}-${width}.png` })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.goto('/#voice')
    await capture('welcome', width!)
    const inputButton = await page
      .getByRole('button', { name: 'Nhập yêu cầu', exact: true })
      .boundingBox()
    const historyButton = await page
      .getByRole('button', { name: /Xem nội dung trao đổi/ })
      .boundingBox()
    expect(inputButton!.x + inputButton!.width).toBeLessThanOrEqual(historyButton!.x)
    await expect(page.getByRole('button', { name: 'Nhập yêu cầu', exact: true })).toBeInViewport({
      ratio: 1,
    })
    await start(page)
    await capture('times', width!)
    await page.getByRole('button', { name: 'Suất nào còn nhiều ghế đẹp?', exact: true }).click()
    await expect(page.getByText('MiMi gợi ý')).toBeVisible()
    await capture('comparison', width!)
    await page.getByRole('button', { name: 'Chọn suất 20:30', exact: true }).click()
    await page.getByRole('button', { name: 'MiMi chọn giúp', exact: true }).click()
    await capture('seats', width!)
    const seatMap = page.getByRole('region', { name: 'Sơ đồ ghế', exact: true })
    await seatMap.evaluate((el) => (el.scrollLeft = el.scrollWidth))
    await page.getByRole('button', { name: 'Ghế F10', exact: true }).scrollIntoViewIfNeeded()
    await expect(page.getByRole('button', { name: 'Ghế F10', exact: true })).toBeInViewport({
      ratio: 1,
    })
    await page.getByRole('button', { name: 'Xem lại lựa chọn', exact: true }).click()
    await page.getByRole('button', { name: 'Tiếp tục với lựa chọn này' }).scrollIntoViewIfNeeded()
    await capture('review', width!)
    await expect(page.getByRole('button', { name: 'Tiếp tục với lựa chọn này' })).toBeInViewport({
      ratio: 1,
    })
    await page.getByRole('button', { name: 'Nhập yêu cầu', exact: true }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('[data-surface="cinema.review"]')).toBeVisible()
    await page.getByLabel('Nhắn cho MiMi').fill('Đổi suất chiếu '.repeat(30))
    await expect(page.getByRole('button', { name: 'Gửi yêu cầu', exact: true })).toBeInViewport({
      ratio: 1,
    })
    await page.getByRole('button', { name: 'Tiếp tục với lựa chọn này' }).scrollIntoViewIfNeeded()
    await expect(page.getByRole('button', { name: 'Tiếp tục với lựa chọn này' })).toBeInViewport({
      ratio: 1,
    })
    await expect(page.getByRole('button', { name: 'Gửi yêu cầu', exact: true })).toBeInViewport({
      ratio: 1,
    })
    await capture('input', width!)
    await page.keyboard.press('Escape')
    await page.reload()
  }
})

test('Enter sends once, Shift+Enter adds a line and IME/blank input never submits', async ({
  page,
}) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/#voice')
    await page.getByRole('button', { name: 'Nhập yêu cầu', exact: true }).click()
    const input = page.getByLabel('Nhắn cho MiMi')
    await input.fill('   ')
    await input.press('Enter')
    await expect(page.getByRole('button', { name: 'Nhập yêu cầu', exact: true })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    await expect(page.getByRole('button', { name: 'Xem nội dung trao đổi (0)' })).toBeVisible()
    await input.fill('Dune')
    await input.press('Shift+Enter')
    await expect(input).toHaveValue('Dune\n')
    await input.pressSequentially('cho 2 người')
    await input.dispatchEvent('keydown', { key: 'Enter', code: 'Enter', isComposing: true })
    await input.dispatchEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 229 })
    await expect(input).toHaveValue('Dune\ncho 2 người')
    await expect(page.getByRole('button', { name: 'Xem nội dung trao đổi (0)' })).toBeVisible()
    await input.press('Enter')
    await expect(page.locator('[data-surface="cinema.theaters"]')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Nhập yêu cầu', exact: true })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    await page.getByRole('button', { name: 'Xem nội dung trao đổi (2)' }).click()
    await expect(
      page.getByRole('dialog').getByText('Dune cho 2 người', { exact: true }),
    ).toHaveCount(1)
    await page.keyboard.press('Escape')
    await page.reload()
  }
})

test('cinema choices fit desktop and seat guidance tracks actual overflow on resize', async ({
  page,
}) => {
  test.setTimeout(90000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  async function ready() {
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(() =>
      [...document.images].every((img) => img.complete && img.naturalWidth > 0),
    )
  }
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [1280, 720],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.goto('/#voice')
    await page.reload()
    await page.getByRole('button', { name: /Đặt vé xem phim/ }).click()
    await page.getByRole('button', { name: /Sinh Viên/ }).click()
    await page
      .getByRole('button', { name: 'Chọn phim Những mảnh ghép cảm xúc 2', exact: true })
      .click()
    await page.getByRole('button', { name: 'Chọn suất 20:30', exact: true }).click()
    await page
      .getByRole('button', { name: 'Đổi phim: Những mảnh ghép cảm xúc 2', exact: true })
      .click()
    await ready()
    for (const choice of await page.locator('[data-surface="cinema.movies"] button').all())
      await expect(choice).toBeInViewport({ ratio: 1 })
    await captureUi(page, { path: `../artifacts/ui/dynamic-fit-movies-${width}.png` })
    await page
      .getByRole('button', { name: 'Chọn phim Những mảnh ghép cảm xúc 2', exact: true })
      .click()
    await page.getByRole('button', { name: 'Chọn suất 20:30', exact: true }).click()
    await page.getByRole('button', { name: 'Đổi suất: 20:30', exact: true }).click()
    await expect(
      page.getByRole('button', { name: 'Suất nào còn nhiều ghế đẹp?', exact: true }),
    ).toBeInViewport({ ratio: 1 })
    await captureUi(page, { path: `../artifacts/ui/dynamic-fit-times-${width}.png` })
    await page.getByRole('button', { name: 'Chọn suất 20:30', exact: true }).click()
    await page.getByRole('button', { name: 'MiMi chọn giúp', exact: true }).click()
    await expect(
      page.getByRole('button', { name: 'Xem lại lựa chọn', exact: true }),
    ).toBeInViewport({ ratio: 1 })
    const map = page.getByRole('region', { name: 'Sơ đồ ghế', exact: true })
    const overflow = await map.evaluate((el) => el.scrollWidth > el.clientWidth + 1)
    await expect(page.getByText('Cuộn ngang để xem đủ ghế.', { exact: true })).toHaveCount(
      overflow ? 1 : 0,
    )
    const reservedColor = await page
      .getByRole('button', { name: 'Ghế B4, đã đặt', exact: true })
      .evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(
      await page
        .getByText('Đã đặt', { exact: true })
        .locator('i')
        .evaluate((el) => getComputedStyle(el).backgroundColor),
    ).toBe(reservedColor)
    if (!overflow) {
      const hint = await page
        .locator('[id="' + (await map.getAttribute('aria-describedby')) + '"]')
        .boundingBox()
      const bounds = await map.boundingBox()
      expect(Math.abs(hint!.x + hint!.width / 2 - bounds!.x - bounds!.width / 2)).toBeLessThan(2)
      if (width! >= 1101) {
        await expect(page.getByRole('button', { name: 'Ghế F10', exact: true })).toBeInViewport({
          ratio: 1,
        })
        await expect(page.getByText('Chạm để chọn hoặc đổi ghế.', { exact: true })).toBeInViewport({
          ratio: 1,
        })
      }
    }
    await captureUi(page, { path: `../artifacts/ui/dynamic-fit-seats-${width}.png` })
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.getByText('Cuộn ngang để xem đủ ghế.', { exact: true })).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(page.getByText('Cuộn ngang để xem đủ ghế.', { exact: true })).toHaveCount(0)
})
