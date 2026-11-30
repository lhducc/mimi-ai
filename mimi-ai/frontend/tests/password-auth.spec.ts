import { test, expect } from '@playwright/test'
import { login, registerAndOnboard } from './helpers/account'
import { captureUi } from './helpers/captureUi'

test('password registration validates input and reports duplicate or unknown phones inline', async ({
  page,
}) => {
  await page.goto('/#login')
  await login(page)
  await expect(page.getByLabel('Số điện thoại', { exact: true })).toBeFocused()
  await expect(page.getByRole('alert')).toContainText('Chưa có tài khoản')
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click()
  await page.getByLabel('Mật khẩu', { exact: true }).fill('short')
  await page.getByLabel('Xác nhận mật khẩu', { exact: true }).fill('short')
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click()
  await expect(page.getByLabel('Mật khẩu', { exact: true })).toBeFocused()
  await expect(page.getByRole('alert')).toContainText('ít nhất 6 ký tự')
  await registerAndOnboard(page)
  await page.goto('/#login')
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click()
  await page.getByLabel('Số điện thoại', { exact: true }).fill('+84 901 234 567')
  await page.getByLabel('Mật khẩu', { exact: true }).fill('mimi123')
  await page.getByLabel('Xác nhận mật khẩu', { exact: true }).fill('mimi123')
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click()
  await expect(page.getByLabel('Số điện thoại', { exact: true })).toBeFocused()
  await expect(page.getByRole('alert')).toContainText('Số này đã có tài khoản')
})

test('legacy demo accounts retain their profile and acquire a password digest on login', async ({
  page,
}) => {
  await page.goto('/#login')
  await registerAndOnboard(page)
  await page.evaluate(() => {
    const accounts = JSON.parse(localStorage.getItem('mimi.demo.accounts')!)
    delete accounts['0901234567'].passwordHash
    localStorage.setItem('mimi.demo.accounts', JSON.stringify(accounts))
    localStorage.setItem('mimi.demo.signedIn', 'false')
  })
  await page.goto('/#login')
  await page.reload()
  await login(page, '0901234567', '123456')
  await expect(page).toHaveURL(/#home$/)
  const account = await page.evaluate(
    () => JSON.parse(localStorage.getItem('mimi.demo.accounts')!)['0901234567'],
  )
  expect(account.profile.name).toBe('An')
  expect(account.profile.addresses).toHaveLength(1)
  expect(account.passwordHash).toMatch(/^[a-f0-9]{64}$/)
})

test('login and registration remain usable on desktop and small mobile', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.goto('/#login')
    for (const mode of ['login', 'register']) {
      await page
        .getByLabel('Chọn đăng nhập hoặc đăng ký')
        .getByRole('button', { name: mode === 'register' ? 'Đăng ký' : 'Đăng nhập', exact: true })
        .click()
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all([...document.images].map((image) => image.decode()))
      })
      await expect(page.getByLabel('Mã xác nhận')).toHaveCount(0)
      await expect(page.getByLabel('Mật khẩu', { exact: true })).toHaveAttribute('type', 'password')
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width!,
      )
      const submit = page.locator('form button[type="submit"]')
      await submit.scrollIntoViewIfNeeded()
      await expect(submit).toBeInViewport({ ratio: 1 })
      await captureUi(page, { path: `../artifacts/ui/password-${mode}-${width}.png` })
      await submit.click()
      await expect(page.getByLabel('Số điện thoại', { exact: true })).toBeFocused()
      await expect(page.getByLabel('Số điện thoại', { exact: true })).toBeInViewport({ ratio: 1 })
    }
  }
})
