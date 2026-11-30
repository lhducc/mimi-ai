import { captureUi } from './helpers/captureUi'
import { test, expect } from '@playwright/test'
import { register, registerAndOnboard } from './helpers/account'

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
})

test('login and registration use inline errors, focus the field and never trigger native validation', async ({
  page,
}) => {
  await page.goto('/#login')
  await page.evaluate(() => {
    document.body.dataset.nativeInvalid = '0'
    document.addEventListener(
      'invalid',
      () => {
        document.body.dataset.nativeInvalid = String(
          Number(document.body.dataset.nativeInvalid) + 1,
        )
      },
      true,
    )
  })
  const phone = page.getByLabel('Số điện thoại', { exact: true })
  await phone.press('Enter')
  await expect(phone).toBeFocused()
  await expect(phone).toHaveAttribute('aria-invalid', 'true')
  await expect(phone).toHaveAccessibleDescription('Bạn nhập số điện thoại nhé.')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('mimi123')
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((image) => image.decode()))
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
  await captureUi(page, { path: '../artifacts/ui/feedback-login-desktop.png' })
  await phone.fill('0901234567')
  await expect(phone).toHaveAccessibleDescription(
    'Chưa có tài khoản với số này. Bạn chọn Đăng ký nhé.',
  )
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click()
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click()
  const password = page.getByLabel('Mật khẩu', { exact: true })
  await expect(password).toBeFocused()
  await expect(password).toHaveAccessibleDescription('Bạn nhập mật khẩu nhé.')
  await password.fill('mimi123')
  const confirmation = page.getByLabel('Xác nhận mật khẩu', { exact: true })
  await confirmation.fill('different')
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click()
  await expect(confirmation).toBeFocused()
  await expect(confirmation).toHaveAccessibleDescription(
    'Mật khẩu xác nhận chưa khớp. Bạn nhập lại nhé.',
  )
  await password.fill('different')
  await expect(confirmation).not.toHaveAttribute('aria-invalid')
  await expect(page.locator('body')).toHaveAttribute('data-native-invalid', '0')
})

test('onboarding, consent and address editor retain validation with MiMi feedback', async ({
  page,
}) => {
  await page.goto('/#login')
  await register(page)
  await page.getByLabel('Tên MiMi gọi bạn', { exact: true }).fill('   ')
  await page.getByLabel('Email', { exact: true }).fill('sai-email')
  await page.getByRole('button', { name: 'Tiếp tục đến địa chỉ' }).click()
  await expect(page.getByRole('alert')).toHaveCount(2)
  await expect(page.getByLabel('Tên MiMi gọi bạn', { exact: true })).toBeFocused()
  await page.getByLabel('Tên MiMi gọi bạn', { exact: true }).fill('An')
  await page.getByLabel('Email', { exact: true }).fill('an@example.com')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.getByRole('button', { name: 'Tiếp tục đến địa chỉ' }).click()
  await page.setViewportSize({ width: 320, height: 640 })
  await page.getByRole('button', { name: 'Bắt đầu cùng MiMi' }).click()
  await expect(page.getByRole('alert')).toHaveCount(3)
  await expect(page.getByLabel('Địa chỉ chi tiết', { exact: true })).toBeFocused()
  await page.getByLabel('Địa chỉ chi tiết', { exact: true }).fill('Đường thử nghiệm')
  await page.getByLabel('Phường / xã, tỉnh / thành phố', { exact: true }).fill('TP. Hồ Chí Minh')
  await expect(page.getByRole('alert')).toHaveText(
    'Bạn cần đồng ý chính sách dữ liệu để bắt đầu cùng MiMi.',
  )
  await page.getByRole('button', { name: 'Bắt đầu cùng MiMi' }).scrollIntoViewIfNeeded()
  await expect(page.getByRole('button', { name: 'Bắt đầu cùng MiMi' })).toBeInViewport({ ratio: 1 })
  await captureUi(page, { path: '../artifacts/ui/feedback-consent-320.png' })
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Bắt đầu cùng MiMi' }).click()
  await page.goto('/#profile')
  await page.getByRole('button', { name: 'Thêm địa chỉ', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Tên địa chỉ', { exact: true }).fill('')
  await dialog.getByRole('button', { name: 'Lưu địa chỉ' }).click()
  await expect(dialog.getByRole('alert')).toHaveCount(3)
  await expect(dialog.getByLabel('Tên địa chỉ', { exact: true })).toBeFocused()
  await dialog.getByRole('button', { name: 'Đóng', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('checkout blocks invalid contact fields and proceeds after errors are corrected', async ({
  page,
}) => {
  await page.goto('/#login')
  await registerAndOnboard(page)
  await page.goto('/#seats')
  await page.getByRole('button', { name: 'MiMi chọn giúp', exact: true }).click()
  await page.getByRole('button', { name: 'Tiếp tục thanh toán' }).click()
  await page.getByLabel('Họ tên', { exact: true }).fill('')
  await page.getByLabel('Email nhận vé', { exact: true }).fill('sai')
  await page.getByLabel('Số điện thoại', { exact: true }).fill('123')
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveCount(3)
  await expect(page.getByLabel('Họ tên', { exact: true })).toBeFocused()
  await expect(page.getByRole('heading', { name: 'Chờ bạn xác nhận' })).toHaveCount(0)
  await page.getByLabel('Họ tên', { exact: true }).fill('An')
  await page.getByLabel('Email nhận vé', { exact: true }).fill('an@example.com')
  await page.getByLabel('Số điện thoại', { exact: true }).fill('0901234567')
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Chờ bạn xác nhận' })).toBeVisible()
})
