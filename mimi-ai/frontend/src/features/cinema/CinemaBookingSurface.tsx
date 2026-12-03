import { ScheduleNotice } from '@/shared/ui/ScheduleNotice'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useStoredState } from '@/shared/hooks/useStoredState'
import { useAiSurface } from '@/shared/hooks/useAiSurface'
import type { UiController, CinemaSearchResults } from '@/shared/lib/uiActions'
import type { DemoOrder } from '@/shared/types/services'
import { ServiceHeader } from '@/shared/ui/ServiceHeader'
import { BookingSteps } from '@/shared/ui/BookingSteps'
import { BookingOutcome } from '@/shared/ui/BookingOutcome'
import { Form, FieldError } from '@/shared/ui/Form'
import { Icon } from '@/shared/ui/Icon'
import { money } from '@/mocks/catalog'
import { compareSessions, seatOptions, type CinemaLens, type SeatOption } from './cinemaContext'
import { CinemaMoviePicker } from './CinemaMoviePicker'
import { CinemaHoldPanel, type CinemaHold } from './CinemaHoldPanel'
import {
  branches as mockBranches,
  chains,
  concessions as mockConcessions,
  dateLabel,
  day,
  emptyFilmDraft,
  filmCatalog as mockFilmCatalog,
  seatKinds as mockSeatKinds,
  seatsFor,
  sessions,
  type FilmDraft,
  type FilmStep,
} from '@/mocks/cinemaBooking'
import {
  CHAIN_TO_SLUG,
  fetchAllPartnerBranches,
  fetchPartnerConcessions,
  fetchPartnerMovies,
  fetchPartnerSeats,
  fetchPartnerShowtimes,
  parsePartnerId,
  type ChainName,
  type LiveBranch,
  type LiveConcession,
  type LiveMovie,
  type LiveSeat,
  type LiveSession,
  type PartnerSlug,
} from './cinemaPartnerApi'
import ui from '@/shared/ui/BookingFlow.module.css'
import styles from './CinemaBookingSurface.module.css'
import review from '@/shared/ui/BookingReview.module.css'

