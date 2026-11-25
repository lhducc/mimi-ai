import { useEffect, useRef, useState } from 'react'
import type { DemoOrder } from '@/shared/types/services'
import { useStoredState } from '@/shared/hooks/useStoredState'
import { Form, FieldError } from '@/shared/ui/Form'
import { Icon } from '@/shared/ui/Icon'
import { money } from '@/mocks/catalog'
import { busCities, busSeats, busTrips, localDay, busRequestFields } from './catalog'
import styles from './BusTaskSurface.module.css'

type Props = {
  profile: { name: string; phone: string }
  signedIn: boolean
  onLogin: () => void
  onSave: (order: DemoOrder) => void
  request?: string
  embedded?: boolean
}
type BusDraft = {
  from: string
  to: string
  date: string
  count: number
  selection?: { tripId: string; seats: string[] }
}
export function BusTaskSurface({
  profile,
  signedIn,
  onLogin,
  onSave,
  request = '',
  embedded = false,
}: Props) {
  const Heading = embedded ? 'h2' : 'h1'
  const [draft, setDraft] = useStoredState<BusDraft>(
    'mimi.demo.busDraft',
    {
      from: busCities[0]!,
      to: busCities[1]!,
      date: localDay(1),
      count: 1,
    },
    (saved) => {
      const fields = busRequestFields(request)
      return Object.keys(fields).length ? { ...saved, ...fields, selection: undefined } : saved
    },
  )
  const [step, setStep] = useState<
    'search' | 'loading' | 'trips' | 'seats' | 'review' | 'success' | 'error'
  >(draft.selection && draft.date >= localDay() ? 'review' : 'search')
  const [tripId, setTripId] = useState(draft.selection?.tripId ?? '')
  const [seats, setSeats] = useState<string[]>(draft.selection?.seats ?? [])
  const [contact, setContact] = useState({ name: profile.name, phone: profile.phone })
  const [error, setError] = useState('')
  const [searchedAt, setSearchedAt] = useState(() => Date.now())
  const timer = useRef<number | undefined>(undefined)
  const heading = useRef<HTMLHeadingElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const previousStep = useRef(step)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    if (previousStep.current !== step) heading.current?.focus()
    previousStep.current = step
  }, [step])
  const trips = busTrips.map((item) => ({
    ...item,
    arrival:
      draft.to === 'Vũng Tàu'
        ? item.id === 'morning'
          ? '10:30'
          : item.id === 'night'
            ? '00:30 (+1 ngày)'
            : '20:30'
        : item.arrival,
  }))
  const trip = trips.find((item) => item.id === tripId)
  const empty = draft.to === 'Cần Thơ' || draft.from !== busCities[0]
  function search() {
    if (draft.from === draft.to) {
      setError('Điểm đi và điểm đến cần khác nhau nhé.')
      form.current?.querySelector<HTMLElement>('[name=to]')?.focus()
      return
    }
    if (draft.date < localDay()) {
      setError('Chọn ngày đi từ hôm nay trở đi nhé.')
      return
    }
    setError('')
    setSearchedAt(Date.now())
    setTripId('')
    setSeats([])
    setDraft({ ...draft, selection: undefined })
    setStep('loading')
    timer.current = window.setTimeout(() => setStep('trips'), 450)
  }
  function save() {
    const submittedAt = new Date()
    if (
      !trip ||
      seats.length !== draft.count ||
      draft.date < localDay() ||
      seats.some((seat) => !busSeats.includes(seat) || trip.reserved.includes(seat)) ||
      new Date(`${draft.date}T${trip.time}:00`).getTime() <= submittedAt.getTime()
    ) {
      setError('Thông tin chuyến chưa đầy đủ hoặc ngày đi đã qua. Bạn kiểm tra lại nhé.')
      return
    }
    if (!signedIn) {
      onLogin()
      return
    }
    setDraft({ ...draft, selection: undefined })
    onSave({
      id: `MIMI-XE-${crypto.randomUUID().slice(0, 8)}`,
      kind: 'bus',
      title: `${draft.from} → ${draft.to}`,
      detail: `${trip.operator} · ${draft.date} ${trip.time} · Ghế ${seats.join(', ')}`,
      amount: trip.price * seats.length,
      createdAt: submittedAt.toISOString(),
      scheduledAt: new Date(`${draft.date}T${trip.time}:00`).toISOString(),
      status: 'saved',
      contact: `${contact.name} · ${contact.phone}`,
      location: 'Bến xe MiMi · TP. Hồ Chí Minh (điểm đón mô phỏng)',
    })
    setStep('success')
  }
  return (
    <section className={styles.surface} aria-label="Đặt vé xe demo">
      <header className={embedded ? styles.srOnly : styles.heading}>
        {!embedded && (
          <span className={styles.badge}>
            <Icon name="ticket" size={17} /> Vé xe · Demo
          </span>
        )}
        <Heading ref={heading} tabIndex={-1}>
          {
            {
              search: 'Mình đi đâu tiếp nhỉ?',
              loading: 'Đang tìm chuyến…',
              trips: 'Chọn chuyến hợp với bạn',
              seats: 'Chọn chỗ cho chuyến đi',
              review: 'Kiểm tra chuyến đi',
              success: 'Đã giữ lựa chọn của bạn',
              error: 'Chưa tải được chuyến',
            }[step]
          }
        </Heading>
        {!embedded && <p>Dữ liệu mô phỏng · Chưa giữ chỗ, phát hành vé hoặc thanh toán.</p>}
      </header>
      {step !== 'search' && step !== 'success' && (
        <button
          className="text-button"
          onClick={() => {
            window.clearTimeout(timer.current)
            setStep('search')
            setError('')
          }}
        >
          <Icon name="arrowLeft" size={17} /> Đổi hành trình
        </button>
      )}
      {step === 'search' && (
        <Form
          ref={form}
          className={`glass ${styles.form}`}
          onSubmit={(e) => {
            e.preventDefault()
            search()
          }}
        >
          <div className={styles.fields}>
            <label>
              Điểm đi
              <select
                name="from"
                value={draft.from}
                onChange={(e) => {
                  setError('')
                  setDraft({ ...draft, from: e.target.value })
                }}
              >
                {busCities.map((city) => (
                  <option key={city}>{city}</option>
                ))}
              </select>
            </label>
            <label>
              Điểm đến
              <select
                name="to"
                aria-invalid={error && draft.from === draft.to ? true : undefined}
                aria-describedby={error && draft.from === draft.to ? 'bus-route-error' : undefined}
                value={draft.to}
                onChange={(e) => {
                  setError('')
                  setDraft({ ...draft, to: e.target.value })
                }}
              >
                {busCities.map((city) => (
                  <option key={city}>{city}</option>
                ))}
              </select>
              {error && draft.from === draft.to && (
                <p id="bus-route-error" role="alert">
                  {error}
                </p>
              )}
            </label>
            <label>
              Ngày đi
              <input
                name="date"
                type="date"
                required
                min={localDay()}
                value={draft.date}
                onChange={(e) => {
                  setError('')
                  setDraft({ ...draft, date: e.target.value })
                }}
              />
              <FieldError name="date" />
            </label>
            <label>
              Số hành khách
              <select
                name="count"
                value={draft.count}
                onChange={(e) => setDraft({ ...draft, count: Number(e.target.value) })}
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} người
                  </option>
                ))}
              </select>
            </label>
          </div>
          {!embedded && (
            <p className="data-note">
              Có chuyến mẫu từ TP. Hồ Chí Minh đến Đà Lạt / Vũng Tàu. Các tuyến khác minh họa trạng
              thái chưa có chuyến.
            </p>
          )}
          {error && draft.from !== draft.to && <p role="alert">{error}</p>}
          <button className="primary-button" type="submit">
            Tìm chuyến <Icon name="search" size={18} />
          </button>
        </Form>
      )}
      {step === 'loading' && (
        <p role="status" className={styles.notice}>
          MiMi đang tìm chuyến cho bạn…
        </p>
      )}
      {step === 'trips' &&
        (empty ? (
          <div className={`glass ${styles.notice}`}>
            <Icon name="calendar" size={35} />
            <h3>Chưa có chuyến phù hợp</h3>
            <p>Thử đổi hành trình hoặc ngày đi nhé.</p>
            <button className="soft-button" onClick={() => setStep('search')}>
              Chọn hành trình khác
            </button>
          </div>
        ) : (
          <div className={styles.trips}>
            <p>
              {draft.from} → {draft.to} · {draft.date} · {draft.count} người
            </p>
            {trips.map((item) => (
              <article key={item.id} className={`glass ${styles.trip}`}>
                <div>
                  <h3>
                    {item.time} → {item.arrival}
                  </h3>
                  <p>
                    {item.operator} · {item.type}
                  </p>
                  <small>
                    {item.id === 'full'
                      ? 'Hết chỗ trong dữ liệu demo'
                      : `${busSeats.length - item.reserved.length} chỗ mẫu còn trống`}
                  </small>
                </div>
                <div>
                  <strong>{money(item.price)} / người</strong>
                  <button
                    className="soft-button"
                    disabled={
                      item.id === 'full' ||
                      new Date(`${draft.date}T${item.time}:00`).getTime() <= searchedAt
                    }
                    onClick={() => {
                      setDraft({ ...draft, selection: undefined })
                      setTripId(item.id)
                      setSeats([])
                      setStep('seats')
                    }}
                  >
                    Chọn chuyến
                  </button>
                </div>
              </article>
            ))}
            <button className="text-button" onClick={() => setStep('error')}>
              Thử tình huống lỗi tải (demo)
            </button>
          </div>
        ))}
      {step === 'error' && (
        <div className={`glass ${styles.notice}`} role="status">
          <p>Chưa tải được danh sách chuyến. Lựa chọn hành trình vẫn được giữ.</p>
          <button className="primary-button" onClick={search}>
            Thử lại
          </button>
        </div>
      )}
      {step === 'seats' && trip && (
        <div className={`glass ${styles.form}`}>
          <p>
            {trip.operator} · {draft.date} · {trip.time}
          </p>
          <p>
            Chọn đủ {draft.count} chỗ · Đã chọn {seats.length}/{draft.count}
          </p>
          <div className={styles.seats} aria-label="Sơ đồ chỗ mẫu">
            <span>Phía trước xe</span>
            {busSeats.map((seat) => (
              <button
                key={seat}
                className={seats.includes(seat) ? styles.selected : ''}
                disabled={
                  trip.reserved.includes(seat) ||
                  (!seats.includes(seat) && seats.length >= draft.count)
                }
                aria-label={`Chỗ ${seat}${trip.reserved.includes(seat) ? ', đã có người' : ''}`}
                aria-pressed={seats.includes(seat)}
                onClick={() =>
                  setSeats(
                    seats.includes(seat) ? seats.filter((s) => s !== seat) : [...seats, seat],
                  )
                }
              >
                {seat}
              </button>
            ))}
          </div>
          <small>Ô mờ: không thể chọn · Ô tím: bạn đã chọn</small>
          <div className={styles.actions}>
            <button className="soft-button" onClick={() => setStep('trips')}>
              Đổi chuyến
            </button>
            <button
              className="primary-button"
              disabled={seats.length !== draft.count}
              onClick={() => {
                setError('')
                setDraft({ ...draft, selection: { tripId, seats } })
                setStep('review')
              }}
            >
              Xem lại · {money(trip.price * seats.length)}
            </button>
          </div>
        </div>
      )}
      {step === 'review' && trip && (
        <Form
          className={`glass ${styles.form}`}
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <h3>
            {draft.from} → {draft.to}
          </h3>
          <p>
            {trip.operator} · {draft.date} · {trip.time}
          </p>
          <p>
            Ghế {seats.join(', ')} · {draft.count} người
          </p>
          <p>Đón tại bến xe MiMi (mô phỏng). Vui lòng có mặt trước giờ đi 30 phút.</p>
          <div className={styles.fields}>
            <label>
              Tên hành khách
              <input
                name="passenger"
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
                type="tel"
                required
                pattern="0[0-9]{9}"
                data-pattern-message="Nhập số điện thoại 10 chữ số, bắt đầu bằng 0 nhé."
                value={contact.phone}
                onChange={(e) => setContact({ ...contact, phone: e.target.value })}
              />
              <FieldError name="phone" />
            </label>
          </div>
          <strong>Tổng dự kiến: {money(trip.price * seats.length)}</strong>
          {error && <p role="alert">{error}</p>}
          <p className="data-note">
            Chỉ lưu lựa chọn demo vào Ví tiện ích. Chưa kết nối nhà xe hoặc MoMo.
          </p>
          <div className={styles.actions}>
            <button type="button" className="soft-button" onClick={() => setStep('seats')}>
              Sửa chỗ
            </button>
            <button
              className="primary-button"
              type={signedIn ? 'submit' : 'button'}
              onClick={() => {
                if (!signedIn) onLogin()
              }}
            >
              {signedIn ? 'Lưu vé xe demo' : 'Đăng nhập để lưu'}
            </button>
          </div>
        </Form>
      )}
      {step === 'success' && (
        <div className={`glass ${styles.notice}`} role="status">
          <Icon name="check" size={38} />
          <p>Bạn có thể xem lại trong Ví tiện ích. Đây chưa phải vé lên xe.</p>
          <button
            className="soft-button"
            onClick={() => {
              setStep('search')
              setSeats([])
            }}
          >
            Tìm chuyến khác
          </button>
        </div>
      )}
    </section>
  )
}
