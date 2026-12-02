import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { DemoOrder } from '@/shared/types/services'
import { useStoredState } from '@/shared/hooks/useStoredState'
import { useAiSurface } from '@/shared/hooks/useAiSurface'
import type { UiController } from '@/shared/lib/uiActions'
import { Form, FieldError } from '@/shared/ui/Form'
import { Icon } from '@/shared/ui/Icon'
import { ServiceHeader } from '@/shared/ui/ServiceHeader'
import { BookingSteps } from '@/shared/ui/BookingSteps'
import { BookingOutcome } from '@/shared/ui/BookingOutcome'
import { money } from '@/mocks/catalog'
import {
  busLayout,
  busDuration,
  cities,
  clockAt,
  day,
  departure,
  emptyFutaDraft,
  futaTrips,
  points,
  type BusStep,
  type FutaDraft,
} from '@/mocks/futaBooking'
import ui from '@/shared/ui/BookingFlow.module.css'
import review from '@/shared/ui/BookingReview.module.css'
import styles from './FutaBooking.module.css'
import coachArt from '@/shared/assets/illustrations/intercity-coach.png'
import { livePartners } from '@/shared/lib/partnerApi'
import { LiveBusSurface } from './LiveBusSurface'

export type BusSurfaceProps = {
  profile: { name: string; phone: string; email?: string }
  signedIn: boolean
  onLogin: () => void
  onSave: (order: DemoOrder) => void
  onBack?: () => void
  onTickets?: () => void
  request?: string
  onReadReview?: (text: string) => void
  onStepChange?: (step: string) => void
  headerAction?: ReactNode
  embedded?: boolean
  aiController?: UiController
}
const steps: BusStep[] = ['search', 'trips', 'seats', 'stops', 'review']
const titles: Record<BusStep, string> = {
  search: 'Vé xe FUTA',
  trips: 'Chọn chuyến xe',
  seats: 'Chọn chỗ',
  stops: 'Điểm đón & trả',
  review: 'Kiểm tra vé xe',
  payment: 'Thanh toán',
  saved: 'Đã lưu lựa chọn',
}
export function BusTaskSurface(props: BusSurfaceProps) {
  return livePartners ? <LiveBusSurface {...props} /> : <FixtureBusSurface {...props} />
}
function FixtureBusSurface({
  profile,
  signedIn,
  onLogin,
  onSave,
  onBack,
  onTickets,
  request = '',
  onReadReview,
  onStepChange,
  headerAction,
  embedded = false,
  aiController,
}: BusSurfaceProps) {
  const [draft, setDraft] = useStoredState<FutaDraft>(
    'mimi.demo.futaFlow.v2',
    emptyFutaDraft(),
    (saved) => {
      // A completed result belongs to the wallet, not the next booking.
      if (saved.step === 'saved') saved = emptyFutaDraft()
      // Reloading never resumes a payment attempt automatically.
      if (saved.step === 'payment') saved = { ...saved, step: 'review' }
      if (!steps.includes(saved.step) && saved.step !== 'payment' && saved.step !== 'saved')
        return emptyFutaDraft()
      return saved.date < day() ? { ...emptyFutaDraft(), from: saved.from, to: saved.to } : saved
    },
  )
  useEffect(() => {
    onStepChange?.(draft.step)
  }, [draft.step, onStepChange])
  const [contact, setContact] = useStoredState('mimi.demo.futaContact.v2', {
    name: profile.name,
    phone: profile.phone,
    email: profile.email ?? '',
  })
  const [hour, setHour] = useState('all')
  const [type, setType] = useState('all')
  const [sort, setSort] = useState('time')
  const [floor, setFloor] = useState(0)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [searchedAt, setSearchedAt] = useState(() => Date.now())
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const heading = useRef<HTMLHeadingElement>(null)
  const submitted = useRef(false)
  const previous = useRef(draft.step)
  useEffect(() => () => clearTimeout(timer.current), [])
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
  const consumed = useRef('')
  useEffect(() => {
    if (!request || request === consumed.current) return
    consumed.current = request
    const destination = cities.find((city) =>
      request.toLocaleLowerCase('vi').includes(city.toLocaleLowerCase('vi')),
    )
    if (destination)
      setDraft({
        ...draft,
        to: destination,
        date: /ngày mai/i.test(request) ? day(1) : draft.date,
        tripId: '',
        seats: [],
        pickup: '',
        dropoff: '',
        step: 'search',
      })
    // The request is consumed once; later manual edits remain authoritative.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request])
  const trip = futaTrips.find((t) => t.id === draft.tripId)
  const layout = trip ? busLayout(trip) : []
  const selected = layout.filter((s) => draft.seats.includes(s.id))
  const amount = selected.reduce((n, s) => n + s.price, 0)
  const pickup = points[draft.from]?.find((p) => p.id === draft.pickup)
  const dropoff = points[draft.to]?.find((p) => p.id === draft.dropoff)
  const routeAvailable =
    cities.includes(draft.from) &&
    cities.includes(draft.to) &&
    draft.from !== draft.to &&
    (draft.from === cities[0] || draft.to === cities[0])
  const duration = busDuration(draft.from, draft.to, trip?.duration ?? 6)
  const available = routeAvailable
    ? futaTrips.filter((t) => departure(draft.date, t.time).getTime() > searchedAt)
    : []
  const filtered = available
    .filter(
      (t) =>
        (hour === 'all' || (hour === 'day' ? t.time < '18:00' : t.time >= '18:00')) &&
        (type === 'all' || String(t.capacity) === type),
    )
    .sort((a, b) => (sort === 'price' ? a.price - b.price : a.time.localeCompare(b.time)))
  const patch = (next: Partial<FutaDraft>) => {
    setError('')
    setDraft({ ...draft, ...next })
  }
  function editRoute(next: Partial<FutaDraft>) {
    patch({ ...next, tripId: '', seats: [], pickup: '', dropoff: '' })
  }
  function back() {
    clearTimeout(timer.current)
    setLoading(false)
    if (draft.step === 'search' || draft.step === 'saved') onBack?.()
    else
      patch({
        step:
          draft.step === 'payment' ? 'review' : steps[Math.max(0, steps.indexOf(draft.step) - 1)]!,
      })
  }
  function validSeats(next = draft) {
    const current = futaTrips.find((t) => t.id === next.tripId)
    return (
      !!current &&
      cities.includes(next.from) &&
      cities.includes(next.to) &&
      next.from !== next.to &&
      (next.from === cities[0] || next.to === cities[0]) &&
      next.date >= day() &&
      next.date <= day(60) &&
      !current.soldOut &&
      departure(next.date, current.time).getTime() > Date.now() &&
      next.seats.length > 0 &&
      next.seats.length <= 6 &&
      new Set(next.seats).size === next.seats.length &&
      next.seats.every((id) => busLayout(current).some((s) => s.id === id && !s.occupied))
    )
  }
  function stateFor(value: FutaDraft) {
    const validRoute =
      cities.includes(value.from) &&
      cities.includes(value.to) &&
      value.from !== value.to &&
      (value.from === cities[0] || value.to === cities[0])
    const currentAvailable = validRoute
      ? futaTrips.filter((t) => departure(value.date, t.time).getTime() > searchedAt)
      : []
    return {
      origin: value.from,
      destination: value.to,
      date: value.date,
      tripId: value.tripId,
      seats: value.seats,
      count: value.seats.length,
      passengerCountMode: 'seats',
      step: value.step,
      pickup: value.pickup,
      dropoff: value.dropoff,
      availableTripIds: currentAvailable.filter((t) => !t.soldOut).map((t) => t.id),
      availableTrips: currentAvailable
        .filter((t) => !t.soldOut)
        .map(({ id, time, duration, type, price }) => ({
          id,
          time,
          duration: busDuration(value.from, value.to, duration),
          type,
          price,
        })),
    }
  }
  useAiSurface(aiController, 'bus', stateFor(draft), (incoming) => {
    if (incoming.count !== undefined) return { ok: false, error: 'PASSENGERS_DERIVED_FROM_SEATS' }
    if (draft.step === 'payment' || draft.step === 'saved')
      return { ok: false, error: 'TASK_NOT_EDITABLE' }
    let next = { ...draft }
    if (
      (incoming.origin && incoming.origin !== next.from) ||
      (incoming.destination && incoming.destination !== next.to) ||
      (incoming.date && incoming.date !== next.date)
    )
      next = { ...next, tripId: '', seats: [], pickup: '', dropoff: '', step: 'search' }
    if (incoming.origin) {
      if (!cities.includes(incoming.origin)) return { ok: false, error: 'UNKNOWN_ORIGIN' }
      next.from = incoming.origin
    }
    if (incoming.destination) {
      if (!cities.includes(incoming.destination)) return { ok: false, error: 'UNKNOWN_DESTINATION' }
      next.to = incoming.destination
    }
    if (incoming.date) {
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(incoming.date) ||
        incoming.date < day() ||
        incoming.date > day(60) ||
        !Number.isFinite(Date.parse(incoming.date)) ||
        new Date(incoming.date).toISOString().slice(0, 10) !== incoming.date
      )
        return { ok: false, error: 'INVALID_DEPARTURE_DATE' }
      next.date = incoming.date
    }
    if (incoming.tripId) {
      if (!futaTrips.some((t) => t.id === incoming.tripId && !t.soldOut))
        return { ok: false, error: 'UNKNOWN_TRIP' }
      next = {
        ...next,
        tripId: incoming.tripId,
        seats: [],
        pickup: '',
        dropoff: '',
        step: 'seats',
      }
    }
    if (incoming.seats) next.seats = incoming.seats
    if (incoming.step) {
      if (!['search', 'trips', 'seats', 'review'].includes(incoming.step))
        return { ok: false, error: 'INVALID_UI_STEP' }
      next.step = incoming.step === 'review' ? 'stops' : (incoming.step as BusStep)
    }
    if (next.step !== 'search' && (!next.from || !next.to || next.from === next.to))
      return { ok: false, error: 'SELECT_ROUTE_FIRST' }
    if (
      (next.step === 'seats' || next.step === 'stops') &&
      (!futaTrips.some((t) => t.id === next.tripId && !t.soldOut) ||
        !(next.from === cities[0] || next.to === cities[0]))
    )
      return { ok: false, error: 'TRIP_UNAVAILABLE' }
    if ((incoming.seats?.length || next.step === 'stops') && !validSeats(next))
      return { ok: false, error: 'SEAT_UNAVAILABLE' }
    setDraft(next)
    return { ok: true, state: stateFor(next) }
  })
  function search() {
    if (draft.from === draft.to) {
      setError('Điểm đi và điểm đến cần khác nhau.')
      return
    }
    setError('')
    setSearchedAt(Date.now())
    setLoading(true)
    timer.current = setTimeout(() => {
      setLoading(false)
      patch({ step: 'trips', tripId: '', seats: [], pickup: '', dropoff: '' })
    }, 250)
  }
  function toggleSeat(id: string) {
    if (draft.seats.includes(id)) patch({ seats: draft.seats.filter((s) => s !== id) })
    else if (draft.seats.length < 6) patch({ seats: [...draft.seats, id] })
    else setError('Mỗi lần đặt tối đa 6 chỗ.')
  }
  function save() {
    if (submitted.current) return
    if (!validSeats() || !pickup || !dropoff || !trip) {
      setError('Bạn kiểm tra lại chuyến, chỗ và điểm đón trả nhé.')
      return
    }
    submitted.current = true
    onSave({
      id: `MIMI-FUTA-${crypto.randomUUID().slice(0, 8)}`,
      kind: 'bus',
      title: `${draft.from} → ${draft.to}`,
      detail: `FUTA Bus Lines · ${draft.date} ${trip.time} · Chỗ ${selected.map((seat) => seat.id).join(', ')} · Đón ${pickup.name} · Trả ${dropoff.name}`,
      amount,
      contact: `${contact.name} · ${contact.phone}${contact.email ? ` · ${contact.email}` : ''}`,
      location: `${pickup.name} → ${dropoff.name}`,
      createdAt: new Date().toISOString(),
      scheduledAt: departure(draft.date, trip.time).toISOString(),
      status: 'saved',
    })
    patch({ step: 'saved' })
  }
  return (
    <section className={ui.flow} aria-label="Đặt vé xe FUTA" data-bus-step={draft.step}>
      <ServiceHeader
        title={titles[draft.step]}
        level={embedded ? 2 : 1}
        action={headerAction}
        headingRef={heading}
        onBack={back}
        backLabel={
          draft.step === 'search' || draft.step === 'saved'
            ? embedded
              ? 'Về danh sách dịch vụ'
              : 'Về trang chủ'
            : 'Quay lại bước trước'
        }
      />
      {!['payment', 'saved'].includes(draft.step) && (
        <BookingSteps
          labels={['Hành trình', 'Chuyến', 'Chỗ', 'Đón trả', 'Kiểm tra']}
          current={Math.max(0, steps.indexOf(draft.step))}
          onSelect={(index) => patch({ step: steps[index]! })}
        />
      )}
      {!['search', 'review', 'saved'].includes(draft.step) && (
        <nav className={ui.context} aria-label="Hành trình đang chọn">
          <button onClick={() => patch({ step: 'search' })}>
            <Icon name="pin" size={14} />
            {draft.from} → {draft.to}
          </button>
          <button onClick={() => patch({ step: 'search' })}>
            {new Date(`${draft.date}T12:00`).toLocaleDateString('vi-VN')}
          </button>
          {trip && draft.step !== 'trips' && (
            <button onClick={() => patch({ step: 'trips' })}>
              {trip.time} · {trip.type}
            </button>
          )}
        </nav>
      )}
      {draft.step === 'search' && (
        <Form
          className={ui.panel}
          onSubmit={(e) => {
            e.preventDefault()
            search()
          }}
        >
          <div className={styles.searchHeading}>
            <h2>Hành trình của bạn</h2>
            <span className={styles.brand}>FUTA Bus Lines</span>
          </div>
          <div className={styles.routeFields}>
            <label className={styles.routeField}>
              <Icon name="origin" size={22} />
              <span className={styles.fieldLabel}>Điểm đi</span>
              <select
                name="origin"
                aria-label="Điểm đi"
                required
                value={draft.from}
                onChange={(e) => editRoute({ from: e.target.value })}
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
              onClick={() => editRoute({ from: draft.to, to: draft.from })}
            >
              <Icon name="swap" size={20} />
            </button>
            <label className={`${styles.routeField} ${styles.destination}`}>
              <Icon name="pin" size={22} />
              <span className={styles.fieldLabel}>Điểm đến</span>
              <select
                name="destination"
                aria-label="Điểm đến"
                required
                value={draft.to}
                onChange={(e) => editRoute({ to: e.target.value })}
              >
                <option value="">Bạn muốn đi đâu?</option>
                {cities.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <FieldError name="destination" />
            </label>
          </div>
          <label className={`${styles.routeField} ${styles.dateField}`}>
            <Icon name="calendar" size={22} />
            <span className={styles.fieldLabel}>Ngày đi</span>
            <input
              name="departureDate"
              aria-label="Ngày đi"
              type="date"
              required
              min={day()}
              max={day(60)}
              value={draft.date}
              onChange={(e) => editRoute({ date: e.target.value })}
            />
            <FieldError name="departureDate" />
          </label>
          {error && (
            <p role="alert" className={ui.error}>
              {error}
            </p>
          )}
          <div className={styles.searchFooter}>
            <button className="primary-button" type="submit" disabled={loading}>
              <Icon name="search" size={18} />
              {loading ? 'Đang tìm…' : 'Tìm chuyến'}
            </button>
          </div>
        </Form>
      )}
      {draft.step === 'trips' && (
        <>
          <div className={styles.filters}>
            <label>
              <span>
                <Icon name="clock" size={14} /> Giờ đi
              </span>
              <select
                aria-label="Lọc giờ đi"
                value={hour}
                onChange={(e) => setHour(e.target.value)}
              >
                <option value="all">Tất cả</option>
                <option value="day">Trước 18:00</option>
                <option value="night">Từ 18:00</option>
              </select>
            </label>
            <label>
              <span>
                <Icon name="bus" size={14} /> Loại xe
              </span>
              <select
                aria-label="Lọc loại xe"
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                <option value="all">Tất cả</option>
                <option value="34">Limousine 34 giường</option>
                <option value="40">Giường nằm 40 chỗ</option>
              </select>
            </label>
            <label>
              <span>
                <Icon name="swap" size={14} /> Sắp xếp
              </span>
              <select
                aria-label="Sắp xếp chuyến"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="time">Giờ đi sớm nhất</option>
                <option value="price">Giá tăng dần</option>
              </select>
            </label>
          </div>
          <div className={ui.spread}>
            <span className={ui.note}>{filtered.length} chuyến</span>
            {(hour !== 'all' || type !== 'all') && (
              <button
                className="text-button"
                onClick={() => {
                  setHour('all')
                  setType('all')
                }}
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
          {filtered.length ? (
            filtered.map((item) => {
              const hours =
                draft.to === 'Đà Lạt' || draft.from === 'Đà Lạt'
                  ? item.duration
                  : draft.to === 'Cần Thơ' || draft.from === 'Cần Thơ'
                    ? 3.5
                    : 2.5
              const arrivalTime = clockAt(draft.date, item.time, hours * 60)
              return (
                <article className={`${ui.panel} ${styles.trip}`} key={item.id}>
                  <div className={styles.timeline}>
                    <div className={styles.timelineStop}>
                      <strong>{item.time}</strong>
                      <i className={styles.originMarker} aria-hidden="true" />
                      <span>{draft.from}</span>
                    </div>
                    <div className={styles.travelTime}>
                      {Math.floor(hours)} giờ
                      {hours % 1 ? ` ${Math.round((hours % 1) * 60)} phút` : ''}
                    </div>
                    <div className={`${styles.timelineStop} ${styles.arrival}`}>
                      <strong>
                        {arrivalTime.slice(0, 5)}
                        {arrivalTime.includes('+1') && <small>+1 ngày</small>}
                      </strong>
                      <Icon name="pin" size={22} />
                      <span>{draft.to}</span>
                    </div>
                  </div>
                  <div className={styles.fare}>
                    <strong>{money(item.price)}</strong>
                    <span>
                      {item.soldOut
                        ? 'Hết chỗ'
                        : `${busLayout(item).filter((s) => !s.occupied).length} chỗ trống`}
                    </span>
                  </div>
                  <div className={styles.operator}>
                    <div className={styles.coachArt}>
                      <img src={coachArt} alt="Minh họa xe khách" width={1728} height={1024} />
                    </div>
                    <div>
                      <strong>Phương Trang</strong>
                      <p>{item.type}</p>
                      <small>
                        <Icon name="bus" size={13} /> FUTA Bus Lines
                      </small>
                    </div>
                  </div>
                  <button
                    className={`soft-button ${styles.chooseTrip}`}
                    disabled={item.soldOut}
                    onClick={() => {
                      setFloor(0)
                      patch({ tripId: item.id, seats: [], pickup: '', dropoff: '', step: 'seats' })
                    }}
                  >
                    {item.soldOut ? 'Hết chỗ' : 'Chọn chuyến'} <Icon name="arrowRight" size={16} />
                  </button>
                </article>
              )
            })
          ) : (
            <div className={`${ui.panel} ${ui.empty}`}>
              <Icon name="search" size={30} />
              <h2>
                {available.length
                  ? 'Không có chuyến khớp bộ lọc'
                  : 'Chưa có chuyến cho hành trình này'}
              </h2>
              <button
                className="soft-button"
                onClick={() =>
                  available.length ? (setHour('all'), setType('all')) : patch({ step: 'search' })
                }
              >
                {available.length ? 'Xóa bộ lọc' : 'Đổi hành trình'}
              </button>
            </div>
          )}
        </>
      )}
      {draft.step === 'seats' && trip && (
        <div className={`${ui.panel} ${styles.seatPanel}`}>
          <div className={ui.spread}>
            <h2>{trip.type}</h2>
            <div className={styles.legend}>
              <span>□ Giường · {money(trip.price)}</span>
              <span>▣ Đang chọn</span>
              <span>■ Đã đặt</span>
            </div>
          </div>
          <div className={`${ui.filters} ${styles.floorTabs}`}>
            <button aria-pressed={floor === 0} onClick={() => setFloor(0)}>
              Tầng dưới
            </button>
            <button aria-pressed={floor === 1} onClick={() => setFloor(1)}>
              Tầng trên
            </button>
          </div>
          <div className={styles.floors}>
            {[0, 1].map((level) => (
              <div key={level} className={styles.bus} data-hidden={floor !== level}>
                <p className={styles.floorHeading}>
                  <span className={styles.driver}>
                    {level === 0 && <Icon name="steeringWheel" size={22} />}
                  </span>
                  <span>{level === 0 ? 'Tầng dưới' : 'Tầng trên'}</span>
                </p>
                <div className={styles.beds} data-capacity={trip.capacity}>
                  {layout
                    .filter((s) => s.floor === level)
                    .map((s) => (
                      <button
                        key={s.id}
                        style={{ gridRow: s.row, gridColumn: s.column }}
                        disabled={s.occupied}
                        aria-label={`Chỗ ${s.id}${s.occupied ? ', đã đặt' : ''}`}
                        aria-pressed={draft.seats.includes(s.id)}
                        onClick={() => toggleSeat(s.id)}
                      >
                        <strong>{s.id}</strong>
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
          {error && (
            <p role="alert" className={ui.error}>
              {error}
            </p>
          )}
          <div className={`${ui.footer} ${styles.seatFooter}`}>
            <div className={styles.seatSummary} aria-live="polite" aria-atomic="true">
              <p>
                {selected.length
                  ? `${selected.length} chỗ · ${selected.map((seat) => seat.id).join(', ')}`
                  : 'Chưa chọn chỗ'}
              </p>
              <div className={styles.seatTotal}>
                <span>Tổng tiền</span>
                <strong>{money(amount)}</strong>
              </div>
            </div>
            <button
              className="primary-button"
              disabled={!validSeats()}
              onClick={() => patch({ step: 'stops' })}
            >
              Chọn điểm đón trả <Icon name="arrowRight" size={17} />
            </button>
          </div>
        </div>
      )}
      {draft.step === 'stops' && trip && (
        <div className={ui.panel}>
          <div className={styles.stops}>
            <div>
              <h2>Điểm đón</h2>
              <div className={ui.stack}>
                {(points[draft.from] ?? []).map((p) => (
                  <button
                    className={ui.choice}
                    key={p.id}
                    aria-pressed={draft.pickup === p.id}
                    onClick={() => patch({ pickup: p.id })}
                  >
                    <strong>
                      {clockAt(draft.date, trip.time, p.offset)} · {p.name}
                    </strong>
                    <small>{p.address}</small>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h2>Điểm trả</h2>
              <div className={ui.stack}>
                {(points[draft.to] ?? []).map((p) => (
                  <button
                    className={ui.choice}
                    key={p.id}
                    aria-pressed={draft.dropoff === p.id}
                    onClick={() => patch({ dropoff: p.id })}
                  >
                    <strong>{p.name}</strong>
                    <small>
                      {clockAt(draft.date, trip.time, duration * 60 + p.offset)} dự kiến ·{' '}
                      {p.address}
                    </small>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className={ui.footer}>
            <button
              className="primary-button"
              disabled={!pickup || !dropoff}
              onClick={() => patch({ step: 'review' })}
            >
              Tiếp tục <Icon name="arrowRight" size={17} />
            </button>
          </div>
        </div>
      )}
      {draft.step === 'review' && trip && (
        <div className={review.layout}>
          <section className={review.card} aria-labelledby="bus-review-title">
            <div className={review.sectionHeader}>
              <h2 id="bus-review-title">Chuyến đi của bạn</h2>
              <button
                type="button"
                className={review.edit}
                onClick={() => patch({ step: 'trips' })}
              >
                Sửa chuyến <Icon name="chevronRight" size={13} />
              </button>
            </div>
            <div className={review.identity}>
              <div>
                <strong>
                  {draft.from} → {draft.to}
                </strong>
                <p>FUTA Bus Lines · {trip.type}</p>
                <small>
                  {trip.time} · {new Date(`${draft.date}T12:00`).toLocaleDateString('vi-VN')}
                </small>
              </div>
            </div>
            <div className={review.section}>
              <div className={review.sectionHeader}>
                <h3>Chỗ · {selected.length} vé</h3>
                <button
                  type="button"
                  className={review.edit}
                  onClick={() => patch({ step: 'seats' })}
                >
                  Sửa chỗ <Icon name="chevronRight" size={13} />
                </button>
              </div>
              {selected.map((seat) => (
                <div className={review.item} key={seat.id}>
                  <span>
                    <b>{seat.id}</b> · {seat.floor === 0 ? 'Tầng dưới' : 'Tầng trên'}
                  </span>
                  <strong>{money(seat.price)}</strong>
                </div>
              ))}
            </div>
            <div className={review.section}>
              <div className={review.sectionHeader}>
                <h3>Đón & trả</h3>
                <button
                  type="button"
                  className={review.edit}
                  onClick={() => patch({ step: 'stops' })}
                >
                  Sửa điểm đón trả <Icon name="chevronRight" size={13} />
                </button>
              </div>
              <div className={review.stops}>
                {pickup && (
                  <div className={review.stop}>
                    <small>Đón · {clockAt(draft.date, trip.time, pickup.offset)}</small>
                    <strong>{pickup.name}</strong>
                    <p>{pickup.address}</p>
                  </div>
                )}
                {dropoff && (
                  <div className={review.stop}>
                    <small>
                      Trả dự kiến · {clockAt(draft.date, trip.time, duration * 60 + dropoff.offset)}
                    </small>
                    <strong>{dropoff.name}</strong>
                    <p>{dropoff.address}</p>
                  </div>
                )}
              </div>
            </div>
            <dl className={review.amounts}>
              <div className={review.total}>
                <dt>Tổng thanh toán</dt>
                <dd>{money(amount)}</dd>
              </div>
            </dl>
            {onReadReview && (
              <button
                type="button"
                className={`soft-button ${review.readback}`}
                onClick={() =>
                  onReadReview(
                    `Vé xe FUTA từ ${draft.from} đến ${draft.to}. Ngày ${new Date(`${draft.date}T12:00`).toLocaleDateString('vi-VN')}, giờ khởi hành ${trip.time}. ${trip.type}. ${selected.length} chỗ, ${selected.map((seat) => seat.id).join(', ')}. Điểm đón ${pickup?.name ?? 'chưa chọn'}${pickup ? `, lúc ${clockAt(draft.date, trip.time, pickup.offset)}` : ''}. Điểm trả ${dropoff?.name ?? 'chưa chọn'}${dropoff ? `, dự kiến ${clockAt(draft.date, trip.time, duration * 60 + dropoff.offset)}` : ''}. Tổng tiền ${money(amount)}. ${contact.name ? `Hành khách ${contact.name}.` : ''} ${contact.phone ? `Số điện thoại ${contact.phone}.` : ''} Bạn có thể sửa lựa chọn trước khi tiếp tục.`,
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
                if (!validSeats() || !pickup || !dropoff) {
                  setError('Bạn kiểm tra lại chỗ và điểm đón trả nhé.')
                  return
                }
                submitted.current = false
                patch({ step: 'payment' })
              }}
            >
              <h2>Thông tin hành khách</h2>
              <div className={review.fields}>
                <label>
                  Họ tên
                  <input
                    name="passenger"
                    aria-label="Họ tên"
                    required
                    maxLength={60}
                    value={contact.name}
                    onChange={(e) => setContact({ ...contact, name: e.target.value })}
                  />
                  <FieldError name="passenger" />
                </label>
                <label>
                  Số điện thoại nhận vé
                  <input
                    name="phone"
                    aria-label="Số điện thoại nhận vé"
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
              aria-labelledby="bus-contact-title"
            >
              <h2 id="bus-contact-title">Thông tin hành khách</h2>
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
          <h2>Lưu lựa chọn</h2>
          <div className={ui.spread}>
            <span>Ví tiện ích</span>
            <strong className={ui.price}>{money(amount)}</strong>
          </div>
          <p className={ui.muted}>Lưu lựa chọn vào Ví tiện ích. Bạn chưa bị tính phí.</p>
          {error && (
            <p role="alert" className={ui.error}>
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
          image={coachArt}
          title={`${draft.from} → ${draft.to}`}
          subtitle={`FUTA · ${new Date(`${draft.date}T12:00`).toLocaleDateString('vi-VN')} · ${trip?.time ?? ''}`}
          details={`Chỗ ${selected.map((seat) => seat.id).join(', ')}`}
          amount={amount}
          description="Đã lưu lựa chọn. Vé lên xe chưa được phát hành."
          primaryLabel="Xem trong Ví tiện ích"
          onPrimary={onTickets}
          secondaryLabel="Tìm chuyến khác"
          onSecondary={() => setDraft(emptyFutaDraft())}
        />
      )}
    </section>
  )
}
