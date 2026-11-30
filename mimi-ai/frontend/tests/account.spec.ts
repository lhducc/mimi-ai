import { captureUi } from './helpers/captureUi'
import { test, expect } from '@playwright/test'
import { register, registerAndOnboard, finishOnboarding } from './helpers/account'

test('login opens data policy without leaving the form and returns focus on close', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#login')
  await page.getByLabel('Số điện thoại', { exact: true }).fill('0901234567')
  const policy = page.getByRole('button', { name: 'Chính sách dữ liệu', exact: true })
  await policy.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByRole('dialog')).toContainText('trình duyệt trên thiết bị này')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(policy).toBeFocused()
  await expect(page.getByLabel('Số điện thoại', { exact: true })).toHaveValue('0901234567')
})

test('registration reuses the phone and cannot bypass onboarding or consent', async ({ page }) => {
  await page.goto('/#login')
  await register(page, '+84 901 234 567')
  await expect(page.getByLabel('Tên MiMi gọi bạn')).toHaveValue('An')
  await expect(page.getByLabel('Email')).toHaveValue('an@example.com')
  await expect(page.getByLabel('Số điện thoại')).toHaveValue('0901234567')
  await expect(page.getByLabel('Email', { exact: true })).toHaveAttribute('required', '')
  await page.getByLabel('Email', { exact: true }).fill('')
  await page.getByRole('button', { name: 'Tiếp tục đến địa chỉ' }).click()
  await expect(page.getByRole('heading', { name: 'Thông tin của bạn', exact: true })).toBeVisible()
  await page.getByLabel('Email', { exact: true }).fill('an@example.com')
  await page.goto('/#home')
  await expect(page.getByRole('heading', { name: 'Thông tin của bạn', exact: true })).toBeVisible()
  await expect(page.getByRole('navigation')).toHaveCount(0)
  await page.getByRole('button', { name: 'Tiếp tục đến địa chỉ' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Thông tin của bạn', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Tiếp tục đến địa chỉ' }).click()
  await page.getByLabel('Địa chỉ chi tiết').fill('Đường thử nghiệm')
  await page.getByLabel('Phường / xã, tỉnh / thành phố').fill('TP. Hồ Chí Minh')
  await expect(page.getByRole('checkbox')).not.toBeChecked()
  await page.getByRole('button', { name: 'Đọc chính sách dữ liệu' }).click()
  await expect(page.getByRole('dialog')).toContainText('Không theo dõi nền')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('checkbox')).not.toBeChecked()
  await expect(page.getByRole('button', { name: 'Đọc chính sách dữ liệu' })).toBeFocused()
  await page.getByRole('button', { name: 'Bắt đầu cùng MiMi' }).click()
  await expect(page.getByRole('heading', { name: 'Địa chỉ đầu tiên' })).toBeVisible()
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Bắt đầu cùng MiMi' }).click()
  await expect(page.getByRole('navigation', { name: 'Điều hướng chính' })).toBeVisible()
  const profile = await page.evaluate(() => JSON.parse(localStorage.getItem('mimi.demo.profile')!))
  expect(profile.consent.version).toBe('2026-11-23')
  expect(profile.addresses).toHaveLength(1)
  await page.goto('/#profile')
  await expect(page.getByText('Sở thích của bạn')).toHaveCount(0)
  await page.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click()
  await page.getByLabel('Tên MiMi gọi bạn').fill('An mới')
  await page.getByRole('button', { name: 'Hủy chỉnh sửa' }).click()
  await expect(page.getByRole('heading', { name: 'An', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Chỉnh sửa', exact: true }).click()
  await page.getByLabel('Tên MiMi gọi bạn').fill('An đã sửa')
  await expect(page.getByLabel('Số điện thoại')).toHaveAttribute('readonly', '')
  await page.getByRole('button', { name: 'Lưu thông tin' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'An đã sửa', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Xóa địa chỉ Nhà' }).click()
  await expect(page.getByRole('heading', { name: 'Nhà', exact: true })).toBeVisible()
})

test('addresses and account data survive logout and remain isolated across accounts', async ({
  page,
}) => {
  await page.goto('/#login')
  await registerAndOnboard(page)
  await page.goto('/#profile')
  await page.getByRole('button', { name: 'Thêm địa chỉ', exact: true }).click()
  await page.getByLabel('Tên địa chỉ', { exact: true }).fill('Trường học')
  await page.getByLabel('Địa chỉ chi tiết').fill('Khu học tập demo')
  await page.getByLabel('Phường / xã, tỉnh / thành phố').fill('Hà Nội')
  await page.getByRole('button', { name: 'Lưu địa chỉ' }).click()
  await page.getByRole('button', { name: 'Đặt mặc định' }).click()
  await expect(page.locator('.desktop-location')).toContainText('Hà Nội')
  await page.getByRole('button', { name: 'Sửa địa chỉ Trường học' }).click()
  await page.getByLabel('Địa chỉ chi tiết').fill('Địa chỉ đã sửa')
  await page.getByRole('button', { name: 'Lưu địa chỉ' }).click()
  await page.getByRole('button', { name: 'Xóa địa chỉ Nhà' }).click()
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click()
  await page.getByRole('button', { name: 'Ở lại' }).click()
  await expect(page).toHaveURL(/#profile$/)
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click()
  await page.getByRole('button', { name: 'Xác nhận đăng xuất' }).click()
  await expect(page).toHaveURL(/#landing$/)
  await expect(page.locator('main')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Đăng nhập', exact: true })).toBeVisible()
  await page.reload()
  await expect(page).toHaveURL(/#landing$/)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mimi.demo.signedIn')!))).toBe(
    false,
  )
  await page.goto('/#login')
  await registerAndOnboard(page, '0912345678', 'Bình')
  await page.goto('/#profile')
  await expect(page.getByText('Trường học', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Xóa tài khoản / rút đồng ý' }).click()
  await page.getByRole('button', { name: 'Xóa & rút đồng ý' }).click()
  await page.goto('/#login')
  await page.getByLabel('Số điện thoại', { exact: true }).fill('0901234567')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('wrong-password')
  await page.locator('form').getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Mật khẩu chưa đúng')
  await expect(page.getByLabel('Mật khẩu', { exact: true })).toBeFocused()
  await page.getByLabel('Mật khẩu', { exact: true }).fill('mimi123')
  await page.locator('form').getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await page.goto('/#profile')
  await expect(page.getByText('Địa chỉ đã sửa')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Địa chỉ đã sửa')).toBeVisible()
  expect(
    await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('mimi.demo.accounts')!))),
  ).toEqual(['0901234567'])
})

test('GPS requires opt-in and denied permission still allows a manual address', async ({
  page,
  context,
}) => {
  await page.route('https://photon.komoot.io/reverse?**', (route) =>
    route.fulfill({
      json: {
        features: [
          {
            geometry: { type: 'Point', coordinates: [106.69, 10.77] },
            properties: {
              housenumber: '12',
              street: 'Đường mẫu',
              district: 'Phường mẫu',
              city: 'TP. Hồ Chí Minh',
              country: 'Việt Nam',
            },
          },
        ],
      },
    }),
  )
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ latitude: 10.77, longitude: 106.69, accuracy: 15 })
  await page.goto('/#login')
  await register(page)
  await page.getByRole('button', { name: 'Tiếp tục đến địa chỉ' }).click()
  await page.getByRole('button', { name: 'Lấy vị trí hiện tại' }).click()
  await expect(page.getByText('Đã ghim vị trí · sai số khoảng 15 m')).toBeVisible()
  await expect(page.getByLabel('Địa chỉ chi tiết')).toHaveValue('12 Đường mẫu')
  await expect(page.getByLabel('Phường / xã, tỉnh / thành phố')).toHaveValue(
    'Phường mẫu, TP. Hồ Chí Minh, Việt Nam',
  )
  await page.getByLabel('Địa chỉ chi tiết').fill('Nhà demo')
  await page.getByLabel('Phường / xã, tỉnh / thành phố').fill('TP. Hồ Chí Minh')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Bắt đầu cùng MiMi' }).click()
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem('mimi.demo.profile')!).addresses[0].location.latitude,
    ),
  ).toBe(10.77)
  await page.goto('/#profile')
  await page.getByRole('button', { name: 'Thêm địa chỉ', exact: true }).click()
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (_ok: unknown, fail: (e: { code: number }) => void) =>
          fail({ code: 1 }),
      },
    }),
  )
  await page.getByRole('button', { name: 'Lấy vị trí hiện tại' }).click()
  await expect(
    page.getByRole('status').filter({ hasText: 'Bạn chưa cho phép vị trí' }),
  ).toBeVisible()
  await page.getByLabel('Tên địa chỉ').fill('Trọ')
  await page.getByLabel('Địa chỉ chi tiết').fill('Nhập bằng tay')
  await page.getByLabel('Phường / xã, tỉnh / thành phố').fill('Đà Nẵng')
  await page.getByRole('button', { name: 'Lưu địa chỉ' }).click()
  const addresses = await page.evaluate(
    () => JSON.parse(localStorage.getItem('mimi.demo.profile')!).addresses,
  )
  expect(addresses[1].location).toBeUndefined()
})

