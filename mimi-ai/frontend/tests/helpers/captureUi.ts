import type { Page } from '@playwright/test'

// Visual reviews opt in; routine test runs should not accumulate screenshots.
export async function captureUi(page: Page, options: Parameters<Page['screenshot']>[0]) {
  if (process.env.MIMI_CAPTURE_UI !== '1') return
  await page.screenshot(options)
}
