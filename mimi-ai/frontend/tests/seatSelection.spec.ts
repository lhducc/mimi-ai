import { test, expect } from '@playwright/test'
import { findAdjacentSeats, reservedSeats, seatRows } from '../src/features/cinema/seatSelection'

test('five seats stay adjacent, unreserved and near the middle', () => {
  const seats = findAdjacentSeats(5)
  expect(seats).toHaveLength(5)
  expect(seats.every((seat) => seat.startsWith('D'))).toBe(true)
  const positions = seats.map((seat) => Number(seat.slice(1)))
  expect(positions.at(-1)! - positions[0]!).toBe(4)
  expect(Math.abs((positions[0]! + positions.at(-1)!) / 2 - 5.5)).toBeLessThanOrEqual(0.5)
  expect(seats.every((seat) => !reservedSeats.has(seat))).toBe(true)
})
test('no results when a contiguous block is unavailable or the group size is invalid', () => {
  const all = new Set(
    seatRows.flatMap((row) => Array.from({ length: 10 }, (_, i) => `${row}${i + 1}`)),
  )
  expect(findAdjacentSeats(2, all)).toEqual([])
  expect(findAdjacentSeats(0)).toEqual([])
  expect(findAdjacentSeats(11)).toEqual([])
  expect(findAdjacentSeats(2.5)).toEqual([])
})
