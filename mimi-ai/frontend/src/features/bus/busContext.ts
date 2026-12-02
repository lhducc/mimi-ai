import type { BusQuery, FutaDetail, FutaTrip } from './futaPartnerApi'

export type BusLens = {
  view: 'price' | 'duration' | 'arrival' | 'seats'
  departAfter?: string
  arriveBefore?: string
  maxPrice?: number
}
export type BusSeatOption = {
  index: number
  seats: string[]
  deck: number
  label: string
  total: number
}

// Suggestions describe actual coordinates. Never bridge an aisle/missing column.
export function busSeatOptions(detail: FutaDetail | null, count: number): BusSeatOption[] {
  if (!detail || !Number.isInteger(count) || count < 1 || count > 5) return []
  const candidates: {
    seats: string[]
    deck: number
    label: string
    total: number
    score: number
  }[] = []
  for (const deck of detail.decks) {
    const rows = new Map<number, typeof deck.seats>()
    for (const seat of deck.seats) {
      if (seat.status !== 'AVAILABLE') continue
      rows.set(seat.row, [...(rows.get(seat.row) ?? []), seat])
    }
    for (const [row, seats] of rows) {
      const ordered = [...seats].sort((a, b) => a.col - b.col)
      for (let i = 0; i + count <= ordered.length; i++) {
        const group = ordered.slice(i, i + count)
        if (group.some((s, j) => j > 0 && s.col !== group[j - 1]!.col + 1)) continue
        candidates.push({
          seats: group.map((s) => s.code),
          deck: deck.deck,
          label: deck.label,
          total: group.reduce((n, s) => n + s.price, 0),
          score: Math.abs(row - (deck.rows + 1) / 2),
        })
      }
    }
  }
  const selected: typeof candidates = []
  for (const candidate of candidates.sort(
    (a, b) => a.score - b.score || a.deck - b.deck || a.seats[0]!.localeCompare(b.seats[0]!),
  )) {
    if (selected.some((other) => candidate.seats.some((s) => other.seats.includes(s)))) continue
    selected.push(candidate)
    if (selected.length === 3) break
  }
  return selected.map(({ seats, deck, label, total }, i) => ({
    index: i + 1,
    seats,
    deck,
    label,
    total,
  }))
}

export function busContext(
  query: BusQuery,
  visible: FutaTrip[],
  detail: FutaDetail | null,
  lens: BusLens | null,
) {
  const scope = JSON.stringify([
    query,
    visible.map((t) => [t.id, t.price, t.seats_available]),
    detail?.id,
    detail?.decks.map((d) => d.seats.map((s) => [s.code, s.status, s.price])),
  ])
  if (!lens) return { view: 'clear', scope, trips: [], options: [] }
  const qualified = visible.filter((t) => {
    if (
      t.seats_available < query.count ||
      !Number.isFinite(Date.parse(t.depart_at)) ||
      !Number.isFinite(Date.parse(t.arrive_at))
    )
      return false
    if (lens.maxPrice !== undefined && t.price > lens.maxPrice) return false
    if (
      lens.departAfter &&
      Date.parse(t.depart_at) < Date.parse(`${query.date}T${lens.departAfter}:00+07:00`)
    )
      return false
    // Arrival limit refers to the departure calendar day. Overnight arrivals do not match.
    if (
      lens.arriveBefore &&
      Date.parse(t.arrive_at) > Date.parse(`${query.date}T${lens.arriveBefore}:00+07:00`)
    )
      return false
    return true
  })
  const metric = (t: FutaTrip) =>
    lens.view === 'duration'
      ? t.duration_minutes
      : lens.view === 'arrival'
        ? Date.parse(t.arrive_at)
        : t.price
  const best = Math.min(...qualified.map(metric))
  return {
    view: lens.view,
    scope,
    conditions: lens,
    count: query.count,
    trips: visible.map((t, i) => ({
      index: i + 1,
      id: t.id,
      price: t.price,
      durationMinutes: t.duration_minutes,
      departAt: t.depart_at,
      arriveAt: t.arrive_at,
      available: t.seats_available,
      matches: qualified.includes(t),
      recommended: qualified.includes(t) && metric(t) === best,
    })),
    options: lens.view === 'seats' ? busSeatOptions(detail, query.count) : [],
  }
}
