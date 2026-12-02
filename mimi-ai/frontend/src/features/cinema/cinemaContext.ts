import type { LiveSeat, LiveSession } from './cinemaPartnerApi'

export type CinemaLens = {
  view: 'schedule' | 'price' | 'availability' | 'adjacent' | 'endTime' | 'seats'
  afterTime?: string
  endBefore?: string
  partySize?: number
  focusDate?: string
  focusTime?: string
  comparisonScope?: 'day' | 'week'
}
export type SeatOption = { index: number; seats: string[]; reason: string }
export const lensViews = [
  'schedule',
  'price',
  'availability',
  'adjacent',
  'endTime',
  'seats',
] as const
export const clockPattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/

/** Single-capacity, adjacent seats only; no claim of a universally "best" view. */
export function seatOptions(layout: LiveSeat[], count: number): SeatOption[] {
  const rows = [...new Set(layout.map((s) => s.row))]
  const candidates: { seats: string[]; row: string; score: number }[] = []
  for (const [index, row] of rows.entries()) {
    const cells = layout.filter((s) => s.row === row).sort((a, b) => a.number - b.number)
    const center = ((cells[0]?.number ?? 0) + (cells.at(-1)?.number ?? 0)) / 2
    for (let at = 0; at <= cells.length - count; at++) {
      const group = cells.slice(at, at + count)
      if (
        group.some(
          (s, i) =>
            s.occupied || s.capacity !== 1 || (i > 0 && s.number !== group[i - 1]!.number + 1),
        )
      )
        continue
      candidates.push({
        row,
        seats: group.map((s) => s.id),
        score:
          Math.abs(index - (rows.length - 1) * 0.6) * 2 +
          Math.abs(group[0]!.number + (count - 1) / 2 - center),
      })
    }
  }
  candidates.sort((a, b) => a.score - b.score || a.seats.join().localeCompare(b.seats.join()))
  const chosen: typeof candidates = []
  for (const candidate of candidates) {
    if (chosen.some((option) => option.seats.some((s) => candidate.seats.includes(s)))) continue
    chosen.push(candidate)
    if (chosen.length === 3) break
  }
  return chosen.map((option, i) => ({
    index: i + 1,
    seats: option.seats,
    reason: `${count} ghế liền nhau · Hàng ${option.row}${i === 0 ? ' · Ưu tiên gần giữa phòng/hàng' : ''}`,
  }))
}

export function endLabel(session: LiveSession): string | null {
  if (!session.endsAt || !Number.isFinite(Date.parse(session.endsAt))) return null
  const date = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(session.endsAt))
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(session.endsAt))
  return date === session.date ? time : `${time} (${date.slice(8)}/${date.slice(5, 7)})`
}

export function compareSessions(
  sessions: LiveSession[],
  lens: CinemaLens,
  inventory: Record<string, LiveSeat[]>,
) {
  const items = sessions.map((session) => {
    const layout = inventory[session.id]
    const end = endLabel(session)
    const adjacency =
      layout && lens.partySize ? seatOptions(layout, lens.partySize).length > 0 : null
    const matches =
      !session.soldOut &&
      (!lens.afterTime || session.time >= lens.afterTime) &&
      (lens.comparisonScope === 'week' || !lens.focusDate || session.date === lens.focusDate) &&
      (!lens.endBefore || (!!end && !end.includes('(') && end <= lens.endBefore)) &&
      (lens.view !== 'adjacent' || adjacency === true)
    const known =
      lens.view === 'price'
        ? session.minPrice != null
        : lens.view === 'availability'
          ? session.available != null
          : lens.view === 'adjacent'
            ? adjacency !== null
            : lens.view === 'endTime'
              ? end !== null
              : true
    return {
      id: session.id,
      date: session.date,
      time: session.time,
      end,
      price: session.minPrice ?? null,
      available: session.available ?? null,
      capacity: session.capacity ?? null,
      adjacency,
      known,
      matches,
      recommended: false,
    }
  })
  const eligible = items.filter((s) => s.matches && s.known)
  if (lens.view === 'price' || lens.view === 'availability') {
    const values = eligible.map((s) => (lens.view === 'price' ? s.price! : s.available!))
    const best = lens.view === 'price' ? Math.min(...values) : Math.max(...values)
    for (const item of eligible)
      item.recommended = (lens.view === 'price' ? item.price : item.available) === best
  } else for (const item of eligible) item.recommended = true
  return items
}