test('account forms and dialogs remain scrollable at desktop and small mobile sizes', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#login')
  await register(page)
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(
        [...document.images]
          .filter((i) => {
            const r = i.getBoundingClientRect()
            return r.width > 0 && r.top < innerHeight && r.bottom > 0
          })
          .map((i) => i.decode()),
      )
    })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    const phone = await page.getByLabel('Số điện thoại', { exact: true }).boundingBox()
    const email = await page.getByLabel('Email', { exact: true }).boundingBox()
    expect(email!.y).toBeGreaterThanOrEqual(phone!.y + phone!.height)
    const next = await page.getByRole('button', { name: 'Tiếp tục đến địa chỉ' }).boundingBox()
    expect(next!.width).toBeLessThan(email!.width)
    expect(next!.x + next!.width).toBeCloseTo(email!.x + email!.width, 0)
    await captureUi(page, {
      path: `../artifacts/ui/account-onboarding-basic-${width}.png`,
      fullPage: true,
    })
  }
  await page.getByRole('button', { name: 'Tiếp tục đến địa chỉ' }).click()
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.evaluate(() => document.fonts.ready)
    await page.getByRole('main').evaluate((el) => el.scrollTo(0, 0))
    const forward = await page.getByRole('button', { name: 'Bắt đầu cùng MiMi' }).boundingBox()
    const back = await page.getByRole('button', { name: 'Quay lại thông tin' }).boundingBox()
    expect(back!.height).toBeGreaterThanOrEqual(44)
    if (width! > 800) {
      expect(back!.x + back!.width).toBeLessThanOrEqual(forward!.x)
      expect(Math.abs(back!.y - forward!.y)).toBeLessThanOrEqual(1)
      const panel = await page.getByRole('region', { name: 'Thiết lập tài khoản' }).boundingBox()
      const companion = await page.locator('aside').boundingBox()
      expect(Math.abs(panel!.y - companion!.y)).toBeLessThanOrEqual(1)
      expect(Math.abs(panel!.height - companion!.height)).toBeLessThanOrEqual(1)
      expect(companion!.height).toBeGreaterThanOrEqual(600)
    } else {
      expect(back!.x + back!.width).toBeLessThanOrEqual(forward!.x)
      expect(Math.abs(back!.y - forward!.y)).toBeLessThanOrEqual(1)
    }
    await captureUi(page, {
      path: `../artifacts/ui/account-onboarding-address-${width}.png`,
      fullPage: true,
    })
    await page.getByRole('button', { name: 'Bắt đầu cùng MiMi' }).scrollIntoViewIfNeeded()
    await expect(page.getByRole('button', { name: 'Bắt đầu cùng MiMi' })).toBeInViewport({
      ratio: 1,
    })
    await expect(page.getByRole('button', { name: 'Quay lại thông tin' })).toBeInViewport({
      ratio: 1,
    })
    await captureUi(page, { path: `../artifacts/ui/account-onboarding-actions-${width}.png` })
  }
  await page.getByRole('main').evaluate((el) => el.scrollTo(0, 0))
  await page.mouse.move(160, 400)
  await page.mouse.wheel(0, 650)
  await expect.poll(() => page.getByRole('main').evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Bắt đầu cùng MiMi' }).scrollIntoViewIfNeeded()
  await expect(page.getByRole('button', { name: 'Bắt đầu cùng MiMi' })).toBeInViewport({ ratio: 1 })
  await page.getByRole('button', { name: 'Đọc chính sách dữ liệu' }).click()
  await page.getByRole('button', { name: 'Đã đọc chính sách' }).scrollIntoViewIfNeeded()
  await expect(page.getByRole('button', { name: 'Đã đọc chính sách' })).toBeInViewport({ ratio: 1 })
  await captureUi(page, { path: '../artifacts/ui/account-policy-320.png' })
  await page.getByRole('button', { name: 'Đã đọc chính sách' }).click()
  await page.getByRole('button', { name: 'Quay lại thông tin' }).click()
  await finishOnboarding(page)
  await page.goto('/#profile')
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(
        [...document.images]
          .filter((i) => {
            const r = i.getBoundingClientRect()
            return r.width > 0 && r.top < innerHeight && r.bottom > 0
          })
          .map((i) => i.decode()),
      )
    })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.getByRole('button', { name: 'Đăng xuất', exact: true }).scrollIntoViewIfNeeded()
    await expect(page.getByRole('button', { name: 'Đăng xuất', exact: true })).toBeInViewport({
      ratio: 1,
    })
    await captureUi(page, { path: `../artifacts/ui/account-profile-${width}.png` })
    await page.locator('.main-content').evaluate((el) => el.scrollTo(0, 0))
    await captureUi(page, { path: `../artifacts/ui/account-profile-top-${width}.png` })
  }
})

