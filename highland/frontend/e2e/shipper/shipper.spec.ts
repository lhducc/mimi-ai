import { expect, test } from '@playwright/test';
import { BACKEND, login, readyDeliveryOrder, resetAndOffline } from './helpers';

test('chưa đăng nhập vào /shipper/ bị chuyển về trang đăng nhập chung', async ({ page }) => {
  await page.goto('/shipper/lich-su');
  await expect(page).toHaveURL(/\/dang-nhap\?next=%2Fshipper%2Flich-su/);
});

test('shipper đăng xuất về /dang-nhap và xóa phiên chung', async ({ page }) => {
  await login(page);
  await page.goto('/shipper/ca-nhan');
  await page.getByRole('button', { name: /Đăng xuất/ }).click();
  await expect(page).toHaveURL(/\/dang-nhap/);
  expect(await page.evaluate(() => localStorage.getItem('hl_token'))).toBeNull();
});
test('shipper: đăng nhập, bật online, nhận đơn, lấy hàng, giao xong', async ({ page, request }) => {
  await resetAndOffline(request);
  const order = await readyDeliveryOrder(request);

  await login(page);
  const toggle = page.getByTestId('online-toggle');
  if ((await toggle.getAttribute('aria-pressed')) !== 'true') await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');

  // Đơn chờ nhận hiện trong danh sách (poll 4s); nếu hệ thống tự gán thì nó nằm ở "Đang giao".
  const card = page.getByTestId('available-job').filter({ hasText: order.code });
  const active = page.getByTestId('active-job').filter({ hasText: order.code });
  await expect(card.or(active)).toBeVisible({ timeout: 20_000 });
  if (await card.isVisible()) {
    await card.getByRole('button', { name: 'Nhận đơn' }).click();
  } else {
    await active.click();
  }

  await expect(page).toHaveURL(/\/job\//);
  await expect(page.getByTestId('job-map')).toBeVisible();
  await expect(page.getByTestId('pay-indicator')).toContainText('ĐÃ THANH TOÁN');
  await page.getByRole('button', { name: 'Đã lấy hàng' }).click();
  await expect(page.getByRole('button', { name: 'Đã giao' })).toBeVisible();
  await page.getByRole('button', { name: 'Đã giao' }).click();

  await expect(page).toHaveURL(/\/shipper\/?$/);
  await expect(page.getByTestId('active-job')).toHaveCount(0);
  const done = await (await request.get(`${BACKEND}/api/v1/beverage/orders/${order.id}`)).json();
  expect(done.status).toBe('COMPLETED');

  await page.goto('/shipper/lich-su');
  await expect(page.getByTestId('history-job').filter({ hasText: order.code })).toBeVisible();
  await page.goto('/shipper/thu-nhap');
  await expect(page.getByTestId('earnings-total')).not.toHaveText('0đ');
});
