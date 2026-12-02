import { expect, test } from '@playwright/test'
import { busContext, busSeatOptions } from '../src/features/bus/busContext'
import {
  highlandsContext,
  replaceFoodUnit,
  numberedFoodLines,
} from '../src/features/food/highlandsContext'
import { parseUiAction } from '../src/shared/lib/uiActions'
import type { FutaDetail, FutaTrip } from '../src/features/bus/futaPartnerApi'

const query = { origin: 'Đà Lạt', destination: 'TP. Hồ Chí Minh', date: '2026-12-07', count: 2 }
const base: FutaTrip = {
  id: 'a',
  depart_at: '2026-12-07T08:00:00+07:00',
  arrive_at: '2026-12-07T14:00:00+07:00',
  depart_local: '08:00',
  arrive_local: '14:00',
  duration_minutes: 360,
  price: 200000,
  seats_available: 10,
  seats_total: 20,
  operator: { name: 'FUTA' },
  bus_type: { id: 'b', name: 'Giường', seat_count: 20, deck_count: 1 },
  route: { origin_city: query.origin, dest_city: query.destination },
}
test('Bus comparisons keep ties and reject overnight arrivals for a same-day limit', () => {
  const trips = [
    base,
    { ...base, id: 'b' },
    {
      ...base,
      id: 'night',
      depart_at: '2026-12-07T22:00:00+07:00',
      arrive_at: '2026-12-08T04:00:00+07:00',
      price: 100000,
    },
  ]
  const result = busContext(query, trips, null, { view: 'price', arriveBefore: '15:00' })
  expect(result.trips.filter((t) => t.recommended).map((t) => t.id)).toEqual(['a', 'b'])
  expect(result.trips[2]?.matches).toBe(false)
  const utc = { ...base, depart_at: '2026-12-07T01:00:00Z' }
  expect(
    busContext(query, [utc], null, { view: 'price', departAfter: '09:00' }).trips[0]?.matches,
  ).toBe(false)
})
test('Seat options use real positions, do not cross decks, aisle gaps or occupied seats', () => {
  const detail: FutaDetail = {
    ...base,
    pickup_points: [],
    dropoff_points: [],
    decks: [
      {
        deck: 1,
        label: 'Tầng dưới',
        rows: 3,
        cols: 5,
        seats: [
          { code: 'A01', row: 1, col: 1, status: 'AVAILABLE', price: 200000 },
          { code: 'A02', row: 1, col: 3, status: 'AVAILABLE', price: 200000 },
          { code: 'A03', row: 2, col: 1, status: 'AVAILABLE', price: 200000 },
          { code: 'A04', row: 2, col: 2, status: 'AVAILABLE', price: 210000 },
          { code: 'A05', row: 2, col: 3, status: 'SOLD', price: 210000 },
        ],
      },
    ],
  }
  const before = JSON.stringify(detail)
  expect(busSeatOptions(detail, 2)).toMatchObject([{ seats: ['A03', 'A04'], total: 410000 }])
  expect(busSeatOptions(detail, 3)).toEqual([])
  expect(JSON.stringify(detail)).toBe(before)
})
test('Highlands comparison exposes base size prices without mutating cart', () => {
  const lines = [{ productId: 'p', size: 'M', options: ['ice-less'], quantity: 2, note: 'private' }]
  const result = highlandsContext(
    {
      id: 'p',
      name: 'Cà phê',
      available: true,
      category_id: 'c',
      description: '',
      image_url: '',
      price_from: 20000,
      sizes: [{ code: 'M', label: 'Vừa', price: 30000 }],
    },
    lines,
    1,
  )
  expect(result.sizes).toEqual([{ code: 'M', label: 'Vừa', basePrice: 30000 }])
  expect(JSON.stringify(result)).not.toContain('private')
  expect(lines[0]?.quantity).toBe(2)
})

test('Overlapping rejected groups do not hide later disjoint seat suggestions', () => {
  const detail: FutaDetail = {
    ...base,
    pickup_points: [],
    dropoff_points: [],
    decks: [
      {
        deck: 1,
        label: 'Tầng dưới',
        rows: 1,
        cols: 6,
        seats: Array.from({ length: 6 }, (_, i) => ({
          code: `A${i + 1}`,
          row: 1,
          col: i + 1,
          status: 'AVAILABLE',
          price: 200000,
        })),
      },
    ],
  }
  expect(busSeatOptions(detail, 2).map((option) => option.seats)).toEqual([
    ['A1', 'A2'],
    ['A3', 'A4'],
    ['A5', 'A6'],
  ])
})
test('Runtime parser permits typed partner context and rejects mixed presentation/selection', () => {
  const parse = (service: string, patch: object) =>
    parseUiAction({
      catalogVersion: 'mimi-sandbox-v1',
      actionId: 'a',
      service,
      expectedRevision: 1,
      patch,
    })
  expect(parse('bus', { partnerView: 'price', maxPrice: 300000 })).not.toBeNull()
  expect(parse('highlands', { lineIndex: 2, size: 'L' })).not.toBeNull()
  expect(parse('highlands', { unitIndex: 2, size: 'L' })).not.toBeNull()
  expect(parse('highlands', { lineIndex: 1, quantity: 20 })).not.toBeNull()
  expect(parse('highlands', { unitIndex: 400, size: 'L' })).not.toBeNull()
  expect(parse('highlands', { lineIndex: 1, quantity: 21 })).toBeNull()
  expect(parse('highlands', { unitIndex: 401, size: 'L' })).toBeNull()
  expect(parse('highlands', { unitIndex: 2, lineIndex: 1, size: 'L' })).toBeNull()
  expect(parse('highlands', { lineIndex: 0, size: 'L' })).toBeNull()
  expect(parse('bus', { partnerView: 'price', tripId: 'a' })).toBeNull()
  expect(parse('bus', { seatOptionIndex: 1, seats: ['A01'] })).toBeNull()
})

test('A numbered cup splits only one unit out of a multi-cup line', () => {
  const line = {
    productId: 'coffee',
    size: 'M',
    quantity: 3,
    options: ['ice-normal'],
    note: 'keep',
  }
  const replacement = { ...line, size: 'L', quantity: 1, options: ['ice-less'] }
  const updated = replaceFoodUnit([line], 2, replacement)!
  expect(updated).toEqual([{ ...line, quantity: 2 }, replacement])
  expect(updated.reduce((n, l) => n + l.quantity, 0)).toBe(3)
  expect(line.quantity).toBe(3)
  expect(numberedFoodLines(updated).map((l) => [l.firstUnit, l.lastUnit])).toEqual([
    [1, 2],
    [3, 3],
  ])
  expect(replaceFoodUnit([line], 4, replacement)).toBeNull()
})
