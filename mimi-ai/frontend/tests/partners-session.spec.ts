import { expect, test } from '@playwright/test'

test('An expired partner session is re-established on reopening without replaying a write', async ({
  page,
}) => {
  let sessions = 0
  let writes = 0
  await page.route('**/api/v1/partners/**', async (route) => {
    const request = route.request()
    if (request.url().endsWith('/session')) {
      sessions += 1
      await route.fulfill({
        json: { scope: `scope-${sessions}`, highlandsRevision: 0, orders: [] },
      })
    } else {
      writes += 1
      await route.fulfill({ status: 401, json: { detail: 'PARTNER_SESSION_EXPIRED' } })
    }
  })
  await page.goto('/')
  const result = await page.evaluate(async () => {
    const modulePath = '/src/shared/lib/partnerApi.ts'
    const api = await import(/* @vite-ignore */ modulePath)
    const [first, duplicate] = await Promise.all([api.partnerSession(), api.partnerSession()])
    let code = ''
    try {
      await api.partnerRequest('/highlands/cart', 'PUT', { revision: 1 })
    } catch (error) {
      code = (error as { code: string }).code
    }
    const reopened = await api.partnerSession()
    return { first, duplicate, reopened, code }
  })
  expect(result.code).toBe('PARTNER_SESSION_EXPIRED')
  expect(result.first.scope).toBe('scope-1')
  expect(result.duplicate).toEqual(result.first)
  expect(result.reopened.scope).toBe('scope-2')
  expect(sessions).toBe(2)
  expect(writes).toBe(1)
})

test('Logging out cancels a queued session initialization before it can create another session', async ({
  page,
}) => {
  let sessions = 0
  await page.route('**/api/v1/partners/session', async (route) => {
    if (route.request().method() === 'POST') {
      sessions += 1
      await route.fulfill({
        json: { scope: `scope-${sessions}`, highlandsRevision: 0, orders: [] },
      })
    } else await route.fulfill({ json: { ended: true } })
  })
  await page.goto('/')
  const result = await page.evaluate(async () => {
    const modulePath = '/src/shared/lib/partnerApi.ts'
    const api = await import(/* @vite-ignore */ modulePath)
    const abandoned = api.partnerSession().then(
      () => 'created',
      (error: Error) => error.name,
    )
    await api.endPartnerSession()
    const current = await api.partnerSession()
    return { abandoned: await abandoned, current }
  })
  expect(result.abandoned).toBe('AbortError')
  expect(result.current.scope).toBe('scope-1')
  expect(sessions).toBe(1)
})
