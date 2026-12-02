import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useStoredState } from '@/shared/hooks/useStoredState'
import { useAiSurface } from '@/shared/hooks/useAiSurface'
import type { UiController } from '@/shared/lib/uiActions'
import type { DemoOrder } from '@/shared/types/services'
import { ServiceHeader } from '@/shared/ui/ServiceHeader'
import { BookingSteps } from '@/shared/ui/BookingSteps'
import { BookingOutcome } from '@/shared/ui/BookingOutcome'
import { Form, FieldError } from '@/shared/ui/Form'
import { Icon } from '@/shared/ui/Icon'
import { money } from '@/mocks/catalog'
import {
  branches,
  chains,
  cinemaTotals,
  concessions,
  dateLabel,
  day,
  emptyFilmDraft,
  filmCatalog,
  seatKinds,
  seatsFor,
  sessions,
  type FilmDraft,
  type FilmStep,
} from '@/mocks/cinemaBooking'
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
      if (filmCatalog.some((m) => m.id === requestedMovieId))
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
  const [tab, setTab] = useState('now')
  const [seatFilter, setSeatFilter] = useState('all')
  const [suggestion, setSuggestion] = useState<{
    sessionId: string
    seats: string[]
    reason: string
  } | null>(null)
  const [error, setError] = useState('')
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
  const branch = branches.find((b) => b.id === draft.branchId)
  const movie = filmCatalog.find((m) => m.id === draft.movieId)
  const shows = sessions(draft.branchId, draft.movieId, draft.date)
  const show = shows.find((s) => s.id === draft.sessionId)
  const layout = seatsFor(draft.sessionId)
  const totals = cinemaTotals(draft)
  const visibleSuggestion =
    suggestion?.sessionId === draft.sessionId && !draft.seats.length ? suggestion : null
  const index = Math.max(0, order.indexOf(draft.step))
  const patch = (next: Partial<FilmDraft>) => {
    setError('')
    setDraft({ ...draft, ...next })
  }
  function go(step: FilmStep) {
    patch({ step })
  }
  function back() {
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
  function validSeats(value: FilmDraft) {
    const session = sessions(value.branchId, value.movieId, value.date).find(
      (s) => s.id === value.sessionId,
    )
    const inventory = seatsFor(value.sessionId)
    return (
      !!session &&
      !session.soldOut &&
      value.seats.length > 0 &&
      value.seats.length <= 8 &&
      new Set(value.seats).size === value.seats.length &&
      value.seats.every((id) => inventory.some((s) => s.id === id && !s.occupied))
    )
  }
  function stateFor(value: FilmDraft, proposed: typeof suggestion = suggestion) {
    const activeBranch = branches.find((b) => b.id === value.branchId)
    const activeShows = sessions(value.branchId, value.movieId, value.date)
    const inventory = seatsFor(value.sessionId)
    return {
      chain: value.chain,
      branchId: value.branchId,
      theater: activeBranch?.name ?? null,
      movieId: value.movieId || null,
      date: value.date,
      time: activeShows.find((session) => session.id === value.sessionId)?.time ?? null,
      sessionId: value.sessionId,
      seats: value.seats,
      suggestedSeats:
        proposed?.sessionId === value.sessionId && !value.seats.length ? proposed.seats : [],
      seatInventory: value.sessionId
        ? {
            available: inventory.filter((s) => !s.occupied).map((s) => s.id),
            rows: ['A', 'B', 'C', 'D', 'E', 'F'],
            coupleRows: ['F'],
            screenAt: 'A',
          }
        : null,
      step: value.step,
      availableBranches: branches.map((b) => ({ id: b.id, name: b.name, chain: b.chain })),
      sessions: activeShows,
      showtimeCalendar: value.branchId
        ? filmCatalog.map((movie) => ({
            movieId: movie.id,
            days: Array.from({ length: 7 }, (_, offset) => {
              const date = day(offset)
              return {
                date,
                times: sessions(value.branchId, movie.id, date)
                  .filter((session) => !session.soldOut)
                  .map((session) => session.time),
              }
            }),
          }))
        : [],
    }
  }
  useAiSurface(aiController, 'cinema', stateFor(draft), (incoming) => {
    if (draft.step === 'payment' || draft.step === 'saved')
      return { ok: false, error: 'TASK_NOT_EDITABLE' }
    let next = { ...draft }
    if (incoming.theater) {
      const selected = branches.find((b) => b.name === incoming.theater)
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
    if (incoming.movieId) {
      if (!filmCatalog.some((m) => m.id === incoming.movieId))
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
    if (incoming.date && incoming.date !== next.date) {
      if (!Array.from({ length: 7 }, (_, i) => day(i)).includes(incoming.date))
        return { ok: false, error: 'INVALID_CINEMA_DATE' }
      next = { ...next, date: incoming.date, sessionId: '', seats: [], step: 'time' }
    }
    if (incoming.time) {
      const selected = sessions(next.branchId, next.movieId, next.date).find(
        (s) => s.time === incoming.time && !s.soldOut,
      )
      if (!selected) return { ok: false, error: 'SHOWTIME_UNAVAILABLE' }
      if (next.sessionId !== selected.id)
        next = { ...next, sessionId: selected.id, seats: [], step: 'seat' }
    }
    if (incoming.seats) next = { ...next, seats: incoming.seats }
    if (incoming.suggestedSeats) {
      if (!incoming.suggestionReason || !validSeats({ ...next, seats: incoming.suggestedSeats }))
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
    if ((next.step === 'seat' || next.step === 'review') && !next.sessionId)
      return { ok: false, error: 'SELECT_SHOWTIME_FIRST' }
    if ((incoming.seats?.length || next.step === 'review') && !validSeats(next))
      return { ok: false, error: 'SEAT_UNAVAILABLE' }
    if (incoming.suggestedSeats)
      setSuggestion({
        sessionId: next.sessionId,
        seats: incoming.suggestedSeats,
        reason: incoming.suggestionReason!,
      })
    else if (incoming.seats) setSuggestion(null)
    setDraft(next)
    return {
      ok: true,
      state: stateFor(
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
      ),
    }
  })
  function toggleSeat(id: string) {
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
      <ServiceHeader
        title={titles[draft.step]}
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
            <span className={ui.tag}>TP. Hồ Chí Minh</span>
          </div>
          <div className={ui.choices}>
            {chains.map((chain) => (
              <button
                key={chain}
                className={`${ui.choice} ${styles.chain}`}
                aria-pressed={draft.chain === chain}
                onClick={() => {
                  if (chain !== draft.chain)
                    patch({ chain, branchId: '', sessionId: '', seats: [], snacks: {} })
                }}
              >
                {chain}
              </button>
            ))}
          </div>
          {draft.chain ? (
            <div className={styles.branches}>
              {branches
                .filter((b) => b.chain === draft.chain)
                .map((b) => (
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
        <>
          <div className={ui.filters}>
            <button aria-pressed={tab === 'now'} onClick={() => setTab('now')}>
              Đang chiếu
            </button>
            <button aria-pressed={tab === 'soon'} onClick={() => setTab('soon')}>
              Sắp chiếu
            </button>
          </div>
          {tab === 'now' ? (
            <div className={styles.movies}>
              {filmCatalog.map((m) => (
                <button
                  className={`${ui.panel} ${styles.movie}`}
                  aria-label={`Chọn phim ${m.title}`}
                  aria-pressed={draft.movieId === m.id}
                  key={m.id}
                  onClick={() => {
                    if (m.id !== draft.movieId) patch({ movieId: m.id, sessionId: '', seats: [] })
                    setTab('now')
                  }}
                >
                  <img src={m.poster} alt="" />
                  <span>
                    <strong>{m.title}</strong>
                    <small>
                      {m.age} · {m.duration} phút
                    </small>
                    <small>{m.genre}</small>
                  </span>
                  <Icon name={m.id === draft.movieId ? 'check' : 'plus'} size={18} />
                </button>
              ))}
            </div>
          ) : (
            <div className={`${ui.panel} ${ui.empty}`}>
              <Icon name="calendar" size={30} />
              <h2>Chưa có phim sắp chiếu</h2>
              <button className="soft-button" onClick={() => setTab('now')}>
                Xem phim đang chiếu
              </button>
            </div>
          )}
          {tab === 'now' && (
            <div className={ui.footer}>
              <span className={ui.note}>{movie?.title ?? 'Chọn một phim để xem lịch'}</span>
              <button className="primary-button" disabled={!movie} onClick={() => go('time')}>
                Xem suất chiếu <Icon name="arrowRight" size={18} />
              </button>
            </div>
          )}
        </>
      )}
      {draft.step === 'time' && (
        <div className={ui.panel}>
          <h2>Chọn ngày xem</h2>
          <div className={styles.days}>
            {Array.from({ length: 7 }, (_, i) => (
              <button
                key={i}
                data-date={day(i)}
                aria-pressed={draft.date === day(i)}
                onClick={() => {
                  if (day(i) !== draft.date) patch({ date: day(i), sessionId: '', seats: [] })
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
              </button>
            ))}
          </div>
          <h2 className={styles.spaced}>Suất chiếu</h2>
          {shows.length ? (
            <div className={ui.choices}>
              {shows.map((s) => (
                <button
                  key={s.id}
                  className={ui.choice}
                  aria-pressed={s.id === draft.sessionId}
                  disabled={s.soldOut}
                  onClick={() => {
                    if (s.id !== draft.sessionId) patch({ sessionId: s.id, seats: [] })
                  }}
                >
                  <strong>{s.time}</strong>
                  <small>{s.soldOut ? 'Không còn mở bán' : `${s.format} · ${s.language}`}</small>
                </button>
              ))}
            </div>
          ) : (
            <div className={ui.empty}>
              <p>Chưa có suất cho phim này tại rạp đã chọn.</p>
              <button className="text-button" onClick={() => go('movie')}>
                Chọn phim khác
              </button>
            </div>
          )}
          <div className={ui.footer}>
            <span className={ui.note}>
              {show ? `${show.room} · ${show.language}` : 'Giá vé theo hạng ghế'}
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
            {[{ id: 'all', name: 'Tất cả', price: 0 }, ...seatKinds].map((k) => (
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
              {['A', 'B', 'C', 'D', 'E', 'F'].map((row) => (
                <div className={styles.seatRow} key={row}>
                  <span>{row}</span>
                  {layout
                    .filter((s) => s.row === row)
                    .map((s) => (
                      <button
                        key={s.id}
                        className={styles.seat}
                        data-kind={s.kind}
                        data-suggested={visibleSuggestion?.seats.includes(s.id) || undefined}
                        data-muted={seatFilter !== 'all' && s.kind !== seatFilter}
                        disabled={s.occupied}
                        aria-label={`Ghế ${s.id}${s.kind === 'couple' ? ', ghế đôi' : ''}${s.occupied ? ', đã đặt' : ''}`}
                        aria-pressed={draft.seats.includes(s.id)}
                        onClick={() => toggleSeat(s.id)}
                      >
                        {s.id.slice(1)}
                        {s.kind === 'couple' && <Icon name="heart" size={12} />}
                      </button>
                    ))}
                </div>
              ))}
            </div>
          </div>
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
            {concessions.map((item) => (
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
                      <b>{s.id}</b> · {seatKinds.find((k) => k.id === s.kind)?.name} · {s.capacity}{' '}
                      chỗ
                    </span>
                    <strong>{money(seatKinds.find((k) => k.id === s.kind)!.price)}</strong>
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
                concessions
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
                      concessions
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
    </section>
  )
}
