import { test, expect } from '@playwright/test'
import { captureUi } from './helpers/captureUi'

test('hero waits for assets before moving through near and far layers, and respects reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  let releaseImage: () => void = () => {}
  const imageReady = new Promise<void>((resolve) => {
    releaseImage = resolve
  })
  await page.route('**/mic.webp', async (route) => {
    await imageReady
    await route.continue()
  })
  await page.goto('/#home', { waitUntil: 'domcontentloaded' })
  const items = page.locator('[data-orbit-item]')
  await expect(items).toHaveCount(5)
  await expect
    .poll(() =>
      items.evaluateAll((elements) =>
        elements.every((el) => el.getAnimations()[0]?.playState === 'paused'),
      ),
    )
    .toBe(true)
  await expect(page.locator('[data-orbit-ready]')).toHaveAttribute('data-orbit-ready', 'false')
  await expect(page.locator('.home-hero img.mascot')).toHaveCSS('animation-name', 'none')
  await expect(page.getByRole('button', { name: 'Tạm dừng chuyển động' })).toHaveCount(0)
  releaseImage()
  await expect
    .poll(() =>
      items.evaluateAll((elements) =>
        elements.every((el) => el.getAnimations()[0]?.playState === 'running'),
      ),
    )
    .toBe(true)
  const initial = await items.first().evaluate((el) => el.getBoundingClientRect().x)
  await expect
    .poll(() => items.first().evaluate((el) => el.getBoundingClientRect().x))
    .not.toBe(initial)
  const depth = await items.evaluateAll((elements) =>
    elements.map((el) => ({
      opacity: Number(getComputedStyle(el).opacity),
      z: Number(getComputedStyle(el).zIndex),
    })),
  )
  expect(Math.max(...depth.map((x) => x.opacity))).toBeGreaterThan(0.9)
  expect(Math.min(...depth.map((x) => x.opacity))).toBeLessThan(0.6)
  expect(depth.some((x) => x.z < 2) && depth.some((x) => x.z > 2)).toBe(true)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect
    .poll(() =>
      items.evaluateAll((elements) =>
        elements.every((el) => el.getAnimations()[0]?.playState === 'paused'),
      ),
    )
    .toBe(true)
  const mascot = page.locator('.home-hero img.mascot')
  await expect(mascot).toHaveCSS('animation-name', 'none')
})

test('all orbit phases fit the hero on desktop and mobile without covering copy or input', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [width, height] of [
    [1920, 1080],
    [1440, 900],
    [1366, 768],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.goto('/#home')
    const items = page.locator('[data-orbit-item]')
    await expect.poll(() => items.first().evaluate((el) => el.getAnimations().length)).toBe(1)
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(
        [...document.images].map(async (image) => {
          image.loading = 'eager'
          await image.decode()
        }),
      )
    })
    const outOfBounds = await items.evaluateAll((elements) => {
      let bad = false
      const scene = elements[0]!.parentElement!.getBoundingClientRect()
      for (let phase = 0; phase < 16; phase++) {
        for (const el of elements) {
          el.getAnimations()[0]!.currentTime = phase * 2000
          const box = el.getBoundingClientRect()
          if (
            box.left < scene.left - 2 ||
            box.right > scene.right + 2 ||
            box.top < scene.top - 2 ||
            box.bottom > scene.bottom + 2
          )
            bad = true
        }
      }
      elements.forEach((el, i) => {
        el.getAnimations()[0]!.currentTime = (i * 32000) / 5
      })
      return bad
    })
    expect(outOfBounds, `orbit bounds at ${width}`).toBe(false)
    await captureUi(page, { path: `../artifacts/ui/hero-orbit-${width}.png` })
    await page.getByRole('button', { name: 'Hỏi MiMi điều bạn đang cần…' }).click()
    if (width! <= 1050) {
      await expect(page).toHaveURL(/#voice$/)
      await expect(page.getByRole('complementary', { name: 'Trạng thái MiMi' })).toBeVisible()
    } else {
      const assistant = page.getByRole('region', { name: 'MiMi bên bạn', exact: true })
      await expect(assistant).toHaveAttribute('data-assistant-active', 'true')
      await expect(page).toHaveURL(/#home$/)
      await expect(page.locator('[data-orbit-item]')).toHaveCount(5)
      await page.keyboard.press('Escape')
      await expect(assistant).toHaveAttribute('data-assistant-active', 'false')
    }
  }
})
