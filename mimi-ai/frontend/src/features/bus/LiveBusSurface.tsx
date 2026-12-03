import { ScheduleNotice } from '@/shared/ui/ScheduleNotice'
import { useEffect, useRef, useState } from 'react'
import type { BusSurfaceProps } from './BusTaskSurface'
import {
  tripSummary,
  type BusQuery,
  type FutaTrip,
  type FutaDetail,
  type BusQuote,
} from './futaPartnerApi'
import {
  errorText,
  partnerRequest,
  partnerSession,
  type PartnerOrder,
} from '@/shared/lib/partnerApi'
import { day } from '@/shared/lib/bookingDate'
import { useAiSurface } from '@/shared/hooks/useAiSurface'
import { ServiceHeader } from '@/shared/ui/ServiceHeader'
import { BookingSteps } from '@/shared/ui/BookingSteps'
import { PartnerOrderPanel } from '@/shared/ui/PartnerOrderPanel'
import { Form, FieldError } from '@/shared/ui/Form'
import { Icon } from '@/shared/ui/Icon'
import { money } from '@/mocks/catalog'
import ui from '@/shared/ui/BookingFlow.module.css'
import review from '@/shared/ui/BookingReview.module.css'
import styles from './FutaBooking.module.css'
import coachArt from '@/shared/assets/illustrations/intercity-coach.png'
import { busContext, type BusLens } from './busContext'
import contextStyles from '@/shared/ui/PartnerContext.module.css'

type Step = 'search' | 'trips' | 'seats' | 'stops' | 'review' | 'payment' | 'saved'
const steps: Step[] = ['search', 'trips', 'seats', 'stops', 'review']
const titles: Record<Step, string> = {
  search: 'Vé xe FUTA',
  trips: 'Chọn chuyến xe',
  seats: 'Chọn chỗ',
  stops: 'Điểm đón & trả',
  review: 'Kiểm tra vé xe',
  payment: 'Xác nhận đặt vé',
  saved: 'Vé xe của bạn',
}
const localTime = (value: string) =>
  new Date(value).toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  })