test('unknown/duplicate accounts and unavailable GPS show recoverable errors', async ({ page }) => {
  await page.goto('/#login')
  await page.getByLabel('Số điện thoại', { exact: true }).fill('0901234567')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('mimi123')
  await page.locator('form').getByRole('button', { name: 'Đăng nhập', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('Chưa có tài khoản')
  await register(page)
  await page.getByRole('button', { name: 'Tiếp tục đến địa chỉ' }).click()
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined }),
  )
  await page.getByRole('button', { name: 'Lấy vị trí hiện tại' }).click()
  await expect(page.getByRole('status')).toContainText('chưa hỗ trợ vị trí')
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (_ok: unknown, fail: (e: { code: number }) => void) =>
          fail({ code: 3 }),
      },
    }),
  )
  await page.getByRole('button', { name: 'Lấy vị trí hiện tại' }).click()
  await expect(page.getByRole('status')).toContainText('Lấy vị trí quá lâu')
  await page.getByRole('button', { name: 'Về trang giới thiệu' }).click()
  await page.goto('/#login')
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click()
  await page.getByLabel('Số điện thoại', { exact: true }).fill('0901234567')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('mimi123')
  await page.getByLabel('Xác nhận mật khẩu', { exact: true }).fill('mimi123')
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click()
  await expect(page.getByRole('alert')).toContainText('đã có tài khoản')
})

