import { movies, showtimes, theaters } from './catalog'
import { findAdjacentSeats, reservedSeats, seatRows } from '@/features/cinema/seatSelection'

// Deterministic fixtures only, never live cinema availability.
export function cinemaSessions(movieId: string, theater: string) {
  if (!movies.some((movie) => movie.id === movieId) || !theaters.includes(theater)) return []
  if (movieId === 'deadpool' && theater === theaters[2]) return []
  return showtimes.map((time, index) => {
    const reserved = new Set(reservedSeats)
    const fullRows =
      index === 0 ? seatRows : index === 1 ? ['A', 'B', 'C'] : index === 3 ? ['A'] : []
    for (const row of fullRows) for (let seat = 1; seat <= 10; seat++) reserved.add(`${row}${seat}`)
    return { time, reserved, available: seatRows.length * 10 - reserved.size }
  })
}
export function adjacentSeatsForSession(
  movieId: string,
  theater: string,
  time: string,
  count: number,
) {
  const session = cinemaSessions(movieId, theater).find((session) => session.time === time)
  return session ? findAdjacentSeats(count, session.reserved) : []
}
