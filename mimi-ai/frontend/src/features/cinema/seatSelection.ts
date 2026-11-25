export const seatRows = ['A', 'B', 'C', 'D', 'E', 'F']
export const reservedSeats = new Set([
  'B4',
  'B5',
  'B6',
  'C9',
  'D1',
  'D2',
  'E8',
  'E9',
  'F3',
  'F4',
  'F5',
])
export function findAdjacentSeats(
  count: number,
  reserved: ReadonlySet<string> = reservedSeats,
): string[] {
  if (!Number.isInteger(count) || count < 1 || count > 10) return []
  const candidates: { seats: string[]; score: number }[] = []
  for (let row = 0; row < seatRows.length; row++) {
    for (let start = 1; start <= 11 - count; start++) {
      const seats = Array.from({ length: count }, (_, i) => `${seatRows[row]}${start + i}`)
      if (seats.some((seat) => reserved.has(seat))) continue
      candidates.push({
        seats,
        score: Math.abs(row - 3) * 2 + Math.abs(start + (count - 1) / 2 - 5.5),
      })
    }
  }
  candidates.sort((a, b) => a.score - b.score)
  return candidates[0]?.seats ?? []
}