test('landing sign-in and incomplete onboarding can return to public landing', async ({ page }) => {
  await page.goto('/#landing')
  await page.getByRole('link', { name: 'Đăng nhập', exact: true }).click()
  await expect(page).toHaveURL(/#login$/)
  await page.getByRole('button', { name: 'Về trang giới thiệu' }).click()
  await expect(page.getByRole('link', { name: 'Đăng nhập', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Đăng nhập', exact: true }).click()
  await register(page)
  await page.getByRole('button', { name: 'Về trang giới thiệu' }).click()
  await expect(page).toHaveURL(/#landing$/)
  await page.reload()
  await expect(page.getByRole('link', { name: 'Thiết lập' })).toBeVisible()
  await page.setViewportSize({ width: 320, height: 640 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('link', { name: 'Thiết lập' }).click()
  await expect(page.getByRole('heading', { name: 'Thông tin của bạn', exact: true })).toBeVisible()
})

test('sign-in and sign-up keep card alignment and all fields accessible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#login')
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).first().click()
    await page.getByRole('main').evaluate((el) => el.scrollTo(0, 0))
    const card = page.locator('section').first()
    const before = await card.boundingBox()
    await page.getByRole('button', { name: 'Đăng ký', exact: true }).click()
    const after = await card.boundingBox()
    const registerAction = page.getByRole('button', { name: 'Tạo tài khoản' })
    expect(Math.abs(before!.x - after!.x)).toBeLessThanOrEqual(2)
    expect(Math.abs(before!.width - after!.width)).toBeLessThanOrEqual(2)
    await registerAction.scrollIntoViewIfNeeded()
    await expect(registerAction).toBeInViewport({ ratio: 1 })
    if (width! >= 1366)
      expect(
        await page.getByRole('main').evaluate((el) => el.scrollHeight <= el.clientHeight + 1),
      ).toBe(true)
    await captureUi(page, { path: `../artifacts/ui/account-refined-register-${width}.png` })
  }
})

test('reverse geocoding failure keeps manual address and pending lookup cannot overwrite typing', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ latitude: 10.77, longitude: 106.69, accuracy: 15 })
  await page.goto('/#login')
  await register(page)
  await page.getByRole('button', { name: 'Tiếp tục đến địa chỉ' }).click()
  await page.route('https://photon.komoot.io/reverse?**', (route) => route.abort())
  await page.getByRole('button', { name: 'Lấy vị trí hiện tại' }).click()
  await expect(page.getByRole('status')).toContainText('chưa tìm được địa chỉ')
  await page.getByLabel('Địa chỉ chi tiết').fill('Địa chỉ nhập tay')
  await page.getByLabel('Phường / xã, tỉnh / thành phố').fill('Khu vực nhập tay')
  await page.unroute('https://photon.komoot.io/reverse?**')
  let release!: () => void
  const wait = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('https://photon.komoot.io/reverse?**', async (route) => {
    await wait
    await route.fulfill({
      json: {
        features: [
          {
            geometry: { type: 'Point', coordinates: [106.69, 10.77] },
            properties: { street: 'Đường tra cứu', city: 'Thành phố tra cứu' },
          },
        ],
      },
    })
  })
  await page.getByRole('button', { name: 'Lấy vị trí hiện tại' }).click()
  await expect(page.getByRole('status')).toContainText('Đang tìm địa chỉ')
  await page.getByLabel('Địa chỉ chi tiết').fill('Đang sửa tay')
  release()
  await expect(page.getByRole('status')).toContainText('Đã tìm thấy')
  await expect(page.getByLabel('Địa chỉ chi tiết')).toHaveValue('Đang sửa tay')
  await expect(page.getByLabel('Phường / xã, tỉnh / thành phố')).toHaveValue('Thành phố tra cứu')
})

