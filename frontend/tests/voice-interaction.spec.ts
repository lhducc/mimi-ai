import { test, expect } from '@playwright/test'

test('task workspace shares touch and demo commands, preserves choices and requires checkout confirmation', async ({
  page,
}) => {
  await page.goto('/#voice')
  await page.getByRole('button', { name: 'Một buổi hẹn cho cả nhóm' }).click()
  await page.getByRole('button', { name: /T16 Dune/ }).click()
  await page.getByRole('button', { name: '19:15', exact: true }).click()
  await page.getByRole('button', { name: 'MiMi chọn giúp', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Ghế D4', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByRole('button', { name: 'Ghế B4, đã đặt' })).toBeDisabled()
  await page.getByLabel('Nhắn cho MiMi').fill('Đổi suất chiếu')
  await page.getByRole('button', { name: 'Gửi tin nhắn' }).click()
  await expect(page.getByRole('heading', { name: 'Chọn một cuộc hẹn với điện ảnh' })).toBeVisible()
  await page.getByRole('button', { name: '21:15', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Ghế D4', exact: true })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await page.getByRole('button', { name: 'MiMi chọn giúp', exact: true }).click()
  await page.getByRole('button', { name: 'Xem lại lựa chọn', exact: true }).first().click()
  await expect(page.getByText('325.000 ₫')).toBeVisible()
  await page.getByRole('button', { name: 'Tự đặt vé' }).click()
  await page.getByRole('button', { name: 'Gọi MiMi', exact: true }).first().click()
  await expect(page.getByRole('heading', { name: 'Mọi thứ đã đúng ý bạn chưa?' })).toBeVisible()
  await expect(page.getByText('325.000 ₫')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: /Tiếp tục lựa chọn đang có/ }).click()
  await expect(page.getByText('325.000 ₫')).toBeVisible()
  await page.getByRole('button', { name: 'Tiếp tục với lựa chọn này' }).click()
  await expect(page.getByRole('heading', { name: 'Chào bạn đến với MiMi' })).toBeVisible()
})

test('pending work can be interrupted and unsupported requests keep the current task', async ({
  page,
}) => {
  await page.goto('/#voice')
  await page.getByRole('button', { name: 'Tối nay xem phim nhé' }).click()
  await page.getByRole('button', { name: 'Ngắt lời MiMi' }).click()
  await page.waitForTimeout(800)
  await expect(page.getByRole('heading', { name: 'Hôm nay, mình cùng làm gì?' })).toBeVisible()
  await page.getByLabel('Nhắn cho MiMi').fill('Đặt máy bay đi Nhật')
  await page.getByRole('button', { name: 'Gửi tin nhắn' }).click()
  await expect(
    page.getByRole('region', { name: 'Không gian tác vụ với MiMi' }).getByRole('status'),
  ).toContainText('Bản demo hiện hỗ trợ')
  await expect(page.getByRole('heading', { name: 'Hôm nay, mình cùng làm gì?' })).toBeVisible()
})

test('mic toggle keeps the call layout stable and long input stays inside capture', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#voice')
  const presence = page.getByRole('complementary', { name: 'Trạng thái MiMi' })
  const capture = page.getByRole('region', { name: 'Lời nói và trạng thái thu nhận' })
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [1024, 768],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(() =>
      [...document.images].every((img) => img.complete && img.naturalWidth),
    )
    const before = await presence.boundingBox()
    if (width! <= 760) {
      await expect(presence.getByText('PHIÊN TRẢI NGHIỆM')).toBeVisible()
      expect(
        await presence.locator('img').evaluate((img) => img.getBoundingClientRect().width),
      ).toBeGreaterThanOrEqual(90)
      const portrait = await presence.locator('img').boundingBox()
      const controls = await presence
        .getByRole('button', { name: 'Bật mic mô phỏng' })
        .boundingBox()
      expect(portrait!.x + portrait!.width).toBeLessThanOrEqual(controls!.x)
    }
    await page.getByRole('button', { name: 'Bật mic mô phỏng' }).click()
    await expect(capture.getByRole('status')).toHaveText('Đang nghe · mô phỏng')
    await expect(page.getByRole('button', { name: 'Thử lời nói mẫu' })).toHaveCount(0)
    const after = await presence.boundingBox()
    expect(Math.abs(before!.height - after!.height)).toBeLessThan(1)
    await page.getByLabel('Nhắn cho MiMi').fill('Đổi suất chiếu '.repeat(30))
    await expect(capture.getByLabel('Nội dung thu nhận')).toContainText('Đổi suất chiếu')
    expect(await presence.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(
      1,
    )
    await expect(page.getByRole('button', { name: 'Kết thúc phiên gọi' })).toBeInViewport({
      ratio: 1,
    })
    await expect(page.getByLabel('Nhắn cho MiMi')).toBeInViewport({ ratio: 1 })
    await page.screenshot({ path: `../artifacts/ui/voice-mic-fit-long-${width}.png` })
    await page.getByLabel('Nhắn cho MiMi').fill('')
    await page.screenshot({ path: `../artifacts/ui/voice-mic-fit-${width}.png` })
    await page.getByRole('button', { name: 'Tắt mic mô phỏng' }).click()
  }
})

test('voice workspace renders and scrolls safely at desktop and mobile sizes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [width, height] of [
    [1440, 900],
    [1366, 768],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.goto('/#voice')
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(() =>
      [...document.images].every((img) => img.complete && img.naturalWidth > 0),
    )
    await expect(page.getByLabel('Nhắn cho MiMi')).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: 'Kết thúc phiên gọi' })).toBeInViewport({
      ratio: 1,
    })
    await page.screenshot({ path: `../artifacts/ui/voice-new-welcome-${width}.png` })
    await page.getByRole('button', { name: 'Tối nay xem phim nhé' }).click()
    await page.getByRole('button', { name: /T16 Dune/ }).click()
    await page.getByRole('button', { name: '20:30', exact: true }).click()
    await page.getByRole('button', { name: 'MiMi chọn giúp', exact: true }).click()
    if (width! >= 1366) {
      await expect(page.getByRole('button', { name: 'Ghế A1', exact: true })).toBeInViewport({
        ratio: 1,
      })
      await expect(page.getByRole('button', { name: 'Ghế F10', exact: true })).toBeInViewport({
        ratio: 1,
      })
      await expect(
        page.getByRole('button', { name: 'Xem lại lựa chọn', exact: true }),
      ).toBeInViewport({ ratio: 1 })
      const taskRegion = page.locator('[data-step="seats"]').locator('..')
      expect(
        await taskRegion.evaluate((el) => el.scrollHeight - el.clientHeight),
      ).toBeLessThanOrEqual(2)
    }
    await page
      .getByRole('button', { name: 'Xem lại lựa chọn', exact: true })
      .first()
      .scrollIntoViewIfNeeded()
    await page.screenshot({ path: `../artifacts/ui/voice-new-seats-${width}.png` })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await expect(page.getByLabel('Nhắn cho MiMi')).toBeInViewport({ ratio: 1 })
    await page.getByRole('button', { name: 'Xem lại lựa chọn', exact: true }).first().click()
    await page.getByRole('button', { name: 'Tiếp tục với lựa chọn này' }).scrollIntoViewIfNeeded()
    await expect(page.getByRole('button', { name: 'Tiếp tục với lựa chọn này' })).toBeInViewport({
      ratio: 1,
    })
    await page.screenshot({ path: `../artifacts/ui/voice-new-review-${width}.png` })
    await page.reload()
  }
})
