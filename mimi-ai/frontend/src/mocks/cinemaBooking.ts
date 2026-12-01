import { movies } from '@/mocks/catalog'
import { day } from '@/shared/lib/bookingDate'
export { day, dateLabel } from '@/shared/lib/bookingDate'

// FE preview data. Replace this adapter when the partner sandboxes are available.
export const chains = ['Cinestar', 'CGV', 'Lotte Cinema'] as const
export const branches = [
  {
    id: 'cs-qt',
    chain: 'Cinestar',
    name: 'Cinestar Quốc Thanh',
    area: 'TP. Hồ Chí Minh',
    address: 'Nguyễn Trãi, Quận 1',
  },
  {
    id: 'cs-sv',
    chain: 'Cinestar',
    name: 'Cinestar Sinh Viên',
    area: 'TP. Hồ Chí Minh',
    address: 'Nhà văn hóa Sinh viên, Thủ Đức',
  },
  {
    id: 'cgv-su',
    chain: 'CGV',
    name: 'CGV Sư Vạn Hạnh',
    area: 'TP. Hồ Chí Minh',
    address: 'Vạn Hạnh Mall, Quận 10',
  },
  {
    id: 'cgv-cd',
    chain: 'CGV',
    name: 'CGV Crescent Mall',
    area: 'TP. Hồ Chí Minh',
    address: 'Crescent Mall, Quận 7',
  },
  {
    id: 'lotte-nt',
    chain: 'Lotte Cinema',
    name: 'Lotte Cinema Nam Sài Gòn',
    area: 'TP. Hồ Chí Minh',
    address: 'Lotte Mart, Quận 7',
  },
  {
    id: 'lotte-gv',
    chain: 'Lotte Cinema',
    name: 'Lotte Cinema Gò Vấp',
    area: 'TP. Hồ Chí Minh',
    address: 'Lotte Mart, Gò Vấp',
  },
] as const
export const filmCatalog = movies
export type FilmSession = {
  id: string
  time: string
  format: string
  language: string
  room: string
  soldOut: boolean
}
export function sessions(branchId: string, movieId: string, date: string): FilmSession[] {
  if (
    !branches.some((b) => b.id === branchId) ||
    !movies.some((m) => m.id === movieId) ||
    date < day() ||
    date > day(6)
  )
    return []
  if (movieId === 'deadpool' && branchId === 'cs-sv') return []
  return ['10:15', '14:30', '18:00', '20:30', '22:15'].map((time, i) => ({
    id: `${branchId}:${movieId}:${date}:${time}`,
    time,
    format: i === 2 ? '3D' : '2D',
    language: movieId === 'inside-out' && i < 2 ? 'Lồng tiếng' : 'Phụ đề',
    room: `Phòng ${(i % 2) + 1}`,
    soldOut: i === 0 || (date === day() && new Date(`${date}T${time}:00`).getTime() <= Date.now()),
  }))
}
export const seatKinds = [
  { id: 'standard', name: 'Thường', price: 65000 },
  { id: 'vip', name: 'VIP', price: 85000 },
  { id: 'couple', name: 'Ghế đôi', price: 160000 },
] as const
export function seatsFor(sessionId: string) {
  const salt = [...sessionId].reduce((n, c) => n + c.charCodeAt(0), 0)
  return ['A', 'B', 'C', 'D', 'E', 'F'].flatMap((row, index) =>
    Array.from({ length: index === 5 ? 5 : 10 }, (_, i) => ({
      id: `${row}${i + 1}`,
      row,
      kind: index === 5 ? 'couple' : index >= 2 ? 'vip' : 'standard',
      occupied: (salt + index * 10 + i) % 11 === 0 || (index === 1 && i === 3),
      capacity: index === 5 ? 2 : 1,
    })),
  )
}
export const concessions = [
  { id: 'popcorn', name: 'Bắp rang', detail: '1 bắp vừa', price: 55000, icon: 'bag' as const },
  { id: 'drink', name: 'Nước ngọt', detail: '1 ly vừa', price: 35000, icon: 'coffee' as const },
  {
    id: 'combo',
    name: 'Combo hai người',
    detail: '1 bắp lớn · 2 nước',
    price: 115000,
    icon: 'bag' as const,
  },
]
export type FilmStep =
  'branch' | 'movie' | 'time' | 'seat' | 'snacks' | 'review' | 'payment' | 'saved'
export type FilmDraft = {
  chain: string
  branchId: string
  movieId: string
  date: string
  sessionId: string
  seats: string[]
  snacks: Record<string, number>
  step: FilmStep
}
export const emptyFilmDraft = (): FilmDraft => ({
  chain: '',
  branchId: '',
  movieId: '',
  date: day(),
  sessionId: '',
  seats: [],
  snacks: {},
  step: 'branch',
})
export function cinemaTotals(draft: FilmDraft) {
  const layout = seatsFor(draft.sessionId)
  const selected = layout.filter((s) => draft.seats.includes(s.id))
  const tickets = selected.reduce((n, s) => n + seatKinds.find((k) => k.id === s.kind)!.price, 0)
  const food = concessions.reduce((n, s) => n + (draft.snacks[s.id] || 0) * s.price, 0)
  return {
    tickets,
    food,
    total: tickets + food,
    people: selected.reduce((n, s) => n + s.capacity, 0),
  }
}
