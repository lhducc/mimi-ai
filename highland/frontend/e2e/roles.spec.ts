import { expect, test } from '@playwright/test';
import { ACCOUNTS, loginAs } from './helpers';

// Một trang đăng nhập chung /dang-nhap, chuyển hướng theo vai trò.

test('ADMIN đăng nhập xong vào /admin/', async ({ page }) => {
  await loginAs(page, ACCOUNTS.admin.phone, ACCOUNTS.admin.password, '/admin/');
  await expect(page.getByTestId('sidebar')).toBeVisible();
});

test('SHIPPER đăng nhập xong vào /shipper/', async ({ page }) => {
  await loginAs(page, ACCOUNTS.shipper.phone, ACCOUNTS.shipper.password, '/shipper/');
  await expect(page.getByTestId('online-toggle')).toBeVisible();
});

test('STORE đăng nhập xong vào /quan/, các vai trò khác bị 403 ở /quan/', async ({ page }) => {
  await loginAs(page, ACCOUNTS.store.phone, ACCOUNTS.store.password, '/quan/');
  await expect(page.getByTestId('duty-toggle')).toBeVisible();
  await page.goto('/');
  await expect(page.getByTestId('link-store')).toHaveText('Màn hình quán');
  await expect(page.getByTestId('link-admin')).toHaveCount(0);
  // STORE không vào được admin/shipper.
  await page.goto('/admin/');
  await expect(page.getByTestId('forbidden')).toBeVisible();
  await page.goto('/shipper/');
  await expect(page.getByTestId('forbidden')).toBeVisible();
  await page.evaluate(() => localStorage.clear());
  await loginAs(page, ACCOUNTS.customer.phone, ACCOUNTS.customer.password, '/');
  await page.goto('/quan/');
  await expect(page.getByTestId('forbidden')).toBeVisible();
});

test('CUSTOMER đăng nhập xong về / và bị chặn ở /admin/ và /shipper/', async ({ page }) => {
  await loginAs(page, ACCOUNTS.customer.phone, ACCOUNTS.customer.password, '/');
  await expect(page.getByTestId('account-menu')).toBeVisible();
  await expect(page.getByTestId('link-admin')).toHaveCount(0);
  await expect(page.getByTestId('link-shipper')).toHaveCount(0);

  await page.goto('/admin/');
  await expect(page.getByTestId('forbidden')).toBeVisible();
  await page.goto('/admin/orders');
  await expect(page.getByTestId('forbidden')).toBeVisible();
  await page.goto('/shipper/');
  await expect(page.getByTestId('forbidden')).toBeVisible();
  await page.getByRole('link', { name: 'Về trang chủ' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('header khách hiện liên kết khu vực cho ADMIN và SHIPPER', async ({ page }) => {
  await loginAs(page, ACCOUNTS.admin.phone, ACCOUNTS.admin.password, '/admin/');
  await page.goto('/');
  await expect(page.getByTestId('link-admin')).toHaveText('Quản trị');
  await expect(page.getByTestId('link-shipper')).toHaveCount(0);
  await page.evaluate(() => localStorage.clear());
  await loginAs(page, ACCOUNTS.shipper.phone, ACCOUNTS.shipper.password, '/shipper/');
  await page.goto('/');
  await expect(page.getByTestId('link-shipper')).toHaveText('Ứng dụng shipper');
});

test('chưa đăng nhập: /admin/ và /shipper/ chuyển về /dang-nhap', async ({ page }) => {
  await page.goto('/admin/orders');
  await expect(page).toHaveURL(/\/dang-nhap\?next=%2Fadmin%2Forders/);
  await page.goto('/shipper/');
  await expect(page).toHaveURL(/\/dang-nhap\?next=%2Fshipper%2F/);
});

test('sau đăng nhập quay lại trang đã xem (next)', async ({ page }) => {
  await page.goto('/admin/orders');
  await page.getByLabel('Số điện thoại').fill(ACCOUNTS.admin.phone);
  await page.getByLabel('Mật khẩu').fill(ACCOUNTS.admin.password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/orders$/);
});

test('deep link /admin/orders và /shipper/lich-su trả đúng ứng dụng khi đã đăng nhập', async ({ page }) => {
  await loginAs(page, ACCOUNTS.admin.phone, ACCOUNTS.admin.password, '/admin/');
  await page.goto('/admin/orders');
  await expect(page.getByRole('heading', { name: 'Đơn hàng', exact: true }).first()).toBeVisible();
  await page.evaluate(() => localStorage.clear());
  await loginAs(page, ACCOUNTS.shipper.phone, ACCOUNTS.shipper.password, '/shipper/');
  await page.goto('/shipper/lich-su');
  await expect(page.getByTestId('online-toggle').or(page.getByRole('heading').first())).toBeVisible();
});