export function LiveBusSurface(props: BusSurfaceProps) {
  const {
    profile,
    onSave,
    onTickets,
    onBack,
    onStepChange,
    onReadReview,
    embedded,
    aiController,
    headerAction,
  } = props
  const [query, setQuery] = useState<BusQuery>({
    origin: '',
    destination: '',
    date: day(1),
    count: 1,
  })
  const [cities, setCities] = useState<string[]>([])
  const [trips, setTrips] = useState<FutaTrip[]>([])
  const [searched, setSearched] = useState(false)
  const [detail, setDetail] = useState<FutaDetail | null>(null)
  const [seats, setSeats] = useState<string[]>([])
  const [pickup, setPickup] = useState('')
  const [dropoff, setDropoff] = useState('')
  const [quote, setQuote] = useState<BusQuote | null>(null)
  const [expiresAt, setExpiresAt] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const [step, setStep] = useState<Step>('search')
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [sort, setSort] = useState('time')
  const [hour, setHour] = useState('all')
  const [type, setType] = useState('all')
  const [floor, setFloor] = useState(1)
  const [contact, setContact] = useState({
    name: profile.name,
    phone: profile.phone,
    email: profile.email ?? '',
  })
  const [order, setOrder] = useState<{ requestId: string; value: PartnerOrder } | null>(null)
  const [scope, setScope] = useState('')
  const [lens, setLens] = useState<BusLens | null>(null)
  const pending = useRef(false)
  const operation = useRef(0)
  const attempt = useRef<{ id: string; revision: number } | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    onStepChange?.(step)
    heading.current?.focus({ preventScroll: true })
  }, [step, onStepChange])
  useEffect(() => {
    const abort = new AbortController()
    void Promise.all([
      partnerRequest<{ cities: string[] }>('/futa/cities', 'GET', undefined, abort.signal),
      partnerSession(),
    ])
      .then(async ([data, session]) => {
        if (abort.signal.aborted) return
        setCities(data.cities)
        let saved: {
          scope: string
          query: BusQuery
          tripId: string
          seats: string[]
          pickup: string
          dropoff: string
          searched: boolean
        } | null = null
        try {
          saved = JSON.parse(sessionStorage.getItem('mimi.partner.futa.v1') ?? 'null')
        } catch {
          /* Ignore an invalid local draft. */
        }
        const value = saved?.query
        if (
          saved?.scope === session.scope &&
          value &&
          data.cities.includes(value.origin) &&
          data.cities.includes(value.destination) &&
          value.origin !== value.destination &&
          /^\d{4}-\d{2}-\d{2}$/.test(value.date) &&
          value.date >= day() &&
          value.date <= day(60) &&
          Number.isInteger(value.count) &&
          value.count >= 1 &&
          value.count <= 5
        ) {
          setQuery(value)
          if (saved.searched) {
            const params = new URLSearchParams({ ...value, count: '1' })
            const result = await partnerRequest<{ trips: FutaTrip[] }>(
              `/futa/trips?${params}`,
              'GET',
              undefined,
              abort.signal,
            )
            const state = await partnerRequest<{
              hold: { tripId: string; seats: string[]; expires_at: string } | null
            }>('/futa/state', 'GET', undefined, abort.signal)
            if (abort.signal.aborted) return
            setTrips(result.trips)
            setSearched(true)
            setStep('trips')
            const held =
              state.hold && Date.parse(state.hold.expires_at) > Date.now() ? state.hold : null
            if (
              saved.tripId &&
              (result.trips.some((t) => t.id === saved.tripId) || held?.tripId === saved.tripId)
            ) {
              const trip = await partnerRequest<FutaDetail>(
                `/futa/trips/${encodeURIComponent(saved.tripId)}`,
                'GET',
                undefined,
                abort.signal,
              )
              if (abort.signal.aborted) return
              const mine = held?.tripId === trip.id ? held.seats : []
              trip.decks.forEach((d) =>
                d.seats.forEach((s) => {
                  if (mine.includes(s.code) && s.status === 'HELD') s.status = 'AVAILABLE'
                }),
              )
              const available = trip.decks
                .flatMap((d) => d.seats)
                .filter((s) => s.status === 'AVAILABLE')
                .map((s) => s.code)
              setDetail(trip)
              setFloor(trip.decks[0]?.deck ?? 1)
              setSeats(
                Array.isArray(saved.seats)
                  ? [...new Set(saved.seats)].filter((s) => available.includes(s)).slice(0, 5)
                  : [],
              )
              setPickup(
                trip.pickup_points.some((p) => p.station_id === saved.pickup) ? saved.pickup : '',
              )
              setDropoff(
                trip.dropoff_points.some((p) => p.station_id === saved.dropoff)
                  ? saved.dropoff
                  : '',
              )
              if (mine.length && held) setExpiresAt(held.expires_at)
              setStep('seats') // Re-read price and reconfirm; never restore a payment submission.
            }
          }
        }
        if (!abort.signal.aborted) setScope(session.scope)
      })
      .catch((e: unknown) => {
        if (!abort.signal.aborted) setError(errorText(e))
      })
      .finally(() => {
        if (!abort.signal.aborted) setBusy(false)
      })
    return () => {
      abort.abort()
      operation.current += 1
    }
  }, [])
  useEffect(() => {
    if (!scope || busy) return
    try {
      sessionStorage.setItem(
        'mimi.partner.futa.v1',
        JSON.stringify({
          scope,
          query,
          tripId: step === 'saved' ? '' : (detail?.id ?? ''),
          seats: step === 'saved' ? [] : seats,
          pickup,
          dropoff,
          searched,
        }),
      )
    } catch {
      /* Booking still works when storage is unavailable. */
    }
  }, [scope, query, detail, seats, pickup, dropoff, searched, step, busy])
  useEffect(() => {
    if (!expiresAt) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [expiresAt])
  const remaining = expiresAt ? Math.max(0, Math.floor((Date.parse(expiresAt) - now) / 1000)) : 0
  const expired = !!expiresAt && remaining === 0
  const visible = trips
    .filter(
      (t) =>
        (type === 'all' || t.bus_type.id === type) &&
        (hour === 'all' || (hour === 'day' ? t.depart_local < '18:00' : t.depart_local >= '18:00')),
    )
    .sort((a, b) => (sort === 'price' ? a.price - b.price : a.depart_at.localeCompare(b.depart_at)))
  const contextual = busContext(query, visible, detail, lens)
  function validQuery(value: BusQuery) {
    return (
      cities.includes(value.origin) &&
      cities.includes(value.destination) &&
      value.origin !== value.destination &&
      value.date >= day() &&
      value.date <= day(60) &&
      Number.isInteger(value.count) &&
      value.count >= 1 &&
      value.count <= 5
    )
  }
  async function search(value: BusQuery) {
    if (!validQuery(value)) throw new Error('Bạn kiểm tra tuyến và ngày đi nhé.')
    const params = new URLSearchParams({
      origin: value.origin,
      destination: value.destination,
      date: value.date,
      count: '1',
    })
    return (await partnerRequest<{ trips: FutaTrip[] }>(`/futa/trips?${params}`)).trips
  }
  async function release(revision?: number) {
    await partnerRequest(
      `/futa/hold${revision === undefined ? '' : `?revision=${revision}`}`,
      'DELETE',
    )
    setExpiresAt('')
    setQuote(null)
  }
  async function act(task: () => Promise<void>) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    setLens(null)
    try {
      await task()
    } catch (e) {
      setError(errorText(e))
    } finally {
      pending.current = false
      setBusy(false)
    }
  }
  function editQuery(next: Partial<BusQuery>) {
    operation.current += 1
    setQuery({ ...query, ...next })
    setTrips([])
    setSearched(false)
    setDetail(null)
    setSeats([])
    setPickup('')
    setDropoff('')
    setQuote(null)
    setError('')
  }
  async function hold(current: FutaDetail, selected: string[], apply = true) {
    if (!selected.length || selected.length > 5) throw new Error('Bạn chọn từ 1 đến 5 chỗ nhé.')
    const result = await partnerRequest<{ expiresAt: string; revision: number }>(
      '/futa/hold',
      'POST',
      {
        tripId: current.id,
        seats: selected,
        count: selected.length,
      },
    )
    if (apply) {
      setExpiresAt(result.expiresAt)
      setNow(Date.now())
    }
    return result
  }
  async function price(current: FutaDetail, selected: string[], pick: string, drop: string) {
    return partnerRequest<BusQuote>('/futa/quote', 'POST', {
      tripId: current.id,
      seats: selected,
      count: selected.length,
      pickup: pick,
      dropoff: drop,
    })
  }
  function stateFor(
    value = query,
    items = trips,
    current = detail,
    selected = seats,
    nextStep = step,
    loaded = searched,
    priced = quote,
    pick = pickup,
    drop = dropoff,
  ) {
    return {
      ...value,
      count: selected.length || value.count,
      passengerCountMode: 'seats',
      source: 'partner-sandbox',
      catalogReady: cities.length > 0 && !busy,
      step: nextStep,
      tripsLoaded: loaded,
      scheduleWindow: current ? { at: current.depart_at, endAt: current.arrive_at } : undefined,
      tripId: current?.id ?? '',
      seats: selected,
      availableTrips: tripSummary(items === trips ? visible : items).map((t, i) => ({
        ...t,
        index: i + 1,
      })),
      availableTripIds: items.filter((t) => t.seats_available > 0).map((t) => t.id),
      pickup: pick,
      dropoff: drop,
      pickupPoints:
        current?.pickup_points.map(({ station_id, name, time_local }) => ({
          id: station_id,
          name,
          time: time_local,
        })) ?? [],
      dropoffPoints:
        current?.dropoff_points.map(({ station_id, name, time_local }) => ({
          id: station_id,
          name,
          time: time_local,
        })) ?? [],
      seatInventory:
        current?.decks.flatMap((d) =>
          d.seats.map((s) => ({
            id: s.code,
            deck: d.deck,
            row: s.row,
            column: s.col,
            available: s.status === 'AVAILABLE',
            price: s.price,
          })),
        ) ?? [],
      seatDecks: current?.decks.map(({ deck, label }) => ({ deck, label })) ?? [],
      pricing: priced?.pricing,
      holdExpiresAt: expiresAt || undefined,
      partnerContext: busContext(value, items === trips ? visible : items, current, lens),
    }
  }
  useAiSurface(aiController, 'bus', stateFor(), async (incoming, isCurrent) => {
    if (pending.current || busy || !cities.length) return { ok: false, error: 'CATALOG_NOT_READY' }
    if (step === 'payment' || step === 'saved') return { ok: false, error: 'TASK_NOT_EDITABLE' }
    if (incoming.partnerView) {
      if (incoming.partnerView !== 'clear' && !searched)
        return { ok: false, error: 'SEARCH_TRIPS_FIRST' }
      if (incoming.partnerView === 'seats' && !detail)
        return { ok: false, error: 'SELECT_TRIP_FIRST' }
      const nextLens =
        incoming.partnerView === 'clear'
          ? null
          : {
              view: incoming.partnerView as BusLens['view'],
              departAfter: incoming.departAfter,
              arriveBefore: incoming.arriveBefore,
              maxPrice: incoming.maxPrice,
            }
      setLens(nextLens)
      return {
        ok: true,
        state: { ...stateFor(), partnerContext: busContext(query, visible, detail, nextLens) },
      }
    }
    if (incoming.seatOptionIndex) {
      const option = contextual.options.find((o) => o.index === incoming.seatOptionIndex)
      if (!option || lens?.view !== 'seats' || !detail || step !== 'seats')
        return { ok: false, error: 'SEAT_OPTION_EXPIRED' }
      pending.current = true
      setBusy(true)
      const serial = ++operation.current
      try {
        await release()
        if (serial !== operation.current || !(isCurrent?.() ?? true))
          return { ok: false, error: 'STALE_ACTION' }
        setSeats(option.seats)
        setFloor(option.deck)
        setLens(null)
        return {
          ok: true,
          state: {
            ...stateFor(query, visible, detail, option.seats),
            partnerContext: busContext(query, visible, detail, null),
          },
        }
      } catch (e) {
        return { ok: false, error: errorText(e) }
      } finally {
        pending.current = false
        setBusy(false)
      }
    }
    if (incoming.referenceIndex) {
      const trip = visible[incoming.referenceIndex - 1]
      if (!trip || step !== 'trips') return { ok: false, error: 'TRIP_REFERENCE_EXPIRED' }
      incoming = { tripId: trip.id, step: 'seats' }
    }
    pending.current = true
    setBusy(true)
    const serial = ++operation.current
    const currentAction = () => serial === operation.current && (isCurrent?.() ?? true)
    let uncommittedHold: number | undefined
    let nextExpiration: string | undefined
    try {
      const nextQuery = {
        origin: incoming.origin ?? query.origin,
        destination: incoming.destination ?? query.destination,
        date: incoming.date ?? query.date,
        count: incoming.count ?? query.count,
      }
      const changed = JSON.stringify(nextQuery) !== JSON.stringify(query)
      let items = changed ? [] : trips
      let loaded = changed ? false : searched
      let current = changed ? null : detail
      let selected = changed ? [] : seats
      let pick = changed ? '' : pickup
      let drop = changed ? '' : dropoff
      let nextStep: Step = changed ? 'search' : step
      let priced = changed ? null : quote
      if (incoming.step && !['search', 'trips', 'seats', 'stops', 'review'].includes(incoming.step))
        return { ok: false, error: 'INVALID_UI_STEP' }
      if (
        incoming.step === 'trips' ||
        incoming.tripId ||
        (changed && incoming.step && incoming.step !== 'search')
      ) {
        items = await search(nextQuery)
        loaded = true
      }
      if (!currentAction()) return { ok: false, error: 'STALE_ACTION' }
      setLens(null)
      if (incoming.tripId) {
        if (!items.some((t) => t.id === incoming.tripId && t.seats_available > 0))
          return { ok: false, error: 'TRIP_UNAVAILABLE' }
        current = await partnerRequest<FutaDetail>(
          `/futa/trips/${encodeURIComponent(incoming.tripId)}`,
        )
        selected = []
        pick = ''
        drop = ''
        priced = null
        nextStep = 'seats'
      }
      if (incoming.seats) {
        const all = current?.decks.flatMap((d) => d.seats) ?? []
        if (
          new Set(incoming.seats).size !== incoming.seats.length ||
          incoming.seats.length > 5 ||
          incoming.seats.some(
            (s) => !all.some((seat) => seat.code === s && seat.status === 'AVAILABLE'),
          )
        )
          return { ok: false, error: 'SEAT_UNAVAILABLE' }
        selected = incoming.seats
        priced = null
      }
      if (incoming.pickup) pick = incoming.pickup
      if (incoming.dropoff) drop = incoming.dropoff
      if (incoming.step) nextStep = incoming.step as Step
      if (incoming.tripId && ['search', 'trips'].includes(nextStep)) nextStep = 'seats'
      if (['trips', 'seats', 'stops', 'review'].includes(nextStep) && !validQuery(nextQuery))
        return { ok: false, error: 'SELECT_ROUTE_FIRST' }
      if (['seats', 'stops', 'review'].includes(nextStep) && !current)
        return { ok: false, error: 'SELECT_TRIP_FIRST' }
      if (!currentAction()) return { ok: false, error: 'STALE_ACTION' }
      if (current && ['stops', 'review'].includes(nextStep)) {
        if (
          nextStep === 'review' &&
          (!current.pickup_points.some((p) => p.station_id === pick) ||
            !current.dropoff_points.some((p) => p.station_id === drop))
        )
          return { ok: false, error: 'SELECT_STOPS_FIRST' }
        const held = await hold(current, selected, false)
        uncommittedHold = held.revision
        nextExpiration = held.expiresAt
        if (!currentAction()) return { ok: false, error: 'STALE_ACTION' }
        if (nextStep === 'review') {
          priced = await price(current, selected, pick, drop)
          if (!priced.pricing.ready_to_checkout) return { ok: false, error: 'QUOTE_NOT_READY' }
        }
      } else if (changed || incoming.tripId || incoming.seats) await release()
      if (!currentAction()) return { ok: false, error: 'STALE_ACTION' }
      setQuery(nextQuery)
      setTrips(items)
      setSearched(loaded)
      setDetail(current)
      setSeats(selected)
      setPickup(pick)
      setDropoff(drop)
      setQuote(priced)
      setStep(nextStep)
      if (nextExpiration) {
        setExpiresAt(nextExpiration)
        setNow(Date.now())
      }
      uncommittedHold = undefined
      if (current) setFloor(current.decks[0]?.deck ?? 1)
      return {
        ok: true,
        state: stateFor(nextQuery, items, current, selected, nextStep, loaded, priced, pick, drop),
      }
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'PARTNER_UNAVAILABLE' }
    } finally {
      if (uncommittedHold !== undefined) {
        try {
          await release(uncommittedHold)
        } catch (e) {
          setError(errorText(e))
        }
      }
      pending.current = false
      setBusy(false)
    }
  })
  async function confirm() {
    if (!quote || !detail || expired) throw new Error('Bạn kiểm tra lại thời gian giữ chỗ nhé.')
    if (!attempt.current || attempt.current.revision !== quote.revision)
      attempt.current = { id: crypto.randomUUID(), revision: quote.revision }
    const requestId = attempt.current.id
    const value = await partnerRequest<PartnerOrder>('/futa/orders', 'POST', {
      requestId,
      revision: quote.revision,
      expectedTotal: quote.pricing.total,
      contact,
      confirmed: true,
    })
    setOrder({ requestId, value })
    setStep('saved')
    setExpiresAt('')
    onSave({
      id: `FUTA-${value.code}`,
      kind: 'bus',
      title: `${query.origin} → ${query.destination}`,
      detail: `${detail.operator.name} · ${localTime(detail.depart_at)} · Chỗ ${seats.join(', ')}`,
      amount: value.total,
      status: 'saved',
      scheduledAt: detail.depart_at,
      createdAt: new Date().toISOString(),
      location: `${detail.pickup_points.find((p) => p.station_id === pickup)?.name} → ${detail.dropoff_points.find((p) => p.station_id === dropoff)?.name}`,
      partner: { service: 'futa', requestId, remoteId: value.id, code: value.code },
    })
  }
  const summary = detail && (
    <>
      <h2>
        {query.origin} → {query.destination}
      </h2>
      <p>
        {detail.operator.name} · {detail.bus_type.name}
      </p>
      <p>
        {localTime(detail.depart_at)} → {localTime(detail.arrive_at)}
      </p>
      <p>Chỗ {seats.join(', ')}</p>
      <p>Đón: {detail.pickup_points.find((p) => p.station_id === pickup)?.name ?? 'Chưa chọn'}</p>
      <p>Trả: {detail.dropoff_points.find((p) => p.station_id === dropoff)?.name ?? 'Chưa chọn'}</p>
      {quote && (
        <>
          <dl className={review.amounts}>
            {quote.pricing.lines.map((l, i) => (
              <div key={i}>
                <dt>{l.label}</dt>
                <dd>{money(l.amount)}</dd>
              </div>
            ))}
            <div className={review.total}>
              <dt>Tổng tiền</dt>
              <dd>{money(quote.pricing.total)}</dd>
            </div>
          </dl>
          {quote.pricing.issues.map((issue, i) => (
            <p key={i} className={ui.error} role="status">
              {issue.message}
            </p>
          ))}
        </>
      )}
    </>
  )
  return (
    <section className={ui.flow} aria-label="Đặt vé xe FUTA" data-bus-step={step} aria-busy={busy}>
      <ScheduleNotice at={detail?.depart_at} endAt={detail?.arrive_at} />
      <ServiceHeader
        title={titles[step]}
        level={embedded ? 2 : 1}
        headingRef={heading}
        action={headerAction}
        onBack={() => {
          if (busy) return
          operation.current += 1
          if (step === 'search' || step === 'saved') {
            onBack?.()
            return
          }
          const target =
            step === 'payment' ? 'review' : steps[Math.max(0, steps.indexOf(step) - 1)]!
          void act(async () => {
            if (steps.indexOf(target) <= 2) await release()
            setStep(target)
          })
        }}
      />
      {!['payment', 'saved'].includes(step) && (
        <BookingSteps
          labels={['Hành trình', 'Chuyến', 'Chỗ', 'Đón trả', 'Kiểm tra']}
          current={steps.indexOf(step)}
          onSelect={(i) => {
            if (!busy)
              void act(async () => {
                await release()
                setStep(steps[i]!)
              })
          }}
        />
      )}
      {busy && <p role="status">Đang xử lý…</p>}
      {lens && !['payment', 'saved'].includes(step) && (
        <aside
          className={`${contextStyles.panel} ${lens.view === 'seats' ? styles.seatSuggestions : ''}`}
          aria-label="Góc nhìn chuyến xe của MiMi"
        >
          <div className={contextStyles.header}>
            <h2>{lens.view === 'seats' ? 'Gợi ý chỗ cùng hàng' : 'So sánh chuyến xe'}</h2>
            <button className="text-button" onClick={() => setLens(null)}>
              Đóng so sánh
            </button>
          </div>
          {lens.view === 'seats' ? (
            <>
              {contextual.options.length ? (
                <ol className={`${contextStyles.list} ${styles.seatSuggestionList}`}>
                  {contextual.options.map((option) => (
                    <li key={option.index}>
                      <strong>
                        Phương án {option.index} · {option.label}
                      </strong>
                      <p>Chỗ {option.seats.join(', ')}</p>
                      <p>
                        Tổng {option.seats.length} chỗ · {money(option.total)}
                      </p>
                      <button
                        className="soft-button"
                        aria-label={`Chọn phương án ${option.index}`}
                        disabled={busy || step !== 'seats'}
                        onClick={() =>
                          void act(async () => {
                            await release()
                            setSeats(option.seats)
                            setFloor(option.deck)
                            setLens(null)
                          })
                        }
                      >
                        Chọn phương án {option.index}
                      </button>
                    </li>
                  ))}
                </ol>
              ) : (
                <p>
                  Chưa có đủ {query.count} chỗ còn trống liền nhau cùng hàng. Bạn có thể chọn chỗ
                  riêng trên sơ đồ.
                </p>
              )}
              <p className={ui.note}>Chưa giữ chỗ. Giá cuối cùng được kiểm tra ở bước báo giá.</p>
            </>
          ) : (
            <>
              <div className={contextStyles.facts}>
                {lens.departAfter && <span>Đi từ {lens.departAfter}</span>}
                {lens.arriveBefore && <span>Đến trước {lens.arriveBefore} ngày đi</span>}
                {lens.maxPrice !== undefined && <span>Tối đa {money(lens.maxPrice)} / khách</span>}
              </div>
              <ol className={contextStyles.list}>
                {contextual.trips
                  .filter((t) => t.recommended)
                  .map((t) => (
                    <li key={t.id}>
                      <strong>
                        Chuyến {t.index} · {localTime(t.departAt)}
                      </strong>
                      <p>
                        {money(t.price)} / khách · {t.durationMinutes} phút · Đến{' '}
                        {localTime(t.arriveAt)}
                      </p>
                    </li>
                  ))}
              </ol>
              {!contextual.trips.some((t) => t.recommended) && (
                <p>Không có chuyến khớp điều kiện trong danh sách đang xem.</p>
              )}
            </>
          )}
        </aside>
      )}
      {error && (
        <div className={ui.panel}>
          <p role="alert" className={ui.error}>
            {error}
          </p>
          {!cities.length && (
            <button className="soft-button" onClick={() => window.location.reload()}>
              Thử lại
            </button>
          )}
        </div>
      )}
      {expiresAt && !['search', 'trips', 'saved'].includes(step) && (
        <p role="status" aria-live="off" className={expired ? ui.error : ui.note}>
          {expired
            ? 'Giữ chỗ đã hết hạn. Bạn quay lại chọn chỗ nhé.'
            : `Giữ chỗ còn ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`}
        </p>
      )}
      {step === 'search' && (
        <Form
          className={ui.panel}
          onSubmit={(e) => {
            e.preventDefault()
            void act(async () => {
              await release()
              const result = await search(query)
              setTrips(result)
              setSearched(true)
              setStep('trips')
            })
          }}
        >
          <div className={styles.searchHeading}>
            <h2>Hành trình của bạn</h2>
            <span className={styles.brand}>FUTA Bus Lines</span>
          </div>
          <fieldset disabled={busy} className={ui.fieldset}>
            <div className={styles.routeFields}>
              <label className={styles.routeField}>
                <Icon name="origin" size={22} />
                <span className={styles.fieldLabel}>Điểm đi</span>
                <select
                  aria-label="Điểm đi"
                  name="origin"
                  required
                  value={query.origin}
                  onChange={(e) => editQuery({ origin: e.target.value })}
                >
                  <option value="">Chọn nơi xuất phát</option>
                  {cities.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <FieldError name="origin" />
              </label>
              <button
                type="button"
                className={styles.swap}
                aria-label="Đổi chiều"
                onClick={() => editQuery({ origin: query.destination, destination: query.origin })}
              >
                <Icon name="swap" size={20} />
              </button>
              <label className={styles.routeField}>
                <Icon name="pin" size={22} />
                <span className={styles.fieldLabel}>Điểm đến</span>
                <select
                  aria-label="Điểm đến"
                  name="destination"
                  required
                  value={query.destination}
                  onChange={(e) => editQuery({ destination: e.target.value })}
                >
                  <option value="">Bạn muốn đi đâu?</option>
                  {cities.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <FieldError name="destination" />
              </label>
            </div>
            <label className={ui.field}>
              Ngày đi
              <input
                name="departureDate"
                type="date"
                min={day()}
                max={day(60)}
                required
                value={query.date}
                onChange={(e) => editQuery({ date: e.target.value })}
              />
              <FieldError name="departureDate" />
            </label>
            <div className={styles.searchFooter}>
              <button type="submit" className="primary-button" disabled={!validQuery(query)}>
                Tìm chuyến <Icon name="search" size={18} />
              </button>
            </div>
          </fieldset>
        </Form>
      )}
      {step === 'trips' && (
        <>
          <div className={styles.filters}>
            <label>
              Giờ đi
              <select
                name="hour"
                value={hour}
                onChange={(e) => {
                  operation.current += 1
                  setLens(null)
                  setHour(e.target.value)
                }}
              >
                <option value="all">Tất cả</option>
                <option value="day">Trước 18:00</option>
                <option value="night">Từ 18:00</option>
              </select>
            </label>
            <label>
              Loại xe
              <select
                name="busType"
                value={type}
                onChange={(e) => {
                  operation.current += 1
                  setLens(null)
                  setType(e.target.value)
                }}
              >
                <option value="all">Tất cả</option>
                {[...new Map(trips.map((t) => [t.bus_type.id, t.bus_type])).values()].map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Sắp xếp
              <select
                name="sort"
                value={sort}
                onChange={(e) => {
                  operation.current += 1
                  setLens(null)
                  setSort(e.target.value)
                }}
              >
                <option value="time">Giờ đi sớm nhất</option>
                <option value="price">Giá tăng dần</option>
              </select>
            </label>
          </div>
          <p>{visible.length} chuyến</p>
          {visible.map((t, tripIndex) => (
            <article
              className={`${ui.panel} ${styles.trip} ${contextual.trips.some((match) => match.id === t.id && match.recommended) ? contextStyles.highlight : ''}`}
              key={t.id}
              data-trip-id={t.id}
            >
              <div className={styles.timeline}>
                <div className={styles.timelineStop}>
                  <strong>{t.depart_local}</strong>
                  <i className={styles.originMarker} aria-hidden="true" />
                  <span>
                    {t.route.origin_city}
                    <small className={styles.tripIndex}>Chuyến {tripIndex + 1}</small>
                  </span>
                </div>
                <div className={styles.travelTime}>
                  {Math.floor(t.duration_minutes / 60)} giờ
                  {t.duration_minutes % 60 ? ` ${t.duration_minutes % 60} phút` : ''}
                </div>
                <div className={`${styles.timelineStop} ${styles.arrival}`}>
                  <strong>
                    {t.arrive_local}
                    {localTime(t.arrive_at).slice(6) !== localTime(t.depart_at).slice(6) && (
                      <small>{localTime(t.arrive_at).slice(6)}</small>
                    )}
                  </strong>
                  <Icon name="pin" size={22} />
                  <span>{t.route.dest_city}</span>
                </div>
              </div>
              <div className={styles.fare}>
                <strong>{money(t.price)}</strong>
                <span>{t.seats_available} chỗ trống</span>
              </div>
              <div className={styles.operator}>
                <div className={styles.coachArt}>
                  <img src={coachArt} alt="" />
                </div>
                <div>
                  <strong>{t.operator.name}</strong>
                  <p>{t.bus_type.name}</p>
                </div>
              </div>
              <button
                className={`soft-button ${styles.chooseTrip}`}
                disabled={busy || t.seats_available < 1}
                onClick={() =>
                  void act(async () => {
                    await release()
                    const result = await partnerRequest<FutaDetail>(
                      `/futa/trips/${encodeURIComponent(t.id)}`,
                    )
                    setDetail(result)
                    setSeats([])
                    setFloor(result.decks[0]?.deck ?? 1)
                    setStep('seats')
                  })
                }
              >
                Chọn chuyến <Icon name="arrowRight" size={16} />
              </button>
            </article>
          ))}
          {!visible.length && (
            <div className={`${ui.panel} ${ui.empty}`}>
              <h2>Không có chuyến phù hợp</h2>
              <button className="soft-button" onClick={() => setStep('search')}>
                Đổi hành trình
              </button>
            </div>
          )}
        </>
      )}
      {step === 'seats' && detail && (
        <div
          className={`${ui.panel} ${styles.seatPanel} ${styles.liveSeatPanel}`}
          data-decks={detail.decks.length}
        >
          <div className={ui.spread}>
            <h2>{detail.bus_type.name}</h2>
            <div className={styles.legend}>
              <span>□ Còn trống</span>
              <span>▣ Đang chọn</span>
              <span>■ Đã đặt</span>
            </div>
          </div>
          {detail.decks.length > 1 && (
            <div className={styles.floorTabs}>
              {detail.decks.map((d) => (
                <button
                  className="soft-button"
                  key={d.deck}
                  aria-pressed={floor === d.deck}
                  onClick={() => setFloor(d.deck)}
                >
                  {d.label}
                </button>
              ))}
            </div>
          )}
          <div className={styles.floors} data-decks={detail.decks.length}>
            {detail.decks.map((d) => (
              <div
                className={styles.bus}
                key={d.deck}
                data-hidden={floor !== d.deck}
                data-capacity={detail.seats_total}
              >
                <p className={styles.floorHeading}>
                  <span className={styles.driver}>
                    {d.deck === detail.decks[0]?.deck && <Icon name="steeringWheel" size={22} />}
                  </span>
                  <span>{d.label}</span>
                </p>
                <div
                  className={styles.beds}
                  data-capacity={detail.seats_total}
                  style={{ gridTemplateColumns: `repeat(${d.cols}, minmax(0, 1fr))` }}
                >
                  {d.seats.map((s) => (
                    <button
                      key={s.code}
                      style={{ gridRow: s.row, gridColumn: s.col }}
                      disabled={busy || s.status !== 'AVAILABLE'}
                      aria-label={`Chỗ ${s.code}${s.status !== 'AVAILABLE' ? ', đã đặt' : ''}`}
                      aria-pressed={seats.includes(s.code)}
                      data-suggested={contextual.options.some((o) => o.seats.includes(s.code))}
                      onClick={() => {
                        operation.current += 1
                        setQuote(null)
                        if (seats.includes(s.code)) setSeats(seats.filter((id) => id !== s.code))
                        else if (seats.length < 5) setSeats([...seats, s.code])
                        else setError('Mỗi lần đặt tối đa 5 chỗ nhé.')
                      }}
                    >
                      <strong>{s.code}</strong>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className={`${ui.footer} ${styles.seatFooter}`}>
            <div className={styles.seatSummary} aria-live="polite" aria-atomic="true">
              <p>{seats.length ? `${seats.length} chỗ · ${seats.join(', ')}` : 'Chưa chọn chỗ'}</p>
              <div className={styles.seatTotal}>
                <span>Tổng tiền</span>
                <strong>
                  {money(
                    detail.decks
                      .flatMap((deck) => deck.seats)
                      .filter((seat) => seats.includes(seat.code))
                      .reduce((sum, seat) => sum + seat.price, 0),
                  )}
                </strong>
              </div>
            </div>
            <button
              className="primary-button"
              disabled={busy || !seats.length}
              onClick={() =>
                void act(async () => {
                  await hold(detail, seats)
                  setStep('stops')
                })
              }
            >
              Chọn điểm đón trả <Icon name="arrowRight" size={17} />
            </button>
          </div>
        </div>
      )}
      {step === 'stops' && detail && (
        <div className={ui.panel}>
          <div className={styles.stops}>
            {(['pickup', 'dropoff'] as const).map((kind) => (
              <div key={kind}>
                <h2>{kind === 'pickup' ? 'Điểm đón' : 'Điểm trả'}</h2>
                <div className={ui.stack}>
                  {(kind === 'pickup' ? detail.pickup_points : detail.dropoff_points).map((p) => (
                    <button
                      className={ui.choice}
                      key={p.station_id}
                      disabled={busy}
                      aria-pressed={(kind === 'pickup' ? pickup : dropoff) === p.station_id}
                      onClick={() => {
                        operation.current += 1
                        setQuote(null)
                        if (kind === 'pickup') setPickup(p.station_id)
                        else setDropoff(p.station_id)
                      }}
                    >
                      <strong>
                        {p.time_local} · {p.name}
                      </strong>
                      <small>{p.address}</small>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className={ui.footer}>
            <button
              className="primary-button"
              disabled={busy || expired || !pickup || !dropoff}
              onClick={() =>
                void act(async () => {
                  const result = await price(detail, seats, pickup, dropoff)
                  setQuote(result)
                  if (result.pricing.ready_to_checkout) setStep('review')
                  else setError(result.pricing.issues.map((i) => i.message).join(' '))
                })
              }
            >
              Kiểm tra vé xe
            </button>
          </div>
        </div>
      )}
      {step === 'review' && detail && (
        <div className={review.layout}>
          <section className={review.card}>
            {summary}
            {onReadReview && (
              <button
                className="soft-button"
                onClick={() =>
                  onReadReview(
                    `Vé xe từ ${query.origin} đến ${query.destination}. Khởi hành ${localTime(detail.depart_at)}. ${seats.length} khách, chỗ ${seats.join(', ')}. Đón tại ${detail.pickup_points.find((p) => p.station_id === pickup)?.name}. Trả tại ${detail.dropoff_points.find((p) => p.station_id === dropoff)?.name}. Tổng tiền ${money(quote?.pricing.total ?? 0)}. Chưa tạo đơn.`,
                  )
                }
              >
                Đọc lại thông tin
              </button>
            )}
          </section>
          <Form
            className={review.card}
            onSubmit={(e) => {
              e.preventDefault()
              if (!quote || expired) {
                setError('Bạn quay lại chọn chỗ để giữ và báo giá lại nhé.')
                return
              }
              setStep('payment')
            }}
          >
            <h2>Thông tin hành khách</h2>
            <label className={ui.field}>
              Họ tên
              <input
                name="passenger"
                required
                maxLength={100}
                value={contact.name}
                onChange={(e) => setContact({ ...contact, name: e.target.value })}
              />
              <FieldError name="passenger" />
            </label>
            <label className={ui.field}>
              Số điện thoại nhận vé
              <input
                name="phone"
                type="tel"
                pattern="0[0-9]{9}"
                required
                value={contact.phone}
                onChange={(e) => setContact({ ...contact, phone: e.target.value })}
              />
              <FieldError name="phone" />
            </label>
            <label className={ui.field}>
              Email nhận vé
              <input
                name="email"
                type="email"
                value={contact.email}
                onChange={(e) => setContact({ ...contact, email: e.target.value })}
              />
              <FieldError name="email" />
            </label>
            <button
              className={`primary-button ${review.submit}`}
              disabled={busy || expired || !quote?.pricing.ready_to_checkout}
            >
              Tiếp tục
            </button>
          </Form>
        </div>
      )}
      {step === 'payment' && (
        <div className={ui.panel}>
          {summary}
          <p>Tạo đơn vé xe với tổng tiền {money(quote?.pricing.total ?? 0)}?</p>
          <div className={ui.footer}>
            <button className="soft-button" disabled={busy} onClick={() => setStep('review')}>
              Kiểm tra lại
            </button>
            <button
              className="primary-button"
              disabled={busy || expired || !quote}
              onClick={() => void act(confirm)}
            >
              Xác nhận đặt vé
            </button>
          </div>
        </div>
      )}
      {step === 'saved' && order && (
        <div className={ui.panel}>
          <PartnerOrderPanel requestId={order.requestId} initial={order.value} />
          <div className={ui.footer}>
            <button className="soft-button" onClick={onTickets}>
              Xem trong Ví tiện ích
            </button>
            <button
              className="primary-button"
              onClick={() => {
                setOrder(null)
                setDetail(null)
                setSeats([])
                setQuote(null)
                attempt.current = null
                setStep('search')
              }}
            >
              Tìm chuyến khác
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
