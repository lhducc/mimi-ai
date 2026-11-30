import { expect, type Page } from '@playwright/test';

/** Đăng nhập qua trang chung /dang-nhap, bắt đầu từ `start` (có thể bị chuyển về /dang-nhap?next=...). */
export async function loginAs(page: Page, phone: string, password: string, expectUrl: string | RegExp = '/') {
  await page.goto('/dang-nhap');
  await page.getByLabel('Số điện thoại').fill(phone);
  await page.getByLabel('Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(typeof expectUrl === 'string' ? new RegExp(`${expectUrl.replace(/\//g, '\\/')}$`) : expectUrl);
}

export const ACCOUNTS = {
  admin: { phone: '0900000001', password: 'admin123' },
  shipper: { phone: '0900000101', password: 'shipper123' },
  store: { phone: '0900000301', password: 'store123' },
  customer: { phone: '0900000201', password: 'user123' },
};

/** Chọn cửa hàng bằng bộ chọn trên đầu trang (store-chip → bảng chọn quán). */
export async function pickHeaderStore(page: Page, storeId: string) {
  await page.getByTestId('store-chip').click();
  const pop = page.getByTestId('store-pop');
  await expect(pop).toBeVisible();
  await pop.getByTestId(`pick-store-${storeId}`).click();
  await expect(pop).toBeHidden();
}
