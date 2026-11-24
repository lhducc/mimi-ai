import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// Capture the actual app, never a second implementation of its UI.
const base = process.env.MIMI_CAPTURE_URL || 'http://127.0.0.1:5176'
const only = process.env.MIMI_CAPTURE_ONLY?.split(',')
const output = new URL('../public/showcase/', import.meta.url)
const originals = new URL('../../artifacts/showcase/', import.meta.url)
await mkdir(output, { recursive: true })
await mkdir(originals, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
})
await page.emulateMedia({ reducedMotion: 'reduce' })
async function ready() {
  await page.evaluate(() => {
    for (const image of document.images) image.loading = 'eager'
  })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(() =>
    [...document.images].every((img) => img.complete && img.naturalWidth > 0),
  )
  await page.evaluate(async () => {
    await Promise.all([...document.images].map((img) => img.decode()))
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
}
async function capture(name, route, width, height, prepare) {
  if (only && !only.includes(name)) return
  await page.setViewportSize({ width, height })
  await page.goto(`${base}/#${route}`)
  if (prepare) await prepare()
  await ready()
  const source = fileURLToPath(new URL(`${name}.png`, originals))
  const target = fileURLToPath(new URL(`${name}.webp`, output))
  await page.screenshot({ path: source })
  execFileSync('python', [
    '-c',
    'from PIL import Image; import sys; Image.open(sys.argv[1]).save(sys.argv[2], "WEBP", quality=90, method=6)',
    source,
    target,
  ])
  console.log(`Captured ${name}: ${width}×${height}`)
}
try {
  await capture('home-desktop', 'home', 1440, 1000)
  await capture('home-mobile', 'home', 390, 844)
  await capture('cinema', 'cinema', 1100, 850)
  await capture('highlands', 'highlands', 1100, 850)
  await capture('jollibee', 'jollibee', 1100, 850)
  await capture('voice', 'voice', 1440, 1000, async () => {
    await page.getByRole('button', { name: 'Tìm ghế cho nhóm', exact: true }).click()
    await page.getByRole('button', { name: /Quốc Thanh/ }).click()
    await page.getByRole('button', { name: 'Chọn phim Dune: Phần Hai', exact: true }).click()
    await page.locator('[data-surface="cinema.times"]').waitFor()
  })
} finally {
  await browser.close()
}
