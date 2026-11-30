import { test, expect } from '@playwright/test'
import { selectPhotonAddress } from '../src/features/account/reverseGeocode'
import { register } from './helpers/account'
import { captureUi } from './helpers/captureUi'

const location = { latitude: 10.77, longitude: 106.69, accuracy: 14 }
const feature = (properties: Record<string, unknown>, meters = 0) => ({
  geometry: {
    type: 'Point',
    coordinates: [location.longitude, location.latitude + meters / 111195],
  },
  properties,
})
const area = { district: 'Phường mẫu', city: 'TP. Hồ Chí Minh', country: 'Việt Nam' }

test('Photon prefers nearby street and house over the first locality result', () => {
  expect(
    selectPhotonAddress(
      [
        { properties: area, geometry: { type: 'Point', coordinates: {} } },
        feature({ ...area, name: 'Khu phố 15', type: 'locality' }),
        feature({ ...area, street: 'Đường mẫu', housenumber: '35' }, 18),
      ],
      location,
    ),
  ).toEqual({ detail: '35 Đường mẫu', area: 'Phường mẫu, TP. Hồ Chí Minh, Việt Nam' })
})

test('Photon does not choose a distant numbered street or combine different addresses', () => {
  const result = selectPhotonAddress(
    [
      feature({ ...area, street: 'Đường gần' }, 5),
      feature({ district: 'Phường khác', street: 'Đường xa', housenumber: '99' }, 90),
      feature({ street: 'Ngoài bán kính', housenumber: '123' }, 250),
    ],
    location,
  )
  expect(result.detail).toBe('Đường gần')
  expect(result.area).toContain('Phường mẫu')
})

test('Photon withholds house number when GPS is coarse or the object is too far', () => {
  const house = { ...area, street: 'Đường mẫu', housenumber: '35' }
  expect(selectPhotonAddress([feature(house)], { ...location, accuracy: 80 }).detail).toBe(
    'Đường mẫu',
  )
  expect(selectPhotonAddress([feature(house, 70)], location).detail).toBe('Đường mẫu')
})

test('Photon keeps locality and distant street names out of the detailed address', () => {
  expect(
    selectPhotonAddress([feature({ ...area, name: 'Khu phố 15', type: 'locality' })], location)
      .detail,
  ).toBe('')
  expect(
    selectPhotonAddress([feature({ ...area, street: 'Đường xa' }, 160)], location).detail,
  ).toBe('')
  expect(selectPhotonAddress([feature({ name: 'Quán gần', ...area })], location).detail).toBe('')
  expect(
    selectPhotonAddress([feature({ name: 'Đường mẫu', type: 'street', ...area })], location).detail,
  ).toBe('Đường mẫu')
})

test('Photon retains area fallback when all result centroids are beyond the old radius', () => {
  expect(
    selectPhotonAddress(
      [
        feature({ ...area, street: 'Đường xa', housenumber: '99' }, 1500),
        feature({ ...area, name: 'Phường mẫu', type: 'district' }, 700),
      ],
      location,
    ),
  ).toEqual({ detail: '', area: 'Phường mẫu, TP. Hồ Chí Minh, Việt Nam' })
  expect(
    selectPhotonAddress([feature({ type: 'city', name: 'Thành phố mẫu' }, 3000)], location),
  ).toEqual({ detail: '', area: 'Thành phố mẫu' })
})

test('Photon rejects missing, malformed and empty results', () => {
  for (const features of [
    undefined,
    {},
    [],
    [null],
    [{ properties: area }],
    [{ geometry: { type: 'Point', coordinates: ['106.69', 10.77] }, properties: area }],
    [{ geometry: { type: 'Point', coordinates: [181, 91] }, properties: area }],
    [feature({})],
  ]) {
    expect(() => selectPhotonAddress(features, location)).toThrow('Address not found')
  }
})

