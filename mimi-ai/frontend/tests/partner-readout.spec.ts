import { expect, test } from '@playwright/test'

test('A late partner order response never replaces the most recently requested accessible readout', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('mimi.preferences.accessibility', 'true')
    localStorage.setItem(
      'mimi.preferences.accessibilityOptions',
      JSON.stringify({ output: 'reader', autoStart: false }),
    )
    localStorage.setItem(
      'mimi.demo.orders',
      JSON.stringify(
        ['A', 'B'].map((code) => ({
          id: `QA-${code}`,
          kind: 'food',
          title: `Đơn ${code}`,
          detail: `Món ${code}`,
          amount: 39000,
          status: 'saved',
          createdAt: '2026-12-03T00:00:00Z',
          partner: { service: 'highlands', requestId: `order-${code}`, remoteId: code, code },
        })),
      ),
    )
    const original = window.fetch.bind(window)
    window.fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      if (!url.includes('/api/v1/partners/orders/order-')) return original(input, init)
      const code = url.endsWith('order-A') ? 'A' : 'B'
      const response = () =>
        new Response(
          JSON.stringify({
            partner: 'highlands',
            id: code,
            code,
            status: 'CONFIRMED',
            paymentStatus: 'PAID',
            total: 39000,
            checkoutUrl: null,
          }),
          { headers: { 'Content-Type': 'application/json' } },
        )
      if (code === 'B') return response()
      // Deliberately deliver even after abort: consumers must also discard stale completion.
      return new Promise<Response>((resolve) =>
        Object.assign(window, { resolveOldPartnerRead: () => resolve(response()) }),
      )
    }
  })
  await page.goto('/#home')
  await page
    .getByRole('navigation', { name: 'Điều hướng trợ năng' })
    .getByRole('button', { name: 'Vé & đơn', exact: true })
    .click()
  await page.getByRole('button', { name: 'Đọc thông tin Đơn A', exact: true }).click()
  await page.getByRole('button', { name: 'Đọc thông tin Đơn B', exact: true }).click()
  const announcement = page.getByRole('status').filter({ hasText: 'Mã đơn B' })
  await expect(announcement).toBeVisible()
  await page.evaluate(async () => {
    ;(window as unknown as { resolveOldPartnerRead: () => void }).resolveOldPartnerRead()
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
  })
  await expect(announcement).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: 'Mã đơn A' })).toHaveCount(0)
})