test('onboarding fits desktop with GPS feedback and all basic fields require values', async ({
  page,
  context,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ latitude: 10.77, longitude: 106.69, accuracy: 58 })
  await page.route('https://photon.komoot.io/reverse?**', (route) =>
    route.fulfill({
      json: {
        features: [
          {
            geometry: { type: 'Point', coordinates: [106.69, 10.77] },
            properties: { street: 'Đường mẫu', city: 'TP. Hồ Chí Minh' },
          },
        ],
      },
    }),
  )
  await page.goto('/#login')
  await register(page)
  await expect(
    page.getByRole('button', { name: 'Để sau, tiếp tục với tư cách khách' }),
  ).toHaveCount(0)
  for (const label of ['Tên MiMi gọi bạn', 'Số điện thoại', 'Email'])
    await expect(page.getByLabel(label, { exact: true })).toHaveAttribute('required', '')
  await page.getByRole('button', { name: 'Tiếp tục đến địa chỉ' }).click()
  await page.getByRole('button', { name: 'Lấy vị trí hiện tại' }).click()
  await expect(page.getByRole('status')).toContainText('Đã tìm thấy địa chỉ')
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.evaluate(() => document.fonts.ready)
    await page.getByRole('main').evaluate((el) => el.scrollTo(0, 0))
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    if (width! > 1000) {
      await expect(page.getByRole('button', { name: 'Bắt đầu cùng MiMi' })).toBeInViewport({
        ratio: 1,
      })
      const panel = page.getByRole('region', { name: 'Thiết lập tài khoản' })
      expect(await panel.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true)
    } else {
      await page.getByRole('button', { name: 'Bắt đầu cùng MiMi' }).scrollIntoViewIfNeeded()
      await expect(page.getByRole('button', { name: 'Bắt đầu cùng MiMi' })).toBeInViewport({
        ratio: 1,
      })
    }
    await captureUi(page, { path: `../artifacts/ui/account-fit-gps-${width}.png` })
  }
})

test('onboarding shares step anchors and centers actions beside the identity card', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#login')
  await register(page, '0901234567', 'Lê Hồng Đức')
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.mouse.move(0, 0)
    await page.evaluate(() => document.fonts.ready)
    const panel = page.getByRole('region', { name: 'Thiết lập tài khoản' })
    const title = await panel.getByRole('heading', { level: 1 }).boundingBox()
    const firstInput = await page.getByLabel('Tên MiMi gọi bạn', { exact: true }).boundingBox()
    const next = await page.getByRole('button', { name: 'Tiếp tục đến địa chỉ' }).boundingBox()
    const identity = await page.locator('aside > div:last-child').boundingBox()
    expect(
      Math.abs(next!.y + next!.height / 2 - identity!.y - identity!.height / 2),
    ).toBeLessThanOrEqual(1)
    await page.getByRole('button', { name: 'Tiếp tục đến địa chỉ' }).click()
    await page.mouse.move(0, 0)
    const addressTitle = await panel.getByRole('heading', { level: 1 }).boundingBox()
    const addressInput = await page.getByLabel('Tên địa chỉ', { exact: true }).boundingBox()
    expect(addressTitle!.y).toBeCloseTo(title!.y, 0)
    expect(addressInput!.y).toBeCloseTo(firstInput!.y, 0)
    const start = await page.getByRole('button', { name: 'Bắt đầu cùng MiMi' }).boundingBox()
    const addressIdentity = await page.locator('aside > div:last-child').boundingBox()
    expect(
      Math.abs(start!.y + start!.height / 2 - addressIdentity!.y - addressIdentity!.height / 2),
    ).toBeLessThanOrEqual(1)
    await page.getByRole('button', { name: 'Quay lại thông tin' }).click()
    await expect(page.getByLabel('Tên MiMi gọi bạn', { exact: true })).toHaveValue('Lê Hồng Đức')
  }
})
