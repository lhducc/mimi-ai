import type { SavedLocation } from './types'

function distanceMeters(location: SavedLocation, latitude: number, longitude: number) {
  const radians = Math.PI / 180
  const latDelta = (latitude - location.latitude) * radians
  const lonDelta = (longitude - location.longitude) * radians
  const a =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(location.latitude * radians) *
      Math.cos(latitude * radians) *
      Math.sin(lonDelta / 2) ** 2
  return 6371000 * 2 * Math.asin(Math.sqrt(Math.min(1, a)))
}

// Keep a house number with its own street; never borrow a number from another candidate.
export function selectPhotonAddress(features: unknown, location: SavedLocation) {
  if (!Array.isArray(features)) throw new Error('Address not found')
  const candidates = features.flatMap((feature: unknown) => {
    if (!feature || typeof feature !== 'object') return []
    const { properties, geometry } = feature as {
      properties?: Record<string, unknown>
      geometry?: { type?: string; coordinates?: unknown[] }
    }
    if (
      !properties ||
      typeof properties !== 'object' ||
      geometry?.type !== 'Point' ||
      !Array.isArray(geometry.coordinates)
    )
      return []
    const [longitude, latitude] = geometry.coordinates ?? []
    if (
      typeof longitude !== 'number' ||
      typeof latitude !== 'number' ||
      !Number.isFinite(longitude) ||
      !Number.isFinite(latitude) ||
      Math.abs(longitude) > 180 ||
      Math.abs(latitude) > 90
    )
      return []
    const distance = distanceMeters(location, latitude, longitude)
    const field = (key: string) =>
      typeof properties[key] === 'string' ? properties[key].trim() : ''
    const name = field('name')
    const type = field('type')
    const street = field('street') || (type === 'street' ? name : '')
    // A numbered object is only a nearby suggestion, never proof of the user's house number.
    // Avoid borrowing a number when GPS is coarse or the object is further than 50 m away.
    const house = street && location.accuracy <= 50 && distance <= 50 ? field('housenumber') : ''
    const detail = [house, street].filter(Boolean).join(' ')
    const area = [
      ...new Set(
        [
          field('district') || (type === 'district' || type === 'locality' ? name : ''),
          field('city') || field('county') || (type === 'city' || type === 'county' ? name : ''),
          field('state') || (type === 'state' ? name : ''),
          field('country') || (type === 'country' ? name : ''),
        ].filter(Boolean),
      ),
    ].join(', ')
    return detail || area ? [{ detail, area, distance, quality: house ? 2 : street ? 1 : 0 }] : []
  })
  const nearestStreet = Math.min(
    ...candidates.filter((item) => item.detail).map((item) => item.distance),
  )
  // Prefer detail only in the immediate vicinity; a richer address across the neighbourhood is misleading.
  const nearbyStreets = candidates.filter(
    (item) => item.detail && item.distance <= Math.min(100, nearestStreet + 30),
  )
  // Area centroids can be kilometres away: retain their area as fallback, never their street.
  const pool = nearbyStreets.length ? nearbyStreets : candidates.filter((item) => item.area)
  pool.sort((a, b) => (nearbyStreets.length ? b.quality - a.quality : 0) || a.distance - b.distance)
  const best = pool[0]
  if (!best) throw new Error('Address not found')
  // More distant objects can still supply area, but not a suggested delivery street.
  const detail = nearbyStreets.length ? best.detail : ''
  if (!detail && !best.area) throw new Error('Address not found')
  return { detail: detail.slice(0, 200), area: best.area.slice(0, 160) }
}

export async function reverseGeocode(location: SavedLocation, signal: AbortSignal) {
  async function lookup(streetsOnly = false) {
    const params = new URLSearchParams({
      lat: String(location.latitude),
      lon: String(location.longitude),
      limit: '5',
    })
    if (streetsOnly) params.set('layer', 'street')
    const response = await fetch(`https://photon.komoot.io/reverse?${params}`, {
      signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    })
    if (!response.ok) throw new Error('Address lookup failed')
    const data = (await response.json()) as { features?: unknown } | null
    return selectPhotonAddress(data?.features, location)
  }
  const result = await lookup()
  if (result.detail || signal.aborted) return result
  // Nearby POIs/localities can crowd streets out of the first result set.
  // Keep the original area even when this optional street lookup fails.
  try {
    const street = await lookup(true)
    return { ...result, detail: street.detail }
  } catch {
    return result
  }
}
