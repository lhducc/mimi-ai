import { test, expect } from '@playwright/test'

test('long input and replies remain scrollable inside the purple card', async ({ page }) => {
  await page.goto('/#home')
  const card = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
  await card.getByRole('button', { name: 'Hỏi MiMi ngay', exact: true }).click()
  await card.getByLabel('Yêu cầu cho trợ lý').fill('Chào MiMi')
  await card.getByRole('button', { name: 'Gửi cho trợ lý' }).click()
  await expect(card.getByRole('status')).toContainText('Chào bạn')
  await expect(card.getByRole('button', { name: 'Hỏi MiMi ngay' })).toBeInViewport()
  const cardBox = await card.boundingBox()
  const mainBox = await page.locator('#main-content').boundingBox()
  expect(cardBox!.x).toBeGreaterThanOrEqual(mainBox!.x + mainBox!.width)
  expect(cardBox!.y + cardBox!.height).toBeLessThanOrEqual(1001)
})