test('Photon uses bounded lookups and explains area-only results on desktop/mobile', async ({
  page,
  context,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation(location)
  let detailed = true
  let calls = 0
  await page.route('https://photon.komoot.io/reverse?**', (route) => {
    const url = new URL(route.request().url())
    expect(url.searchParams.get('limit')).toBe('5')
    expect(url.searchParams.has('radius')).toBe(false)
    calls++
    return route.fulfill({
      json: {
        features: url.searchParams.has('layer')
          ? []
          : [
              feature({ ...area, name: 'Khu phố 15', type: 'locality' }),
              ...(detailed
                ? [feature({ ...area, street: 'Đường mẫu', housenumber: '35' }, 18)]
                : []),
            ],
      },
    })
  })
  await page.goto('/#login')
  await register(page)
  await page.getByRole('button', { name: 'Tiếp tục đến địa chỉ' }).click()
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 })
    for (const hasDetail of [true, false]) {
      detailed = hasDetail
      await page.getByLabel('Địa chỉ chi tiết', { exact: true }).fill('')
      await page.getByLabel('Phường / xã, tỉnh / thành phố', { exact: true }).fill('')
      const before = calls
      await page.getByRole('button', { name: 'Lấy vị trí hiện tại', exact: true }).click()
      await expect(page.getByRole('status')).toContainText(
        hasDetail ? 'Đã tìm thấy địa chỉ gần bạn' : 'Mới tìm được khu vực',
      )
      expect(calls).toBe(before + (hasDetail ? 1 : 2))
      await expect(page.getByLabel('Địa chỉ chi tiết', { exact: true })).toHaveValue(
        hasDetail ? '35 Đường mẫu' : '',
      )
      await expect(page.getByLabel('Phường / xã, tỉnh / thành phố', { exact: true })).toHaveValue(
        'Phường mẫu, TP. Hồ Chí Minh, Việt Nam',
      )
      await page.getByRole('status').scrollIntoViewIfNeeded()
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all([...document.images].map((image) => image.decode()))
      })
      await captureUi(page, {
        path: `../artifacts/ui/photon-${hasDetail ? 'street' : 'area'}-${width}.png`,
      })
      await page.getByRole('button', { name: 'Bắt đầu cùng MiMi' }).scrollIntoViewIfNeeded()
      await expect(page.getByRole('button', { name: 'Bắt đầu cùng MiMi' })).toBeInViewport({
        ratio: 1,
      })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      )
    }
  }
})

test('Photon real browser lookup works from MiMi origin (opt-in)', async ({ page, context }) => {
  test.skip(process.env.MIMI_LIVE_PHOTON !== '1', 'Live provider check is opt-in.')
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation(location)
  await page.goto('/#login')
  await register(page)
  await page.getByRole('button', { name: 'Tiếp tục đến địa chỉ' }).click()
  const responsePromise = page.waitForResponse((response) =>
    response.url().startsWith('https://photon.komoot.io/reverse?'),
  )
  await page.getByRole('button', { name: 'Lấy vị trí hiện tại', exact: true }).click()
  const response = await responsePromise
  expect(response.status()).toBe(200)
  await expect(page.getByRole('status')).toContainText(/Đã tìm thấy địa chỉ|Mới tìm được khu vực/)
  await expect(page.getByLabel('Phường / xã, tỉnh / thành phố', { exact: true })).not.toHaveValue(
    '',
  )
})

test('street-only fallback fills detail, preserves the first area, and tolerates failure', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation(location)
  let fail = false
  await page.route('https://photon.komoot.io/reverse?**', (route) => {
    const url = new URL(route.request().url())
    if (url.searchParams.get('layer') === 'street') {
      if (fail) return route.abort()
      return route.fulfill({
        json: {
          features: [feature({ type: 'street', name: 'Đường mẫu', city: 'Khu vực khác' }, 25)],
        },
      })
    }
    return route.fulfill({
      json: { features: [feature({ ...area, type: 'locality', name: 'Khu phố 15' })] },
    })
  })
  await page.goto('/#login')
  await register(page)
  await page.getByRole('button', { name: 'Tiếp tục đến địa chỉ' }).click()
  await page.getByRole('button', { name: 'Lấy vị trí hiện tại', exact: true }).click()
  await expect(page.getByLabel('Địa chỉ chi tiết', { exact: true })).toHaveValue('Đường mẫu')
  await expect(page.getByLabel('Phường / xã, tỉnh / thành phố', { exact: true })).toHaveValue(
    'Phường mẫu, TP. Hồ Chí Minh, Việt Nam',
  )
  fail = true
  await page.getByLabel('Địa chỉ chi tiết', { exact: true }).fill('')
  await page.getByRole('button', { name: 'Lấy vị trí hiện tại', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Mới tìm được khu vực')
  await expect(page.getByLabel('Phường / xã, tỉnh / thành phố', { exact: true })).toHaveValue(
    'Phường mẫu, TP. Hồ Chí Minh, Việt Nam',
  )
})

test('a bus stop name is not treated as a street name', () => {
  expect(
    selectPhotonAddress(
      [feature({ ...area, osm_key: 'highway', osm_value: 'bus_stop', name: 'Trạm xe buýt' })],
      location,
    ).detail,
  ).toBe('')
})
