import { test, expect } from '@playwright/test'

test('booking requires demo login, preserves choices, and produces a clearly marked demo ticket', async ({
  page,
}) => {
  await page.goto('/#cinema')
  await page.getByRole('button', { name: '21:15', exact: true }).click()
  await page.getByRole('button', { name: 'Chọn ghế · Dune: Phần Hai' }).click()
  await expect(page.getByRole('heading', { name: 'Chào bạn đến với MiMi' })).toBeVisible()
  await page.getByRole('button', { name: 'Tiếp tục bằng tài khoản demo' }).click()
  await page.getByLabel('Tên MiMi gọi bạn').fill('An')
  await page.getByLabel('Email nhận vé').fill('an@example.com')
  await page.getByLabel('Số điện thoại').fill('0901234567')
  await page.getByRole('button', { name: 'Bắt đầu cùng MiMi' }).click()
  await expect(page.getByRole('heading', { name: 'Chọn chỗ ngồi của bạn' })).toBeVisible()
  await expect(page.getByText('Hôm nay, 21:15 · Phòng 02 · 2D')).toBeVisible()
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Tăng số người' }).click()
  await page.getByRole('button', { name: 'MiMi chọn giúp' }).click()
  await expect(page.getByRole('button', { name: 'Ghế D4', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByRole('button', { name: 'Ghế B4, đã đặt', exact: true })).toBeDisabled()
  await page.screenshot({ path: '../artifacts/ui/seats-desktop.png', fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Tiếp tục thanh toán' }).scrollIntoViewIfNeeded()
  await expect(page.getByRole('button', { name: 'Tiếp tục thanh toán' })).toBeInViewport({
    ratio: 1,
  })
  await page.screenshot({ path: '../artifacts/ui/seats-mobile.png', fullPage: true })
  await page.getByRole('button', { name: 'Tiếp tục thanh toán' }).click()
  await page.getByRole('button', { name: 'Xem bước thanh toán demo' }).scrollIntoViewIfNeeded()
  await expect(page.getByRole('button', { name: 'Xem bước thanh toán demo' })).toBeInViewport({
    ratio: 1,
  })
  await page.getByLabel('Email nhận vé').fill('don@example.com')
  await page.getByRole('button', { name: 'Xem bước thanh toán demo' }).click()
  await expect(page.getByRole('heading', { name: 'Chờ bạn xác nhận' })).toBeVisible()
  await page.getByRole('button', { name: 'Hết hạn', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Phiên trải nghiệm đã hết hạn' })).toBeVisible()
  await page.getByRole('button', { name: 'Kiểm tra lại đơn' }).click()
  await page.getByRole('button', { name: 'Xem bước thanh toán demo' }).click()
  await page.getByRole('button', { name: 'Mô phỏng thành công' }).click()
  await page.getByRole('button', { name: 'Xem vé trải nghiệm' }).click()
  await expect(page.getByText('Vé demo, không có giá trị vào rạp.')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Vé demo, không có giá trị vào rạp.')).toBeVisible()
  await page.goto('/#profile')
  await expect(page.getByLabel('Email nhận vé')).toHaveValue('an@example.com')
})

test('demo conversation returns usable movie choices and food cart computes quantities', async ({
  page,
}) => {
  await page.goto('/#voice')
  await page.getByRole('button', { name: 'Một buổi hẹn cho cả nhóm' }).click()
  await expect(page.getByRole('heading', { name: 'Một bộ phim hợp với bạn' })).toBeVisible()
  await page.screenshot({ path: '../artifacts/ui/voice-desktop.png' })
  await page.getByRole('button', { name: 'Tự đặt vé' }).click()
  await expect(page.getByRole('heading', { name: 'Một chiếc hẹn với điện ảnh' })).toBeVisible()
  await page.goto('/#food')
  await expect(page.getByRole('heading', { name: 'Highlands Coffee', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Burger bò phô mai' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Thêm Phin sữa đá', exact: true }).click()
  await page.getByRole('button', { name: 'Thêm Phin sữa đá', exact: true }).click()
  await expect(page.getByText('2 × Phin sữa đá')).toBeVisible()
  await expect(page.getByText('78.000 ₫').first()).toBeVisible()
  await page.getByRole('button', { name: 'Lưu đơn trải nghiệm' }).click()
  await page.getByRole('button', { name: 'Tiếp tục bằng tài khoản demo' }).click()
  await page.getByLabel('Tên MiMi gọi bạn').fill('An')
  await page.getByRole('button', { name: 'Bắt đầu cùng MiMi' }).click()
  await expect(page.getByText('2 × Phin sữa đá')).toBeVisible()
  await page.getByRole('button', { name: 'Lưu đơn trải nghiệm' }).click()
  await expect(page.getByText('Chưa gửi đơn tới cửa hàng.')).toBeVisible()
})

test('mobile and desktop routes fit without horizontal document overflow', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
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
      await page.locator('h1, h2').first().waitFor()
      if (width === 390 && route === 'home')
        await page.screenshot({ path: '../artifacts/ui/home-mobile-viewport.png' })
      if (width === 1440 && route === 'home')
        await page.screenshot({ path: '../artifacts/ui/home-desktop-viewport.png' })
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        `${route} at ${width}px`,
      ).toBe(true)
    }
  }
})

test('local assets load and the keyboard reaches the skip link', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`)
  })
  await page.goto('/#home')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Đến nội dung chính' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main-content')).toBeFocused()
  await expect(page).not.toHaveURL(/#main-content$/)
  await page.locator('.movie-card img').last().scrollIntoViewIfNeeded()
  await page.waitForFunction(() =>
    [...document.images]
      .filter((image) => image.getBoundingClientRect().width > 0)
      .every((image) => image.complete && image.naturalWidth > 0),
  )
  expect(errors).toEqual([])
})
