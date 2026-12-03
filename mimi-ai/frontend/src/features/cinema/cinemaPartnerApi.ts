import { posterFallback } from './posterFallback'

export type PartnerSlug = 'cinestar' | 'cgv' | 'lotte'
export type ChainName = 'Cinestar' | 'CGV' | 'Lotte Cinema'

export const CHAIN_TO_SLUG: Record<ChainName, PartnerSlug> = {
  Cinestar: 'cinestar',
  CGV: 'cgv',
  'Lotte Cinema': 'lotte',
}

export const SLUG_TO_CHAIN: Record<PartnerSlug, ChainName> = {
  cinestar: 'Cinestar',
  cgv: 'CGV',
  lotte: 'Lotte Cinema',
}

export type LiveBranch = {
  id: string
  rawId?: number
  partner?: PartnerSlug
  chain: ChainName
  name: string
  area: string
  address: string
}

export type LiveMovie = {
  id: string
  rawId?: number
  partner?: PartnerSlug
  title: string
  poster: string
  age: string
  duration: number
  genre: string
  language: string
  status: 'NOW_SHOWING' | 'COMING_SOON'
}

export type LiveSession = {
  id: string
  rawId?: number
  partner?: PartnerSlug
  movieRawId?: number
  date: string
  time: string
  format: string
  language: string
  room: string
  soldOut: boolean
  minPrice?: number
  available?: number
  capacity?: number
  endsAt?: string
}

export type LiveSeat = {
  id: string
  row: string
  number: number
  kind: 'standard' | 'vip' | 'couple'
  occupied: boolean
  capacity: number
  price: number
}

export type LiveConcession = {
  id: string
  name: string
  detail: string
  price: number
  icon: 'bag' | 'coffee'
}

type RawCinema = {
  id: number
  name: string
  address?: string | null
  city?: string | null
  active?: boolean
}

type RawMovie = {
  id: number
  title: string
  durationMinutes?: number | null
  ageRating?: string | null
  language?: string | null
  genres?: string | null
  posterUrl?: string | null
  status?: string | null
}

type RawShowtime = {
  id: number
  movieId: number
  hallName?: string | null
  hallType?: string | null
  startsAt: string
  endsAt?: string
  published?: boolean
  capacity?: number
  booked?: number
  held?: number
  minPrice?: number
}

type RawSeatResponse = {
  seats?: Array<{
    id: number
    row: string
    number: number
    type?: string
    state?: string
    price?: number
  }>
}

type RawConcession = {
  id: number
  name: string
  category?: string | null
  description?: string | null
  price: number
  available?: boolean
}


async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T | null> {
  if (signal?.aborted) return null
  if (typeof fetch !== 'function') return null
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5000)
  const onAbort = () => controller.abort()
  signal?.addEventListener('abort', onAbort, { once: true })
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    if (!res.ok) return null
    const contentType = res.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) return null
    return (await res.json()) as T
  } catch {
    return null
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}

function toVietnamDateParts(iso: string): { date: string; time: string } {
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return { date: '', time: '' }
  const vn = new Date(dt.getTime() + 7 * 60 * 60 * 1000)
  const y = vn.getUTCFullYear()
  const m = String(vn.getUTCMonth() + 1).padStart(2, '0')
  const d = String(vn.getUTCDate()).padStart(2, '0')
  const hh = String(vn.getUTCHours()).padStart(2, '0')
  const mm = String(vn.getUTCMinutes()).padStart(2, '0')
  return { date: `${y}-${m}-${d}`, time: `${hh}:${mm}` }
}

export function parsePartnerId(id: string): { partner: PartnerSlug; rawId: number } | null {
  const match = /^(cinestar|cgv|lotte):(\d+)$/.exec(id)
  if (!match) return null
  return { partner: match[1] as PartnerSlug, rawId: Number(match[2]) }
}

export async function fetchAllPartnerBranches(signal?: AbortSignal): Promise<Record<PartnerSlug, LiveBranch[] | null>> {
  const slugs: PartnerSlug[] = ['cinestar', 'cgv', 'lotte']
  const results = await Promise.all(
    slugs.map(async (slug) => {
      const data = await fetchJson<RawCinema[]>(`/partner-cinema/${slug}/cinemas`, signal)
      if (!Array.isArray(data) || data.length === 0) return [slug, null] as const
      const mapped: LiveBranch[] = data
        .filter((c) => c.active !== false)
        .map((c) => ({
          id: `${slug}:${c.id}`,
          rawId: c.id,
          partner: slug,
          chain: SLUG_TO_CHAIN[slug],
          name: c.name,
          area: c.city?.trim() || 'TP. Hồ Chí Minh',
          address: c.address?.trim() || c.city?.trim() || '',
        }))
      return [slug, mapped] as const
    }),
  )
  return Object.fromEntries(results) as Record<PartnerSlug, LiveBranch[] | null>
}

