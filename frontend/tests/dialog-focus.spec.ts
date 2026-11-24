import { test, expect } from '@playwright/test'
import { registerAndOnboard } from './helpers/account'
import { captureUi } from './helpers/captureUi'

test('dialog returning focus to the scroll region does not leave a frame; keyboard skip still shows focus', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#login')
  await registerAndOnboard(page)
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.goto('/#profile')
    const content = page.locator('#main-content')
    const policy = page.getByRole('button', { name: 'Chính sách dữ liệu', exact: true })
    await policy.scrollIntoViewIfNeeded()
    // Safari touch activation can leave the scroll region focused instead of the button.
    await content.focus()
    await policy.dispatchEvent('click')
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.getByRole('button', { name: 'Đóng', exact: true }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(content).toBeFocused()
    await expect(content).toHaveCSS('outline-style', 'none')
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(
        [...document.images].map(async (image) => {
          image.loading = 'eager'
          await image.decode()
        }),
      )
    })
    await captureUi(page, { path: `../artifacts/ui/dialog-focus-restored-${width}.png` })

    const skip = page.getByRole('link', { name: 'Đến nội dung chính' })
    await skip.focus()
    await page.keyboard.press('Enter')
    await expect(content).toBeFocused()
    await expect(content).toHaveCSS('outline-style', 'solid')
    await page.keyboard.press('Tab')
    await expect(content).not.toBeFocused()
    expect(await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle)).toBe(
      'solid',
    )
    await expect(content).not.toHaveAttribute('data-skip-focus')
  }
})