type Props = {
  profile: { name: string; phone: string; email: string }
  signedIn: boolean
  onLogin: () => void
  onSave: (order: DemoOrder) => void
  onTickets: () => void
  onBack: () => void
  aiController?: UiController
  onReadReview?: (text: string) => void
  onStepChange?: (step: string) => void
  headerAction?: ReactNode
  embedded?: boolean
  requestedMovieId?: string
}
type CinemaData = {
  branches: LiveBranch[]
  movies: Partial<Record<PartnerSlug, LiveMovie[]>>
  showtimes: Record<string, LiveSession[]>
  seats: Record<string, LiveSeat[]>
}
const order: FilmStep[] = ['branch', 'movie', 'time', 'seat', 'snacks', 'review']
const titles: Record<FilmStep, string> = {
  branch: 'Vé xem phim',
  movie: 'Chọn phim',
  time: 'Chọn suất chiếu',
  seat: 'Chọn ghế',
  snacks: 'Bắp & nước',
  review: 'Kiểm tra đặt vé',
  payment: 'Thanh toán',
  saved: 'Đã lưu lựa chọn',
}
export function CinemaBookingSurface({
  profile,
  signedIn,
  onLogin,
  onSave,
  onTickets,
  onBack,
  aiController,
  onReadReview,
  onStepChange,
  headerAction,
  embedded = false,
  requestedMovieId = '',
}: Props) {
  const [draft, setDraft] = useStoredState<FilmDraft>(
    'mimi.demo.cinemaFlow.v2',
    emptyFilmDraft(),
    (saved) => {
      // A completed result belongs to the wallet, not the next booking.
      if (saved.step === 'saved') saved = emptyFilmDraft()
      // Reloading never resumes a payment attempt automatically.
      if (saved.step === 'payment') saved = { ...saved, step: 'review' }
      if (!order.includes(saved.step) && saved.step !== 'payment' && saved.step !== 'saved')
        return emptyFilmDraft()
      if (saved.date < day())
        return { ...emptyFilmDraft(), chain: saved.chain, branchId: saved.branchId }
      if (mockFilmCatalog.some((m) => m.id === requestedMovieId))
        return {
          ...saved,
          movieId: requestedMovieId,
          sessionId: '',
          seats: [],
          step: saved.branchId ? 'time' : 'branch',
        }
      return saved
    },
  )
  useEffect(() => {
    onStepChange?.(draft.step)
  }, [draft.step, onStepChange])
  const [contact, setContact] = useStoredState('mimi.demo.cinemaContact.v2', {
    name: profile.name,
    phone: profile.phone,
    email: profile.email,
  })
  const [contextual, setContextual] = useState<{ scope: string; lens: CinemaLens } | null>(null)
  const [searchResults, setSearchResults] = useState<CinemaSearchResults | null>(null)
  const scopeFor = (value: FilmDraft) =>
    `${value.branchId}|${value.movieId}|${value.date}|${value.sessionId}`
  const activeLens = contextual?.scope === scopeFor(draft) ? contextual.lens : null
  const latestDraft = useRef(draft)
  useLayoutEffect(() => {
    latestDraft.current = draft
  }, [draft])
  const [cityFilter, setCityFilter] = useState('all')
  const [seatFilter, setSeatFilter] = useState('all')
  const [suggestion, setSuggestion] = useState<{
    sessionId: string
    seats: string[]
    reason: string
  } | null>(null)
  const [error, setError] = useState('')
  const [reservation, setReservation] = useState<CinemaHold | null>(null)
  const [reservationNow, setReservationNow] = useState(() => Date.now())
  useEffect(() => {
    if (reservation?.status !== 'PENDING_PAYMENT') return
    const timer = setInterval(() => setReservationNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [reservation?.status])
  const [partnerBranches, setPartnerBranches] = useState<Record<PartnerSlug, LiveBranch[] | null>>({
    cinestar: null,
    cgv: null,
    lotte: null,
  })
  const [partnerMovies, setPartnerMovies] = useState<Partial<Record<PartnerSlug, LiveMovie[]>>>({})
  const [partnerConcessions, setPartnerConcessions] = useState<
    Partial<Record<PartnerSlug, LiveConcession[]>>
  >({})
  const [branchShowtimes, setBranchShowtimes] = useState<Record<string, LiveSession[]>>({})
  const [liveSeatMap, setLiveSeatMap] = useState<Record<string, LiveSeat[]>>({})

  useEffect(() => {
    const controller = new AbortController()
    void fetchAllPartnerBranches(controller.signal).then((res) => {
      if (!controller.signal.aborted) setPartnerBranches(res)
    })
    return () => controller.abort()
  }, [])

  const activePartner: PartnerSlug | null = useMemo(() => {
    const fromBranch = parsePartnerId(draft.branchId)?.partner
    if (fromBranch) return fromBranch
    if (draft.chain && draft.chain in CHAIN_TO_SLUG) {
      return CHAIN_TO_SLUG[draft.chain as ChainName]
    }
    return null
  }, [draft.branchId, draft.chain])

  useEffect(() => {
    if (!activePartner) return
    const controller = new AbortController()
    if (!partnerMovies[activePartner]) {
      void fetchPartnerMovies(activePartner, controller.signal).then((items) => {
        if (!controller.signal.aborted && items) {
          setPartnerMovies((prev) => ({ ...prev, [activePartner]: items }))
        }
      })
    }
    if (!partnerConcessions[activePartner]) {
      void fetchPartnerConcessions(activePartner, controller.signal).then((items) => {
        if (!controller.signal.aborted && items) {
          setPartnerConcessions((prev) => ({ ...prev, [activePartner]: items }))
        }
      })
    }
    return () => controller.abort()
  }, [activePartner, partnerMovies, partnerConcessions])

  const branches: LiveBranch[] = useMemo(() => {
    const fallbackByChain = (chain: ChainName): LiveBranch[] =>
      mockBranches
        .filter((b) => b.chain === chain)
        .map((b) => ({ id: b.id, chain: b.chain, name: b.name, area: b.area, address: b.address }))
    return [
      ...(partnerBranches.cinestar ?? fallbackByChain('Cinestar')),
      ...(partnerBranches.cgv ?? fallbackByChain('CGV')),
      ...(partnerBranches.lotte ?? fallbackByChain('Lotte Cinema')),
    ]
  }, [partnerBranches])

  const fallbackMoviesMapped: LiveMovie[] = useMemo(
    () =>
      mockFilmCatalog.map((m) => ({
        id: m.id,
        title: m.title,
        poster: m.poster,
        age: m.age,
        duration: m.duration,
        genre: m.genre,
        language: 'Phụ đề',
        status: 'NOW_SHOWING' as const,
      })),
    [],
  )

  const activeMovies: LiveMovie[] = useMemo(() => {
    if (activePartner && partnerMovies[activePartner]?.length) {
      return partnerMovies[activePartner]!
    }
    return parsePartnerId(draft.branchId) ? [] : fallbackMoviesMapped
  }, [activePartner, partnerMovies, fallbackMoviesMapped, draft.branchId])

  const activeConcessions: LiveConcession[] = useMemo(() => {
    if (activePartner && partnerConcessions[activePartner]?.length) {
      return partnerConcessions[activePartner]!
    }
    if (parsePartnerId(draft.branchId)) return []
    return mockConcessions.map((c) => ({
      id: c.id,
      name: c.name,
      detail: c.detail,
      price: c.price,
      icon: c.icon,
    }))
  }, [activePartner, partnerConcessions, draft.branchId])

  const branch = branches.find((b) => b.id === draft.branchId)

  useEffect(() => {
    if (!branch?.partner || !branch.rawId) return
    if (branchShowtimes[branch.id]) return
    const controller = new AbortController()
    const langMap = new Map<number, string>()
    for (const m of partnerMovies[branch.partner] ?? []) {
      if (m.rawId) langMap.set(m.rawId, m.language)
    }
    void fetchPartnerShowtimes(branch.partner, branch.rawId, langMap, controller.signal).then(
      (items) => {
        if (!controller.signal.aborted && items) {
          setBranchShowtimes((prev) => ({ ...prev, [branch.id]: items }))
        }
      },
    )
    return () => controller.abort()
  }, [branch, branchShowtimes, partnerMovies])

  const heading = useRef<HTMLHeadingElement>(null)
  const submitted = useRef(false)
  const previous = useRef(draft.step)
  useEffect(() => {
    if (previous.current !== draft.step) {
      heading.current?.focus({ preventScroll: true })
      let node = heading.current?.parentElement
      while (node) {
        if (['auto', 'scroll'].includes(getComputedStyle(node).overflowY)) {
          node.scrollTop = 0
          break
        }
        node = node.parentElement
      }
    }
    previous.current = draft.step
  }, [draft.step])
  const movie = activeMovies.find((m) => m.id === draft.movieId)
  const liveBranchShows = branch?.id ? branchShowtimes[branch.id] : undefined
  const pickerMovies = useMemo(() => {
    if (!liveBranchShows?.length) return activeMovies
    const ids = new Set(liveBranchShows.map((session) => session.movieRawId))
    return [...activeMovies].sort(
      (a, b) => Number(!a.rawId || !ids.has(a.rawId)) - Number(!b.rawId || !ids.has(b.rawId)),
    )
  }, [activeMovies, liveBranchShows])

  const showsFor = (
    branchId: string,
    movieId: string,
    date: string,
    cachedShows = branchShowtimes,
  ): LiveSession[] => {
    const parsedBranch = parsePartnerId(branchId)
    const parsedMovie = parsePartnerId(movieId)
    const cached = cachedShows[branchId]
    if (parsedBranch || parsedMovie) {
      if (!parsedBranch || !parsedMovie || parsedBranch.partner !== parsedMovie.partner) return []
      return (cached ?? []).filter((s) => s.movieRawId === parsedMovie.rawId && s.date === date)
    }
    return sessions(branchId, movieId, date).map((s) => ({ ...s, date }))
  }

  const shows = showsFor(draft.branchId, draft.movieId, draft.date)
  const show = shows.find((s) => s.id === draft.sessionId)

  useEffect(() => {
    const parsed = parsePartnerId(draft.sessionId)
    if (!parsed || liveSeatMap[draft.sessionId]) return
    const controller = new AbortController()
    void fetchPartnerSeats(parsed.partner, parsed.rawId, controller.signal).then((items) => {
      if (!controller.signal.aborted && items) {
        setLiveSeatMap((prev) => ({ ...prev, [draft.sessionId]: items }))
      }
    })
    return () => controller.abort()
  }, [draft.sessionId, liveSeatMap])

  const layoutFor = (sessionId: string, cachedSeats = liveSeatMap): LiveSeat[] => {
    if (cachedSeats[sessionId]) return cachedSeats[sessionId]!
    if (parsePartnerId(sessionId)) return []
    return seatsFor(sessionId).map((s) => {
      const kind = s.kind as LiveSeat['kind']
      return {
        id: s.id,
        row: s.row,
        number: Number(s.id.slice(1)),
        kind,
        occupied: s.occupied,
        capacity: s.capacity,
        price: mockSeatKinds.find((k) => k.id === kind)?.price ?? 65000,
      }
    })
  }

  const layout = layoutFor(draft.sessionId)
  const activeSeatKinds = useMemo(() => {
    const kindLabels: Array<{ id: LiveSeat['kind']; name: string; fallback: number }> = [
      { id: 'standard', name: 'Thường', fallback: 65000 },
      { id: 'vip', name: 'VIP', fallback: 85000 },
      { id: 'couple', name: 'Ghế đôi', fallback: 160000 },
    ]
    return kindLabels
      .filter((k) => layout.some((s) => s.kind === k.id))
      .map((k) => ({
        id: k.id,
        name: k.name,
        price: layout.find((s) => s.kind === k.id)?.price ?? k.fallback,
      }))
  }, [layout])

  const seatRows = useMemo(() => {
    const unique = Array.from(new Set(layout.map((s) => s.row)))
    return unique.length ? unique : ['A', 'B', 'C', 'D', 'E', 'F']
  }, [layout])

  const maxSeatCols = useMemo(() => {
    let max = 10
    for (const row of seatRows) {
      const rowSpan = layout
        .filter((s) => s.row === row)
        .reduce((sum, s) => sum + (s.kind === 'couple' ? 2 : 1), 0)
      if (rowSpan > max) max = rowSpan
    }
    return max
  }, [layout, seatRows])

  const totals = useMemo(() => {
    const selected = layout.filter((s) => draft.seats.includes(s.id))
    const tickets = selected.reduce((n, s) => n + s.price, 0)
    const food = activeConcessions.reduce((n, c) => n + (draft.snacks[c.id] || 0) * c.price, 0)
    return {
      tickets,
      food,
      total: tickets + food,
      people: selected.reduce((n, s) => n + s.capacity, 0),
    }
  }, [layout, draft.seats, draft.snacks, activeConcessions])

  const chainBranches = useMemo(
    () => branches.filter((b) => b.chain === draft.chain),
    [branches, draft.chain],
  )
  const branchCities = useMemo(
    () => Array.from(new Set(chainBranches.map((b) => b.area).filter(Boolean))),
    [chainBranches],
  )
  const visibleBranches = useMemo(
    () =>
      cityFilter === 'all' || !branchCities.includes(cityFilter)
        ? chainBranches
        : chainBranches.filter((b) => b.area === cityFilter),
    [chainBranches, branchCities, cityFilter],
  )

  const visibleSuggestion =
    suggestion?.sessionId === draft.sessionId && !draft.seats.length ? suggestion : null
  const index = Math.max(0, order.indexOf(draft.step))
  const patch = (next: Partial<FilmDraft>) => {
    setError('')
    const value = { ...draft, ...next }
    if (
      activeLens &&
      activeLens.view !== 'seats' &&
      value.branchId === draft.branchId &&
      value.movieId === draft.movieId
    ) {
      const lens =
        next.date !== undefined &&
        (value.date !== draft.date ||
          activeLens.comparisonScope === 'week' ||
          activeLens.focusDate !== value.date)
          ? {
              ...activeLens,
              comparisonScope: 'day' as const,
              focusDate: value.date,
              focusTime: undefined,
            }
          : activeLens
      setContextual({ scope: scopeFor(value), lens })
    }
    latestDraft.current = value
    setDraft(value)
  }
  function go(step: FilmStep) {
    patch({ step })
  }
  function back() {
    if (searchResults) {
      setSearchResults(null)
      return
    }
    if (draft.step === 'branch' || draft.step === 'saved') {
      onBack()
      return
    }
    if (draft.step === 'payment') {
      go('review')
      return
    }
    go(order[Math.max(0, index - 1)]!)
  }
  function validSeats(value: FilmDraft, data?: CinemaData) {
    const session = showsFor(value.branchId, value.movieId, value.date, data?.showtimes).find(
      (s) => s.id === value.sessionId,
    )
    const inventory = layoutFor(value.sessionId, data?.seats)
    return (
      !!session &&
      !session.soldOut &&
      value.seats.length > 0 &&
      value.seats.length <= 8 &&
      new Set(value.seats).size === value.seats.length &&
      value.seats.every((id) => inventory.some((s) => s.id === id && !s.occupied))
    )
  }
  function moviesFor(value: FilmDraft, data: CinemaData) {
    const slug = parsePartnerId(value.branchId)?.partner ?? CHAIN_TO_SLUG[value.chain as ChainName]
    if (!slug) return []
    return (
      (slug && data.movies[slug]) || (parsePartnerId(value.branchId) ? [] : fallbackMoviesMapped)
    )
  }
  function stateFor(
    value: FilmDraft,
    proposed: typeof suggestion = suggestion,
    data: CinemaData = {
      branches,
      movies: partnerMovies,
      showtimes: branchShowtimes,
      seats: liveSeatMap,
    },
    lens: CinemaLens | null = activeLens,
  ) {
    const activeBranch = data.branches.find((b) => b.id === value.branchId)
    const activeShows = showsFor(value.branchId, value.movieId, value.date, data.showtimes)
    const selectedSession = activeShows.find((session) => session.id === value.sessionId)
    const inventory = layoutFor(value.sessionId, data.seats)
    const movies = moviesFor(value, data)
    return {
      chain: value.chain,
      branchId: value.branchId,
      theater: activeBranch?.name ?? null,
      movieId: value.movieId || null,
      date: value.date,
      time: selectedSession?.time ?? null,
      scheduleWindow: selectedSession
        ? {
            at: `${value.date}T${selectedSession.time}:00+07:00`,
            endAt: selectedSession.endsAt,
          }
        : undefined,
      sessionId: value.sessionId,
      seats: value.seats,
      selectedSeatDetails: inventory
        .filter((seat) => value.seats.includes(seat.id))
        .map(({ id, kind, capacity }) => ({ id, kind, capacity })),
      suggestedSeats:
        proposed?.sessionId === value.sessionId && !value.seats.length ? proposed.seats : [],
      seatInventory:
        value.sessionId && inventory.length
          ? {
              available: inventory.filter((s) => !s.occupied).map((s) => s.id),
              rows: Array.from(new Set(inventory.map((s) => s.row))),
              coupleRows: Array.from(
                new Set(inventory.filter((s) => s.kind === 'couple').map((s) => s.row)),
              ),
              screenAt: inventory[0]?.row ?? 'A',
            }
          : null,
      step: value.step,
      cinemaContext: lens ? contextFor(value, lens, data) : null,
      cinemaSearch: searchResults,
      reservation:
        reservation && `cinestar:${reservation.showtimeId}` === value.sessionId
          ? {
              status:
                reservation.status === 'PENDING_PAYMENT' &&
                Date.parse(reservation.holdExpiresAt) <= reservationNow
                  ? 'EXPIRED'
                  : reservation.status,
              reference: reservation.reference,
              expiresAt: reservation.holdExpiresAt,
              seats: reservation.seats.map((seat) => seat.label),
            }
          : null,
      availableBranches: data.branches.map((b) => ({ id: b.id, name: b.name, chain: b.chain })),
      availableMovies: movies.map((m) => ({ id: m.id, title: m.title, status: m.status })),
      sessions: activeShows,
      showtimeCalendar: value.branchId
        ? movies.map((movie) => ({
            movieId: movie.id,
            days: Array.from({ length: 7 }, (_, offset) => {
              const date = day(offset)
              return {
                date,
                times: showsFor(value.branchId, movie.id, date, data.showtimes)
                  .filter((session) => !session.soldOut)
                  .map((session) => session.time),
              }
            }),
          }))
        : [],
    }
  }
  function contextFor(
    value: FilmDraft,
    lens: CinemaLens,
    data: CinemaData = {
      branches,
      movies: partnerMovies,
      showtimes: branchShowtimes,
      seats: liveSeatMap,
    },
  ) {
    const candidates = Array.from({ length: 7 }, (_, i) => day(i)).flatMap((date) =>
      showsFor(value.branchId, value.movieId, date, data.showtimes),
    )
    const compared = compareSessions(candidates, lens, data.seats)
    const options =
      lens.view === 'seats' && lens.partySize
        ? seatOptions(
            layoutFor(value.sessionId, data.seats),
            lens.partySize,
            lens.seatPreference,
            lens,
          )
        : []
    return {
      ...lens,
      sessions: compared,
      options,
      selectedDate: value.date,
      selectedSessionId: value.sessionId,
      scope: scopeFor(value),
      reservationChecked: false,
    }
  }
  const comparison = activeLens ? contextFor(draft, activeLens) : null
  const comparisonDate = activeLens?.focusDate ?? draft.date
  const weeklyComparison = activeLens?.comparisonScope === 'week'
  const displayedShows = weeklyComparison
    ? Array.from({ length: 7 }, (_, i) => day(i)).flatMap((date) =>
        showsFor(draft.branchId, draft.movieId, date).filter((session) =>
          comparison?.sessions.some((s) => s.id === session.id && s.recommended),
        ),
      )
    : showsFor(draft.branchId, draft.movieId, comparisonDate)
  const options = comparison?.options ?? []
  const optionForSeat = (id: string) => options.find((option) => option.seats.includes(id))
  function chooseOption(option: SeatOption) {
    if (!validSeats({ ...draft, seats: option.seats })) return
    setSuggestion(null)
    setContextual(null)
    patch({ seats: option.seats })
  }
  useAiSurface(
    aiController,
    'cinema',
    stateFor(draft),
    async (incoming, isCurrent = () => true) => {
      const signal = AbortSignal.timeout(6000)
      if (draft.step === 'payment' || draft.step === 'saved')
        return { ok: false, error: 'TASK_NOT_EDITABLE' }
      if (incoming.cinemaSearch) {
        const fetched = await fetchAllPartnerBranches(signal)
        if (!isCurrent()) return { ok: false, error: 'STALE_ACTION' }
        setPartnerBranches((previous) => ({
          cinestar: fetched.cinestar ?? previous.cinestar,
          cgv: fetched.cgv ?? previous.cgv,
          lotte: fetched.lotte ?? previous.lotte,
        }))
        setSearchResults(incoming.cinemaSearch)
        return { ok: true, state: { ...stateFor(draft), cinemaSearch: incoming.cinemaSearch } }
      }
      let next = { ...draft }
      let nextLens = activeLens
      let data: CinemaData = {
        branches,
        movies: partnerMovies,
        showtimes: branchShowtimes,
        seats: liveSeatMap,
      }
      let fetchedBranches: typeof partnerBranches | undefined
      // Resolve a single spoken request against the requested partner, not the
      // previously rendered chain. Never commit a half-applied draft while loading.
      if (incoming.theater && !data.branches.some((b) => b.name === incoming.theater)) {
        const fetched = await fetchAllPartnerBranches(signal)
        fetchedBranches = fetched
        const loaded = Object.values(fetched).flatMap((items) => items ?? [])
        data = {
          ...data,
          branches: [
            ...loaded,
            ...branches.filter((b) => !loaded.some((item) => item.id === b.id)),
          ],
        }
      }
      if (incoming.theater) {
        const selected = data.branches.find((b) => b.name === incoming.theater)
        if (!selected) return { ok: false, error: 'UNKNOWN_THEATER' }
        if (selected.id !== next.branchId)
          next = {
            ...next,
            branchId: selected.id,
            chain: selected.chain,
            sessionId: '',
            seats: [],
            snacks: {},
            step: 'movie',
          }
      }
      const parsedBranch = parsePartnerId(next.branchId)
      if (
        parsedBranch &&
        (incoming.theater ||
          incoming.movieId ||
          incoming.time ||
          incoming.seats ||
          incoming.suggestedSeats ||
          incoming.contextView)
      ) {
        const [movies, shows] = await Promise.all([
          data.movies[parsedBranch.partner] ?? fetchPartnerMovies(parsedBranch.partner, signal),
          data.showtimes[next.branchId] ??
            fetchPartnerShowtimes(parsedBranch.partner, parsedBranch.rawId, new Map(), signal),
        ])
        if (!movies || !shows) return { ok: false, error: 'PARTNER_UNAVAILABLE' }
        data = {
          ...data,
          movies: { ...data.movies, [parsedBranch.partner]: movies },
          showtimes: { ...data.showtimes, [next.branchId]: shows },
        }
      }
      if (incoming.movieId) {
        if (!moviesFor(next, data).some((m) => m.id === incoming.movieId))
          return { ok: false, error: 'UNKNOWN_MOVIE' }
        if (incoming.movieId !== next.movieId)
          next = {
            ...next,
            movieId: incoming.movieId,
            sessionId: '',
            seats: [],
            step: next.branchId ? 'time' : 'branch',
          }
      }
      // Mutating a known selection must leave its picker, even when the ID is
      // unchanged or the model also sends the stale default "theaters" step.
      if (
        incoming.theater &&
        next.movieId &&
        !moviesFor(next, data).some((m) => m.id === next.movieId)
      ) {
        next = { ...next, movieId: '', sessionId: '', seats: [], snacks: {} }
      }
      if (incoming.date && incoming.date !== next.date) {
        if (!Array.from({ length: 7 }, (_, i) => day(i)).includes(incoming.date))
          return { ok: false, error: 'INVALID_CINEMA_DATE' }
        next = { ...next, date: incoming.date, sessionId: '', seats: [], step: 'time' }
      }
      if (incoming.time) {
        const selected = showsFor(next.branchId, next.movieId, next.date, data.showtimes).find(
          (s) => s.time === incoming.time && !s.soldOut,
        )
        if (!selected) return { ok: false, error: 'SHOWTIME_UNAVAILABLE' }
        if (next.sessionId !== selected.id)
          next = { ...next, sessionId: selected.id, seats: [], step: 'seat' }
      }
      if (scopeFor(next) !== scopeFor(draft)) nextLens = null
      if (incoming.contextView === 'clear') nextLens = null
      else if (incoming.contextView) {
        if (!next.branchId || !next.movieId) return { ok: false, error: 'SELECT_MOVIE_FIRST' }
        if (
          incoming.focusDate &&
          !Array.from({ length: 7 }, (_, i) => day(i)).includes(incoming.focusDate)
        )
          return { ok: false, error: 'INVALID_CINEMA_DATE' }
        nextLens = {
          view: incoming.contextView as CinemaLens['view'],
          comparisonScope: incoming.comparisonScope,
          afterTime: incoming.afterTime,
          endBefore: incoming.endBefore,
          focusDate: incoming.comparisonScope === 'week' ? undefined : incoming.focusDate,
          focusTime: incoming.comparisonScope === 'week' ? undefined : incoming.focusTime,
          partySize: incoming.partySize,
          seatPreference: incoming.seatPreference,
          seatKind: incoming.seatKind,
          seatSide: incoming.seatSide,
        }
        // Presentation opens the relevant comparison; it never selects a date or session.
        if ((nextLens.view === 'seats' || nextLens.view === 'adjacent') && !nextLens.partySize)
          return { ok: false, error: 'PARTY_SIZE_REQUIRED' }
        next.step = nextLens.view === 'seats' ? 'seat' : 'time'
        if (nextLens.view === 'seats' && !next.sessionId)
          return { ok: false, error: 'SELECT_SHOWTIME_FIRST' }
        if (nextLens.view === 'adjacent') {
          const date = nextLens.focusDate ?? next.date
          const candidates = showsFor(next.branchId, next.movieId, date, data.showtimes).filter(
            (s) => !s.soldOut,
          )
          // Bound on-demand availability reads; unknown inventories stay unknown.
          for (let offset = 0; offset < Math.min(candidates.length, 20); offset += 4) {
            await Promise.all(
              candidates.slice(offset, offset + 4).map(async (session) => {
                const id = parsePartnerId(session.id)
                if (!id || data.seats[session.id]) return
                const seats = await fetchPartnerSeats(id.partner, id.rawId, signal)
                if (seats) data.seats = { ...data.seats, [session.id]: seats }
              }),
            )
          }
        }
        if (
          nextLens.focusTime &&
          !showsFor(
            next.branchId,
            next.movieId,
            nextLens.focusDate ?? next.date,
            data.showtimes,
          ).some((s) => s.time === nextLens!.focusTime)
        )
          return { ok: false, error: 'UNKNOWN_SHOWTIME' }
      }
      const parsedSession = parsePartnerId(next.sessionId)
      if (parsedSession && !data.seats[next.sessionId]) {
        const seats = await fetchPartnerSeats(parsedSession.partner, parsedSession.rawId, signal)
        if (!seats) return { ok: false, error: 'PARTNER_UNAVAILABLE' }
        data = { ...data, seats: { ...data.seats, [next.sessionId]: seats } }
      }
      if (incoming.optionIndex !== undefined) {
        const option =
          nextLens?.view === 'seats'
            ? contextFor(next, nextLens, data).options.find(
                (item) => item.index === incoming.optionIndex,
              )
            : undefined
        if (!option) return { ok: false, error: 'STALE_SEAT_OPTION' }
        next.seats = option.seats
        nextLens = null
      }
      if (incoming.seats) next = { ...next, seats: incoming.seats }
      if (incoming.suggestedSeats) {
        if (
          !incoming.suggestionReason ||
          !validSeats({ ...next, seats: incoming.suggestedSeats }, data)
        )
          return { ok: false, error: 'SEAT_UNAVAILABLE' }
      }
      if (incoming.step) {
        const steps: Record<string, FilmStep> = {
          theaters: 'branch',
          movies: 'movie',
          times: 'time',
          seats: 'seat',
          review: 'review',
        }
        const step = steps[incoming.step]
        if (!step) return { ok: false, error: 'INVALID_UI_STEP' }
        next.step = step
      }
      if (!incoming.contextView && (incoming.theater || incoming.movieId || incoming.time)) {
        const order: FilmStep[] = ['branch', 'movie', 'time', 'seat', 'snacks', 'review']
        const minimum: FilmStep = incoming.time ? 'seat' : next.movieId ? 'time' : 'movie'
        if (order.indexOf(next.step) < order.indexOf(minimum)) next.step = minimum
      }
      if ((next.step === 'seat' || next.step === 'review') && !next.sessionId)
        return { ok: false, error: 'SELECT_SHOWTIME_FIRST' }
      if (
        (incoming.seats?.length || incoming.optionIndex || next.step === 'review') &&
        !validSeats(next, data)
      )
        return { ok: false, error: 'SEAT_UNAVAILABLE' }
      if (!isCurrent() || latestDraft.current !== draft)
        return { ok: false, error: 'STALE_UI_CONTEXT' }
      if (fetchedBranches) {
        const resolved = fetchedBranches
        setPartnerBranches((prev) => ({
          cinestar: resolved.cinestar ?? prev.cinestar,
          cgv: resolved.cgv ?? prev.cgv,
          lotte: resolved.lotte ?? prev.lotte,
        }))
      }
      if (data.movies !== partnerMovies) setPartnerMovies((prev) => ({ ...prev, ...data.movies }))
      if (data.showtimes !== branchShowtimes)
        setBranchShowtimes((prev) => ({ ...prev, ...data.showtimes }))
      if (data.seats !== liveSeatMap) setLiveSeatMap((prev) => ({ ...prev, ...data.seats }))
      if (incoming.seats || incoming.suggestedSeats) nextLens = null
      setContextual(nextLens ? { scope: scopeFor(next), lens: nextLens } : null)
      if (incoming.suggestedSeats)
        setSuggestion({
          sessionId: next.sessionId,
          seats: incoming.suggestedSeats,
          reason: incoming.suggestionReason!,
        })
      else if (incoming.seats) setSuggestion(null)
      latestDraft.current = next
      const remainingSearch = incoming.theater || incoming.movieId || incoming.time || incoming.step ? null : searchResults
      setSearchResults(remainingSearch)
      setDraft(next)
      return {
        ok: true,
        state: { ...stateFor(
          next,
          incoming.suggestedSeats
            ? {
                sessionId: next.sessionId,
                seats: incoming.suggestedSeats,
                reason: incoming.suggestionReason!,
              }
            : incoming.seats
              ? null
              : suggestion,
          data,
          nextLens,
        ), cinemaSearch: remainingSearch },
      }
    },
  )
  function toggleSeat(id: string) {
    setContextual(null)
    setSuggestion(null)
    if (draft.seats.includes(id)) patch({ seats: draft.seats.filter((s) => s !== id) })
    else if (draft.seats.length < 8) patch({ seats: [...draft.seats, id] })
    else setError('Mỗi lần đặt tối đa 8 đơn vị ghế.')
  }
  function save() {
    if (submitted.current) return
    if (!validSeats(draft) || !branch || !movie || !show) {
      setError('Suất hoặc ghế không còn phù hợp. Bạn chọn lại nhé.')
      return
    }
    submitted.current = true
    onSave({
      id: `MIMI-FILM-${crypto.randomUUID().slice(0, 8)}`,
      kind: 'cinema',
      title: movie.title,
      detail: `${branch.name} · ${dateLabel(draft.date)} ${show.time} · ${show.format} · Ghế ${draft.seats.join(', ')}${totals.food ? ` · Bắp nước ${money(totals.food)}` : ''}`,
      amount: totals.total,
      contact: `${contact.name} · ${contact.phone} · ${contact.email}`,
      location: `${branch.name} · ${branch.address}`,
      createdAt: new Date().toISOString(),
      scheduledAt: new Date(`${draft.date}T${show.time}:00+07:00`).toISOString(),
      status: 'saved',
    })
    go('saved')
  }
  return (
    <section className={ui.flow} aria-label="Đặt vé phim" data-film-step={draft.step}>
      <ScheduleNotice
        at={show ? `${draft.date}T${show.time}:00+07:00` : undefined}
        endAt={
          show?.endsAt ??
          (show && movie
            ? new Date(
                new Date(`${draft.date}T${show.time}:00+07:00`).getTime() + movie.duration * 60000,
              ).toISOString()
            : undefined)
        }
      />
      <ServiceHeader
        title={searchResults ? 'Tìm rạp theo phim' : titles[draft.step]}
        level={embedded ? 2 : 1}
        action={headerAction}
        headingRef={heading}
        onBack={back}
        backLabel={
          draft.step === 'branch' || draft.step === 'saved'
            ? embedded
              ? 'Về danh sách dịch vụ'
              : 'Về trang chủ'
            : 'Quay lại bước trước'
        }
      />
      {searchResults && (
        <section className={ui.panel} aria-label="Rạp có suất chiếu phù hợp">
          <div className={ui.spread}>
            <h2>{searchResults.movie}</h2>
            <button className={styles.closeSearch} aria-label="Đóng kết quả" onClick={() => setSearchResults(null)}>Đóng</button>
          </div>
          <p>Suất ngày {dateLabel(searchResults.date)}</p>
          {!searchResults.complete && <p role="status">Một số rạp chưa trả dữ liệu. Dưới đây là các suất đã kiểm tra được.</p>}
          {!searchResults.matches.length && <p>Chưa tìm thấy suất phù hợp trong dữ liệu đã kiểm tra.</p>}
          <div className={styles.branches}>
            {Array.from(new Set(searchResults.matches.map((s) => s.branchId))).map((id) => {
              const matches = searchResults.matches.filter((s) => s.branchId === id)
              const first = matches[0]!
              return <button key={id} className={`${ui.choice} ${styles.searchBranch}`} onClick={() => {
                const selected = branches.find((b) => b.id === id)
                if (!selected) return
                patch({ branchId: id, chain: selected.chain, movieId: first.movieId,
                  date: searchResults.date, sessionId: '', seats: [], snacks: {}, step: 'time' })
                setSearchResults(null)
              }}>
                <strong>{first.theater}</strong>
                <span>{matches.map((s) => s.time).join(' · ')}</span>
                <span>Xem suất <Icon name="arrowRight" size={16} /></span>
              </button>
            })}
          </div>
        </section>
      )}
      <div className={styles.bookingContent} hidden={!!searchResults}>
      {!['payment', 'saved'].includes(draft.step) && (
        <BookingSteps
          labels={['Rạp', 'Phim', 'Suất', 'Ghế', 'Bắp nước', 'Kiểm tra']}
          current={index}
          onSelect={(stepIndex) => go(order[stepIndex]!)}
        />
      )}
      {branch && !['branch', 'review', 'saved'].includes(draft.step) && (
        <nav className={ui.context} aria-label="Lựa chọn vé phim">
          <button onClick={() => go('branch')}>
            <Icon name="pin" size={14} />
            <span>{branch.name}</span>
          </button>
          {movie && draft.step !== 'movie' && (
            <button onClick={() => go('movie')}>
              <span>{movie.title}</span>
            </button>
          )}
          {show && !['movie', 'time'].includes(draft.step) && (
            <button onClick={() => go('time')}>
              {dateLabel(draft.date)} · {show.time} · {show.format}
            </button>
          )}
        </nav>
      )}
      {draft.step === 'branch' && (
        <div className={ui.panel}>
          <div className={ui.spread}>
            <h2>Chọn hệ thống rạp</h2>
            <span className={ui.tag}>
              {branchCities.length > 1
                ? `${chainBranches.length} rạp`
                : branchCities[0] || 'TP. Hồ Chí Minh'}
            </span>
          </div>
          <div className={ui.choices}>
            {chains.map((chain) => (
              <button
                key={chain}
                className={`${ui.choice} ${styles.chain}`}
                aria-pressed={draft.chain === chain}
                onClick={() => {
                  if (chain !== draft.chain) {
                    setCityFilter('all')
                    patch({
                      chain,
                      branchId: '',
                      movieId: '',
                      sessionId: '',
                      seats: [],
                      snacks: {},
                    })
                  }
                }}
              >
                {chain}
              </button>
            ))}
          </div>
          {draft.chain && branchCities.length > 1 && (
            <div className={ui.filters} style={{ marginTop: 14 }}>
              <button aria-pressed={cityFilter === 'all'} onClick={() => setCityFilter('all')}>
                Tất cả ({chainBranches.length})
              </button>
              {branchCities.map((city) => (
                <button
                  key={city}
                  aria-pressed={cityFilter === city}
                  onClick={() => setCityFilter(city)}
                >
                  {city}
                </button>
              ))}
            </div>
          )}
          {draft.chain ? (
            <div className={styles.branches}>
              {visibleBranches.map((b) => (
                <button
                  key={b.id}
                  className={ui.choice}
                  aria-pressed={b.id === draft.branchId}
                  onClick={() => {
                    if (b.id !== draft.branchId)
                      patch({ branchId: b.id, sessionId: '', seats: [], snacks: {} })
                  }}
                >
                  <strong>{b.name}</strong>
                  <small>
                    <Icon name="pin" size={13} /> {b.address}
                  </small>
                  {b.id === draft.branchId && <Icon name="check" size={18} />}
                </button>
              ))}
            </div>
          ) : (
            <p className={styles.prompt}>Chọn hệ thống để xem chi nhánh.</p>
          )}
          <div className={ui.footer}>
            <button className="primary-button" disabled={!branch} onClick={() => go('movie')}>
              Chọn phim <Icon name="arrowRight" size={18} />
            </button>
          </div>
        </div>
      )}
      {draft.step === 'movie' && (
        <CinemaMoviePicker
          movies={pickerMovies}
          selectedId={draft.movieId}
          onSelect={(id) => {
            if (id !== draft.movieId) patch({ movieId: id, sessionId: '', seats: [] })
          }}
          onContinue={() => go('time')}
        />
      )}
      {draft.step === 'time' && (
        <div className={ui.panel}>
          {activeLens && (
            <div className={styles.contextBar} role="status">
              <span>
                <Icon name="sparkles" size={16} />{' '}
                {
                  {
                    schedule: 'Suất theo giờ bạn cần',
                    price: 'So sánh giá từ',
                    availability: 'So sánh ghế trống',
                    adjacent: `${activeLens.partySize} ghế liền nhau`,
                    endTime: 'So sánh giờ kết thúc',
                    seats: 'Phương án ghế',
                  }[activeLens.view]
                }
                {activeLens.afterTime ? ` · Từ ${activeLens.afterTime}` : ''}
                {activeLens.endBefore ? ` · Phim xong trước ${activeLens.endBefore}` : ''}
                {weeklyComparison
                  ? ` · ${dateLabel(day(0))} – ${dateLabel(day(6))}`
                  : activeLens.focusDate
                    ? ` · ${dateLabel(activeLens.focusDate)}`
                    : ''}
              </span>
              <button
                className="text-button"
                onClick={() => setContextual(null)}
                aria-label="Bỏ gợi ý ngữ cảnh"
              >
                Bỏ gợi ý
              </button>
            </div>
          )}
          <h2>Chọn ngày xem</h2>
          <div className={styles.days}>
            {Array.from({ length: 7 }, (_, i) => {
              const matches = comparison?.sessions.filter((s) => s.date === day(i)) ?? []
              const recommended = matches.some((s) => s.recommended)
              const prices = matches
                .filter((s) => s.matches && s.price !== null)
                .map((s) => s.price!)
              const available = matches.filter((s) => s.matches && s.available !== null)
              return (
                <button
                  key={i}
                  data-date={day(i)}
                  data-context-match={comparison ? recommended : undefined}
                  className={comparison ? styles.contextCard : undefined}
                  aria-pressed={draft.date === day(i)}
                  onClick={() => {
                    if (day(i) !== draft.date) patch({ date: day(i), sessionId: '', seats: [] })
                    else if (activeLens) patch({ date: day(i) })
                  }}
                >
                  <small>
                    {i === 0
                      ? 'Hôm nay'
                      : i === 1
                        ? 'Ngày mai'
                        : new Date(`${day(i)}T12:00`).toLocaleDateString('vi-VN', {
                            weekday: 'short',
                          })}
                  </small>
                  <strong>{dateLabel(day(i))}</strong>
                  {activeLens && (
                    <small className={styles.contextFact}>
                      {activeLens.view === 'price'
                        ? prices.length
                          ? `Từ ${money(Math.min(...prices))}`
                          : 'Chưa có giá phù hợp'
                        : activeLens.view === 'availability'
                          ? available.length
                            ? `${available.reduce((n, s) => n + s.available!, 0)} ghế / ${available.length} suất`
                            : 'Chưa có số ghế'
                          : `${matches.filter((s) => s.matches && s.known).length} suất phù hợp`}
                    </small>
                  )}
                  {recommended && <span className={styles.contextHint}>MiMi gợi ý</span>}
                </button>
              )
            })}
          </div>
          <h2 className={styles.spaced}>
            {weeklyComparison ? 'Suất được gợi ý trong tuần' : 'Suất chiếu'}
          </h2>
          {displayedShows.length ? (
            <div className={ui.choices}>
              {displayedShows.map((s) => {
                const facts = comparison?.sessions.find((item) => item.id === s.id)
                return (
                  <button
                    key={s.id}
                    className={`${ui.choice} ${facts ? styles.contextCard : ''}`}
                    data-context-match={facts ? facts.recommended : undefined}
                    data-context-focus={activeLens?.focusTime === s.time || undefined}
                    data-session-id={s.id}
                    aria-pressed={s.id === draft.sessionId}
                    disabled={s.soldOut}
                    onClick={() => {
                      if (s.id !== draft.sessionId)
                        patch({ date: s.date, sessionId: s.id, seats: [] })
                    }}
                  >
                    <strong>
                      {weeklyComparison ? `${dateLabel(s.date)} · ` : ''}
                      {s.time}
                    </strong>
                    <small>{s.soldOut ? 'Không còn mở bán' : `${s.format} · ${s.language}`}</small>
                    {facts && (
                      <>
                        {activeLens?.view === 'price' && (
                          <small className={styles.contextFact}>
                            {facts.price !== null ? `Từ ${money(facts.price)}` : 'Chưa có giá'}
                          </small>
                        )}
                        {activeLens?.view === 'availability' && (
                          <small className={styles.contextFact}>
                            {facts.available !== null
                              ? `Còn ${facts.available}${facts.capacity !== null ? `/${facts.capacity}` : ''} ghế`
                              : 'Chưa có số ghế'}
                          </small>
                        )}
                        {activeLens?.view === 'adjacent' && (
                          <small className={styles.contextFact}>
                            {facts.adjacency === null
                              ? 'Chưa kiểm tra ghế'
                              : facts.adjacency
                                ? `Có ${activeLens.partySize} ghế liền nhau`
                                : `Không có ${activeLens.partySize} ghế liền nhau`}
                          </small>
                        )}
                        {(activeLens?.view === 'endTime' || activeLens?.endBefore) && (
                          <small className={styles.contextFact}>
                            {facts.end ? `Phim xong ${facts.end}` : 'Chưa có giờ kết thúc'}
                          </small>
                        )}
                        {facts.recommended && (
                          <span className={styles.contextHint}>
                            {activeLens?.view === 'price'
                              ? 'Giá từ thấp nhất trong phạm vi so sánh'
                              : activeLens?.view === 'availability'
                                ? 'Nhiều ghế trống nhất trong phạm vi so sánh'
                                : 'Phù hợp yêu cầu'}
                          </span>
                        )}
                        {!facts.matches && !s.soldOut && (
                          <small className={styles.contextSecondary}>
                            Ngoài điều kiện đang so sánh
                          </small>
                        )}
                      </>
                    )}
                  </button>
                )
              })}
            </div>
          ) : (
            <div className={ui.empty}>
              <p>
                {weeklyComparison
                  ? 'Chưa có suất phù hợp với điều kiện đang so sánh.'
                  : 'Chưa có suất cho phim này tại rạp đã chọn.'}
              </p>
              <button className="text-button" onClick={() => go('movie')}>
                Chọn phim khác
              </button>
            </div>
          )}
          <div className={ui.footer}>
            <span className={ui.note}>
              {show
                ? `${activeLens ? `Đang chọn ${dateLabel(draft.date)} ${show.time} · ` : ''}${show.room} · ${show.language}`
                : 'Giá vé theo hạng ghế'}
            </span>
            <button
              className="primary-button"
              disabled={!show || show.soldOut}
              onClick={() => go('seat')}
            >
              Chọn ghế <Icon name="arrowRight" size={18} />
            </button>
          </div>
        </div>
      )}
      {draft.step === 'seat' && (
        <div className={`${ui.panel} ${embedded ? styles.callSeatPanel : ''}`}>
          <div className={`${ui.filters} ${styles.seatTools}`}>
            {[{ id: 'all', name: 'Tất cả', price: 0 }, ...activeSeatKinds].map((k) => (
              <button
                key={k.id}
                aria-pressed={seatFilter === k.id}
                onClick={() => setSeatFilter(k.id)}
              >
                {k.name}
                {k.price ? ` · ${money(k.price)}` : ''}
              </button>
            ))}
          </div>
          <div className={styles.legend}>
            <span>□ Ghế trống</span>
            <span>▣ Đang chọn</span>
            <span>■ Đã đặt</span>
            <span>Ghế đôi: 2 chỗ/ô</span>
          </div>
          <div className={styles.screen}>Màn hình</div>
          <div
            className={styles.mapScroll}
            tabIndex={0}
            role="region"
            aria-label="Sơ đồ ghế phim, cuộn ngang nếu cần"
          >
            <div className={styles.map}>
              {seatRows.map((row) => (
                <div
                  className={styles.seatRow}
                  key={row}
                  style={{
                    gridTemplateColumns: `16px repeat(${maxSeatCols}, minmax(0, 1fr))`,
                  }}
                >
                  <span>{row}</span>
                  {layout
                    .filter((s) => s.row === row)
                    .map((s) => (
                      <button
                        key={s.id}
                        className={styles.seat}
                        data-kind={s.kind}
                        data-suggested={
                          visibleSuggestion?.seats.includes(s.id) ||
                          !!optionForSeat(s.id) ||
                          undefined
                        }
                        data-muted={seatFilter !== 'all' && s.kind !== seatFilter}
                        disabled={s.occupied}
                        aria-label={`Ghế ${s.id}${s.kind === 'couple' ? ', ghế đôi' : ''}${s.occupied ? ', đã đặt' : ''}`}
                        aria-pressed={draft.seats.includes(s.id)}
                        onClick={() => toggleSeat(s.id)}
                      >
                        {s.id.slice(1)}
                        {s.kind === 'couple' && <Icon name="heart" size={12} />}
                        {optionForSeat(s.id) && (
                          <span className={styles.optionMarker}>{optionForSeat(s.id)!.index}</span>
                        )}
                      </button>
                    ))}
                </div>
              ))}
            </div>
          </div>
          {activeLens?.view === 'seats' && (
            <div className={styles.seatOptions} role="region" aria-label="Phương án ghế từ MiMi">
              <div className={styles.contextBar}>
                <strong>MiMi gợi ý · {activeLens.partySize} người</strong>
                <button className="text-button" onClick={() => setContextual(null)}>
                  Bỏ gợi ý
                </button>
              </div>
              {options.length ? (
                options.map((option) => (
                  <button
                    key={option.index}
                    className={styles.option}
                    onClick={() => chooseOption(option)}
                    aria-label={`Chọn phương án ${option.index}: ${option.seats.join(', ')}`}
                  >
                    <span className={styles.optionNumber}>{option.index}</span>
                    <span>
                      <strong>{option.seats.join(' – ')}</strong>
                      <small>{option.reason}</small>
                    </span>
                    <Icon name="arrowRight" size={18} />
                  </button>
                ))
              ) : (
                <p>
                  Chưa tìm được cụm {activeLens.partySize} ghế
                  {activeLens.seatKind === 'vip'
                    ? ' VIP'
                    : activeLens.seatKind === 'standard'
                      ? ' thường'
                      : ''}{' '}
                  liền nhau đang trống
                  {activeLens.seatSide === 'right'
                    ? ' phía phải sơ đồ'
                    : activeLens.seatSide === 'left'
                      ? ' phía trái sơ đồ'
                      : ''}
                  .
                </p>
              )}
              <small>Gợi ý chưa giữ chỗ. Chạm hoặc nói số phương án để chọn.</small>
            </div>
          )}
          {visibleSuggestion && (
            <div className={styles.suggestion} role="region" aria-label="Gợi ý ghế từ MiMi">
              <div>
                <strong>MiMi gợi ý {visibleSuggestion.seats.join(', ')}</strong>
                <p>{visibleSuggestion.reason}</p>
              </div>
              <button
                className="primary-button"
                onClick={() => {
                  patch({ seats: visibleSuggestion.seats })
                  setSuggestion(null)
                }}
              >
                Chọn ghế này
              </button>
            </div>
          )}
          {error && (
            <p className={ui.error} role="alert">
              {error}
            </p>
          )}
          <div className={`${ui.footer} ${styles.seatActions}`}>
            <div>
              <strong>{draft.seats.join(', ') || 'Chưa chọn ghế'}</strong>
              <p className={ui.note}>
                {totals.people} chỗ · {money(totals.tickets)}
              </p>
            </div>
            <button
              className="primary-button"
              disabled={!validSeats(draft)}
              onClick={() => go('snacks')}
            >
              Chọn bắp nước <Icon name="arrowRight" size={18} />
            </button>
          </div>
        </div>
      )}
      {draft.step === 'snacks' && (
        <div className={ui.panel}>
          <div className={ui.stack}>
            {activeConcessions.map((item) => (
              <div className={styles.snack} key={item.id}>
                <span className={styles.snackIcon}>
                  <Icon name={item.icon} size={25} />
                </span>
                <div>
                  <strong>{item.name}</strong>
                  <p className={ui.note}>{item.detail}</p>
                  <span>{money(item.price)}</span>
                </div>
                <div className="stepper">
                  <button
                    aria-label={`Bớt ${item.name}`}
                    disabled={!draft.snacks[item.id]}
                    onClick={() =>
                      patch({
                        snacks: {
                          ...draft.snacks,
                          [item.id]: Math.max(0, (draft.snacks[item.id] || 0) - 1),
                        },
                      })
                    }
                  >
                    <Icon name="minus" size={15} />
                  </button>
                  <span>{draft.snacks[item.id] || 0}</span>
                  <button
                    aria-label={`Thêm ${item.name}`}
                    disabled={(draft.snacks[item.id] || 0) >= 10}
                    onClick={() =>
                      patch({
                        snacks: { ...draft.snacks, [item.id]: (draft.snacks[item.id] || 0) + 1 },
                      })
                    }
                  >
                    <Icon name="plus" size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className={ui.footer}>
            <span className={ui.price}>{money(totals.total)}</span>
            <button className="primary-button" onClick={() => go('review')}>
              {totals.food ? 'Tiếp tục' : 'Bỏ qua bắp nước'} <Icon name="arrowRight" size={18} />
            </button>
          </div>
        </div>
      )}
      {draft.step === 'review' && (
        <div className={review.layout}>
          <section className={review.card} aria-labelledby="film-review-title">
            <div className={review.sectionHeader}>
              <h2 id="film-review-title">Đặt vé của bạn</h2>
              <button type="button" className={review.edit} onClick={() => go('time')}>
                Sửa suất <Icon name="chevronRight" size={13} />
              </button>
            </div>
            <div className={review.identity}>
              {movie && <img src={movie.poster} alt="" />}
              <div>
                <strong>{movie?.title}</strong>
                <p>{branch?.name}</p>
                <small>{branch?.address}</small>
                <p>
                  {new Date(`${draft.date}T12:00`).toLocaleDateString('vi-VN')} · {show?.time}
                </p>
                <small>
                  {show?.format} · {show?.language}
                </small>
              </div>
            </div>
            <div className={review.section}>
              <div className={review.sectionHeader}>
                <h3>Ghế · {totals.people} chỗ</h3>
                <button type="button" className={review.edit} onClick={() => go('seat')}>
                  Sửa ghế <Icon name="chevronRight" size={13} />
                </button>
              </div>
              {layout
                .filter((s) => draft.seats.includes(s.id))
                .map((s) => (
                  <div className={review.item} key={s.id}>
                    <span>
                      <b>{s.id}</b> ·{' '}
                      {activeSeatKinds.find((k) => k.id === s.kind)?.name ?? 'Thường'} ·{' '}
                      {s.capacity} chỗ
                    </span>
                    <strong>{money(s.price)}</strong>
                  </div>
                ))}
            </div>
            <div className={review.section}>
              <div className={review.sectionHeader}>
                <h3>Bắp nước</h3>
                <button type="button" className={review.edit} onClick={() => go('snacks')}>
                  Sửa bắp nước <Icon name="chevronRight" size={13} />
                </button>
              </div>
              {totals.food ? (
                activeConcessions
                  .filter((item) => draft.snacks[item.id])
                  .map((item) => (
                    <div className={review.item} key={item.id}>
                      <span>
                        {draft.snacks[item.id]} × {item.name}
                      </span>
                      <strong>{money((draft.snacks[item.id] ?? 0) * item.price)}</strong>
                    </div>
                  ))
              ) : (
                <p className={ui.note}>Không chọn</p>
              )}
            </div>
            <dl className={review.amounts}>
              <div>
                <dt>Tiền vé</dt>
                <dd>{money(totals.tickets)}</dd>
              </div>
              <div>
                <dt>Tiền bắp nước</dt>
                <dd>{money(totals.food)}</dd>
              </div>
              <div className={review.total}>
                <dt>Tổng thanh toán</dt>
                <dd>{money(totals.total)}</dd>
              </div>
            </dl>
            {onReadReview && (
              <button
                type="button"
                className={`soft-button ${review.readback}`}
                onClick={() =>
                  onReadReview(
                    `Vé xem phim ${movie?.title ?? ''}. ${branch?.name ?? ''}. Ngày ${new Date(`${draft.date}T12:00`).toLocaleDateString('vi-VN')}, suất ${show?.time ?? ''}, ${show?.format ?? ''}, ${show?.language ?? ''}. ${totals.people} chỗ, ghế ${draft.seats.map((id) => (layout.find((seat) => seat.id === id)?.kind === 'couple' ? `${id}, ghế đôi hai chỗ` : id)).join(', ')}. Bắp nước: ${
                      activeConcessions
                        .filter((item) => draft.snacks[item.id])
                        .map((item) => `${draft.snacks[item.id]} ${item.name}`)
                        .join(', ') || 'không chọn'
                    }. Tiền vé ${money(totals.tickets)}. Bắp nước ${money(totals.food)}. Tổng tiền ${money(totals.total)}. ${contact.name ? `Người nhận ${contact.name}.` : ''} ${contact.phone ? `Số điện thoại ${contact.phone}.` : ''} Bạn có thể sửa lựa chọn trước khi tiếp tục.`,
                  )
                }
              >
                <Icon name="volume" size={18} />
                Đọc lại thông tin
              </button>
            )}
          </section>
          {signedIn ? (
            <Form
              className={`${review.card} ${review.contact}`}
              onSubmit={(event) => {
                event.preventDefault()
                if (!validSeats(draft)) {
                  setError('Suất hoặc ghế đã thay đổi. Bạn kiểm tra lại nhé.')
                  return
                }
                submitted.current = false
                go('payment')
              }}
            >
              <h2>Thông tin nhận vé</h2>
              <div className={review.fields}>
                <label>
                  Họ tên
                  <input
                    name="name"
                    aria-label="Họ tên"
                    required
                    maxLength={60}
                    value={contact.name}
                    onChange={(e) => setContact({ ...contact, name: e.target.value })}
                  />
                  <FieldError name="name" />
                </label>
                <label>
                  Số điện thoại
                  <input
                    name="phone"
                    aria-label="Số điện thoại"
                    type="tel"
                    required
                    pattern="0[0-9]{9}"
                    data-pattern-message="Nhập số điện thoại 10 chữ số, bắt đầu bằng 0."
                    value={contact.phone}
                    onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                  />
                  <FieldError name="phone" />
                </label>
                <label>
                  Email nhận vé
                  <input
                    name="email"
                    aria-label="Email nhận vé"
                    type="email"
                    required
                    value={contact.email}
                    onChange={(e) => setContact({ ...contact, email: e.target.value })}
                  />
                  <FieldError name="email" />
                </label>
              </div>
              {error && (
                <p role="alert" className={ui.error}>
                  {error}
                </p>
              )}
              <button type="submit" className={`primary-button ${review.submit}`}>
                Tiếp tục thanh toán <Icon name="arrowRight" size={18} />
              </button>
            </Form>
          ) : (
            <section
              className={`${review.card} ${review.auth}`}
              aria-labelledby="film-contact-title"
            >
              <h2 id="film-contact-title">Thông tin nhận vé</h2>
              <p>Đăng nhập để dùng thông tin tài khoản và tiếp tục đặt vé.</p>
              <button className={`primary-button ${review.submit}`} onClick={onLogin}>
                Đăng nhập để tiếp tục <Icon name="arrowRight" size={18} />
              </button>
            </section>
          )}
          <p className={review.disclaimer}>Chưa giữ chỗ hoặc phát hành vé</p>
        </div>
      )}
      {draft.step === 'payment' && (
        <div className={`${ui.panel} ${ui.stack}`}>
          {branch?.partner === 'cinestar' && (
            <CinemaHoldPanel
              selection={{
                branchId: draft.branchId,
                movieId: draft.movieId,
                sessionId: draft.sessionId,
                seats: draft.seats,
              }}
              onChange={setReservation}
            />
          )}
          <h2>Lưu lựa chọn</h2>
          <div className={ui.spread}>
            <span>Ví tiện ích</span>
            <strong className={ui.price}>{money(totals.total)}</strong>
          </div>
          <p className={ui.muted}>Lưu lựa chọn vào Ví tiện ích. Bạn chưa bị tính phí.</p>
          {error && (
            <p className={ui.error} role="alert">
              {error}
            </p>
          )}
          <button className="primary-button" onClick={save}>
            Lưu lựa chọn <Icon name="check" size={18} />
          </button>
        </div>
      )}
      {draft.step === 'saved' && (
        <BookingOutcome
          state="saved"
          image={movie?.poster}
          title={movie?.title ?? ''}
          subtitle={`${branch?.name ?? ''} · ${new Date(`${draft.date}T12:00`).toLocaleDateString('vi-VN')} · ${show?.time ?? ''}`}
          details={`Ghế ${draft.seats.join(', ')} · ${totals.people} chỗ`}
          amount={totals.total}
          description="Đã lưu lựa chọn. Vé vào rạp chưa được phát hành."
          primaryLabel="Xem trong Ví tiện ích"
          onPrimary={onTickets}
          secondaryLabel="Đặt vé khác"
          onSecondary={() => setDraft(emptyFilmDraft())}
        />
      )}
      </div>
    </section>
  )
}