export async function fetchPartnerMovies(slug: PartnerSlug, signal?: AbortSignal): Promise<LiveMovie[] | null> {
  const data = await fetchJson<RawMovie[]>(`/partner-cinema/${slug}/movies`, signal)
  if (!Array.isArray(data) || data.length === 0) return null
  return data
    .filter((m) => m.status !== 'ARCHIVED')
    .map((m) => ({
      id: `${slug}:${m.id}`,
      rawId: m.id,
      partner: slug,
      title: m.title,
      // never borrow another movie's artwork: no poster → this movie's own title card
      poster: m.posterUrl?.trim() || posterFallback(m.title),
      age: m.ageRating && m.ageRating !== 'NA' ? m.ageRating : 'P',
      duration: m.durationMinutes && m.durationMinutes > 0 ? m.durationMinutes : 110,
      genre: m.genres?.trim() || 'Điện ảnh',
      language: m.language?.trim() || 'Phụ đề',
      status: m.status === 'COMING_SOON' ? 'COMING_SOON' : 'NOW_SHOWING',
    }))
}

export async function fetchPartnerShowtimes(
  slug: PartnerSlug,
  cinemaId: number,
  movieLanguageByRawId: Map<number, string>,
  signal?: AbortSignal,
): Promise<LiveSession[] | null> {
  const data = await fetchJson<RawShowtime[]>(
    `/partner-cinema/${slug}/showtimes?cinemaId=${cinemaId}`,
    signal,
  )
  if (!Array.isArray(data)) return null
  const nowMs = Date.now()
  return data
    .map((st) => {
      const { date, time } = toVietnamDateParts(st.startsAt)
      const cap = st.capacity ?? 0
      const taken = (st.booked ?? 0) + (st.held ?? 0)
      const started = new Date(st.startsAt).getTime() <= nowMs
      return {
        id: `${slug}:${st.id}`,
        rawId: st.id,
        partner: slug,
        movieRawId: st.movieId,
        date,
        time,
        format: st.hallType?.trim() || '2D',
        language: movieLanguageByRawId.get(st.movieId) || 'Phụ đề',
        room: st.hallName?.trim() || 'Phòng chiếu',
        soldOut: st.published === false || started || (cap > 0 && taken >= cap),
        minPrice: st.minPrice,
        available: typeof st.capacity === 'number' ? Math.max(0, cap - taken) : undefined,
        capacity: st.capacity,
        endsAt: st.endsAt,
      }
    })
    .filter((s) => s.date && s.time)
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
}

export async function fetchPartnerSeats(
  slug: PartnerSlug,
  showtimeId: number,
  signal?: AbortSignal,
): Promise<LiveSeat[] | null> {
  const data = await fetchJson<RawSeatResponse>(
    `/partner-cinema/${slug}/showtimes/${showtimeId}/seats`,
    signal,
  )
  if (!data || !Array.isArray(data.seats) || data.seats.length === 0) return null
  return data.seats.map((s) => {
    const rawType = (s.type || 'STANDARD').toUpperCase()
    const kind: LiveSeat['kind'] =
      rawType === 'COUPLE' ? 'couple' : rawType === 'VIP' ? 'vip' : 'standard'
    const fallbackPrice = kind === 'couple' ? 160000 : kind === 'vip' ? 95000 : 75000
    return {
      id: `${s.row}${s.number}`,
      row: s.row,
      number: s.number,
      kind,
      occupied: (s.state || 'AVAILABLE').toUpperCase() !== 'AVAILABLE',
      capacity: kind === 'couple' ? 2 : 1,
      price: typeof s.price === 'number' && s.price > 0 ? s.price : fallbackPrice,
    }
  })
}

export async function fetchPartnerConcessions(
  slug: PartnerSlug,
  signal?: AbortSignal,
): Promise<LiveConcession[] | null> {
  const data = await fetchJson<RawConcession[]>(`/partner-cinema/${slug}/concessions`, signal)
  if (!Array.isArray(data) || data.length === 0) return null
  return data
    .filter((c) => c.available !== false)
    .map((c) => ({
      id: `${slug}:${c.id}`,
      name: c.name,
      detail: c.description?.trim() || c.category?.trim() || '',
      price: c.price,
      icon: (c.category || '').toUpperCase().includes('DRINK') ? 'coffee' : 'bag',
    }))
}
