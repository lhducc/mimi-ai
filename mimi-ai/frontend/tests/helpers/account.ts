import { expect, type Page } from '@playwright/test'
export async function register(page: Page, phone = '0901234567', name = 'An') {
  await page.getByRole('button', { name: 'Đăng ký', exact: true }).click()
  await page.getByLabel('Số điện thoại', { exact: true }).fill(phone)
  await page.getByRole('button', { name: 'Tạo tài khoản' }).click()
  await page.getByLabel('Mã xác nhận').fill('123456')
  await page.getByRole('button', { name: 'Xác nhận & tiếp tục' }).click()
  await expect(page.getByRole('heading', { name: 'Thông tin của bạn', exact: true })).toBeVisible()
  await page.getByLabel('Tên MiMi gọi bạn', { exact: true }).fill(name)
  await page.getByLabel('Email').fill('an@example.com')
}
export async function finishOnboarding(page: Page) {
  if (!(await page.getByLabel('Tên MiMi gọi bạn', { exact: true }).inputValue())) {
    await page.getByLabel('Tên MiMi gọi bạn', { exact: true }).fill('An')
    await page.getByLabel('Email').fill('an@example.com')
  }
  await page.getByRole('button', { name: 'Tiếp tục đến địa chỉ' }).click()
  await page.getByLabel('Địa chỉ chi tiết', { exact: true }).fill('Đường thử nghiệm')
  await page.getByLabel('Phường / xã, tỉnh / thành phố', { exact: true }).fill('TP. Hồ Chí Minh')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Bắt đầu cùng MiMi' }).click()
}
export async function registerAndOnboard(page: Page, phone = '0901234567', name = 'An') {
  await register(page, phone, name)
  await finishOnboarding(page)
}
