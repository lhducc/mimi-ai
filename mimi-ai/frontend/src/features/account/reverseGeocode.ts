import type { SavedLocation } from './types'

type PhotonResult = { features?: { properties?: Record<string, unknown> }[] }
export async function reverseGeocode(location: SavedLocation, signal: AbortSignal) {
  const params = new URLSearchParams({
    lat: String(location.latitude),
    lon: String(location.longitude),
    limit: '1',
  })
  const response = await fetch(`https://photon.komoot.io/reverse?${params}`, {
    signal,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  })
  if (!response.ok) throw new Error('Address lookup failed')
  const data: PhotonResult = await response.json()
  const properties = data.features?.[0]?.properties
  if (!properties) throw new Error('Address not found')
  const field = (key: string) =>
    typeof properties[key] === 'string' ? (properties[key] as string) : ''
  const unique = (values: string[]) => [...new Set(values.filter(Boolean))].join(', ')
  const detail = [field('housenumber'), field('street')].filter(Boolean).join(' ') || field('name')
  const area = unique([
    field('district'),
    field('city') || field('county'),
    field('state'),
    field('country'),
  ])
  if (!detail && !area) throw new Error('Address not found')
  return { detail: detail.slice(0, 200), area: area.slice(0, 160) }
}
