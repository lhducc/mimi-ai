import { test, expect } from '@playwright/test'
import { captureUi } from './helpers/captureUi'

test('service roadmap keeps unavailable services inert and priority entries truthful', async ({
  page,
}) => {
  await page.goto('/#home')
  const directory = page.getByRole('region', { name: 'Dịch vụ MiMi' })
  await expect(directory.getByRole('listitem')).toHaveCount(14)
  await expect(directory.getByText('Sắp ra mắt', { exact: true })).toHaveCount(11)
  await expect(directory.getByRole('button')).toHaveCount(4)
  await expect(
    directory.getByRole('button', { name: 'Jollibee Vietnam', exact: true }),
  ).toHaveAccessibleDescription('Sắp ra mắt')
  await directory.getByRole('button', { name: 'Vé xe khách', exact: true }).click()
  await expect(page).toHaveURL(/#bus$/)
  await expect(page.getByRole('button', { name: 'Tìm chuyến', exact: true })).toBeVisible()
  await page.goto('/#home')
  await directory.getByRole('button', { name: 'Mua vé xem phim', exact: true }).click()
  await expect(page).toHaveURL(/#cinema$/)
})

test('service artwork and long labels fit desktop and mobile without hiding later content', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.goto('/#home')
    const directory = page.getByRole('region', { name: 'Dịch vụ MiMi' })
    await directory.scrollIntoViewIfNeeded()
    await page.evaluate(() => document.fonts.ready)
    await directory.locator('img').evaluateAll(async (images) => {
      for (const image of images) (image as HTMLImageElement).loading = 'eager'
      await Promise.all(images.map((image) => (image as HTMLImageElement).decode()))
    })
    const cards = await directory.getByRole('listitem').evaluateAll((items) =>
      items.map((item) => {
        const box = item.getBoundingClientRect()
        return { x: box.x, width: box.width, overflow: item.scrollWidth > item.clientWidth }
      }),
    )
    expect(
      cards.every((card) => card.x >= 0 && card.x + card.width <= width! && !card.overflow),
    ).toBe(true)
    expect(Math.abs(cards[0]!.x - cards[4]!.x)).toBeLessThan(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await captureUi(page, { path: `../artifacts/ui/services-${width}.png`, fullPage: true })
    if (width! <= 390) {
      await directory.getByRole('listitem').first().scrollIntoViewIfNeeded()
      await captureUi(page, { path: `../artifacts/ui/services-${width}-top.png` })
      await directory.getByRole('listitem').last().scrollIntoViewIfNeeded()
      await captureUi(page, { path: `../artifacts/ui/services-${width}-bottom.png` })
    }
    await page.getByRole('heading', { name: 'Hôm nay xem gì?' }).scrollIntoViewIfNeeded()
    await expect(page.getByRole('heading', { name: 'Hôm nay xem gì?' })).toBeInViewport()
  }
})
