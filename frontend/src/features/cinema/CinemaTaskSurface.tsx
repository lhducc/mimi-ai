import { useEffect, useId, useRef, useState } from 'react'
import type { Booking } from './types'
import { movies, theaters, money, seatPrice } from '@/mocks/catalog'
import { cinemaSessions, adjacentSeatsForSession } from '@/mocks/cinemaSessions'
import { seatRows } from './seatSelection'
import { Icon } from '@/shared/ui/Icon'
import styles from './CinemaTaskSurface.module.css'

// The supported cinema UI catalog. Data and actions are separate from rendering.
export type CinemaSurface = {
  kind: 'theaters' | 'movies' | 'times' | 'seats' | 'review'
  compare?: boolean
  requestedMovie?: string
  count: number
}
type Props = {
  surface: CinemaSurface
  booking: Booking
  onTheater: (theater: string) => void
  onMovie: (id: string) => void
  onTime: (time: string) => void
  onSeat: (seat: string) => void
  onCount: (count: number) => void
  onSuggest: () => void
  onCompare: () => void
  onNavigate: (step: CinemaSurface['kind']) => void
  onCheckout: () => void
}
export function CinemaTaskSurface({
  surface,
  booking,
  onTheater,
  onMovie,
  onTime,
  onSeat,
  onCount,
  onSuggest,
  onCompare,
  onNavigate,
  onCheckout,
}: Props) {
  const movie = movies.find((movie) => movie.id === booking.movieId) ?? movies[0]!
  const sessions = cinemaSessions(movie.id, booking.theater)
  const current = sessions.find((session) => session.time === booking.time)
  const best = sessions
    .filter(
      (session) =>
        adjacentSeatsForSession(movie.id, booking.theater, session.time, surface.count).length,
    )
    .sort((a, b) => b.available - a.available)[0]
  const kind = surface.kind
  const seatScroll = useRef<HTMLDivElement>(null)
  const [seatOverflow, setSeatOverflow] = useState(false)
  const seatHintId = useId()
  useEffect(() => {
    const element = seatScroll.current
    if (kind !== 'seats' || !element) return
    const observer = new ResizeObserver(() => {
      setSeatOverflow(element.scrollWidth > element.clientWidth + 1)
    })
    observer.observe(element)
    if (element.firstElementChild) observer.observe(element.firstElementChild)
    return () => observer.disconnect()
  }, [kind])
  return (
    <div className={styles.surface} data-surface={`cinema.${kind}`}>
      {kind === 'theaters' && (
        <>
          <div className={styles.theaters}>
            {theaters.map((theater, index) => (
              <button key={theater} onClick={() => onTheater(theater)}>
                <div className={styles.theaterArt}>
                  <Icon name="film" size={38} />
                  <span>0{index + 1}</span>
                </div>
                <span className={styles.eyebrow}>CINESTAR</span>
                <h3>{theater.replace('Cinestar ', '')}</h3>
                <span className={styles.choose}>
                  Chọn rạp này <Icon name="arrowRight" size={18} />
                </span>
              </button>
            ))}
          </div>
        </>
      )}
      {kind === 'movies' && (
        <>
          {surface.requestedMovie && (
            <div className={styles.notice} role="status">
              <Icon name="search" />
              <div>
                <strong>Chưa có {surface.requestedMovie}</strong>
                <p>
                  Danh mục demo chưa có phim này. Bạn có thể chọn một trong ba phim mẫu bên dưới.
                </p>
              </div>
            </div>
          )}
          <div className={styles.movies}>
            {movies.map((item) => (
              <button
                key={item.id}
                className={styles.movie}
                onClick={() => onMovie(item.id)}
                aria-label={`Chọn phim ${item.title}`}
              >
                <img src={item.poster} alt="" />
                <div>
                  <span className={styles.eyebrow}>
                    {item.age} · {item.duration} phút
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.genre}</p>
                  <span className={styles.choose}>
                    Xem lịch chiếu <Icon name="arrowRight" size={17} />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
      {kind === 'times' && (
        <div className={styles.schedule}>
          <div className={styles.filmDetail}>
            <img src={movie.poster} alt={`Poster ${movie.title}`} />
            <div>
              <span className={styles.eyebrow}>
                {movie.age} · {movie.duration} phút
              </span>
              <h3>{movie.title}</h3>
              <p>{movie.genre}</p>
              <p>
                <Icon name="pin" size={16} />
                {booking.theater}
              </p>
              <button className={styles.quiet} onClick={() => onNavigate('movies')}>
                Đổi phim <Icon name="arrowRight" size={16} />
              </button>
            </div>
          </div>
          <div className={styles.scheduleOptions}>
            <span className={styles.eyebrow}>HÔM NAY · 2D PHỤ ĐỀ</span>
            <h3>{surface.compare ? 'So sánh suất chiếu' : 'Suất chiếu'}</h3>
            {sessions.length ? (
              <>
                <div className={surface.compare ? styles.comparisons : styles.times}>
                  {sessions.map((session) => (
                    <button
                      key={session.time}
                      onClick={() => onTime(session.time)}
                      disabled={!session.available}
                      aria-label={`Chọn suất ${session.time}${!session.available ? ', hết chỗ' : ''}`}
                    >
                      <strong>{session.time}</strong>
                      {surface.compare ? (
                        <>
                          <span>{session.available} / 60 ghế trống</span>
                          <meter
                            min={0}
                            max={60}
                            value={session.available}
                            aria-label={`Ghế trống suất ${session.time}`}
                          />
                          <small>
                            {session.available
                              ? adjacentSeatsForSession(
                                  movie.id,
                                  booking.theater,
                                  session.time,
                                  surface.count,
                                ).length
                                ? `Có ${surface.count} ghế liền nhau`
                                : `Chưa đủ ${surface.count} ghế liền nhau`
                              : 'Hết chỗ'}
                          </small>
                          {best?.time === session.time && <em>MiMi gợi ý</em>}
                        </>
                      ) : (
                        <span>{session.available ? 'Chọn suất' : 'Hết chỗ'}</span>
                      )}
                    </button>
                  ))}
                </div>
                {!surface.compare && (
                  <button className={styles.compareButton} onClick={onCompare}>
                    <Icon name="sparkles" size={18} />
                    Suất nào còn nhiều ghế đẹp?
                  </button>
                )}
              </>
            ) : (
              <div className={styles.notice} role="status">
                <Icon name="calendar" />
                <div>
                  <strong>Chưa có suất chiếu phù hợp</strong>
                  <p>Phim này chưa có lịch tại rạp đã chọn trong dữ liệu demo.</p>
                  <button className={styles.quiet} onClick={() => onNavigate('theaters')}>
                    Chọn rạp khác <Icon name="arrowRight" size={17} />
                  </button>
                </div>
              </div>
            )}
            <p className={styles.hint}>Lịch chiếu và ghế là dữ liệu mô phỏng, chưa kết nối rạp.</p>
          </div>
        </div>
      )}
      {kind === 'seats' && (
        <div className={styles.seatLayout}>
          <div className={styles.seatSummary}>
            <h3>{movie.title}</h3>
            <p>
              {booking.theater}
              <br />
              {booking.time} · Hôm nay
            </p>
            <div className={styles.assist}>
              <label>
                Số người{' '}
                <select
                  aria-label="Số người"
                  value={surface.count}
                  onChange={(e) => onCount(Number(e.target.value))}
                >
                  {Array.from({ length: 10 }, (_, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </label>
              <button className={styles.compareButton} onClick={onSuggest}>
                <Icon name="sparkles" size={17} />
                MiMi chọn giúp
              </button>
            </div>
            <div className={styles.total}>
              <span>{booking.seats.join(', ') || 'Chưa chọn ghế'}</span>
              <strong>{money(booking.seats.length * seatPrice)}</strong>
            </div>
            <button
              className="primary-button full"
              disabled={!booking.seats.length}
              onClick={() => onNavigate('review')}
            >
              Xem lại lựa chọn <Icon name="arrowRight" size={17} />
            </button>
            <button className={styles.quiet} onClick={() => onNavigate('times')}>
              Đổi suất chiếu
            </button>
          </div>
          <div className={styles.seatArea}>
            <div className={styles.legend}>
              <span>
                <i className={styles.emptySwatch} aria-hidden="true" />
                Trống
              </span>
              <span>
                <i className={styles.selectedSwatch} aria-hidden="true" />
                Đang chọn
              </span>
              <span>
                <i className={styles.reservedSwatch} aria-hidden="true" />
                Đã đặt
              </span>
            </div>
            <div
              className={styles.seatScroll}
              ref={seatScroll}
              tabIndex={0}
              role="region"
              aria-label="Sơ đồ ghế"
              aria-describedby={seatHintId}
            >
              <div className={styles.seatMap}>
                <div className={styles.screen}>Màn hình</div>
                {seatRows.map((row) => (
                  <div className={styles.row} key={row}>
                    <span>{row}</span>
                    {Array.from({ length: 10 }, (_, i) => row + (i + 1)).map((seat) => (
                      <button
                        key={seat}
                        aria-label={`Ghế ${seat}${current?.reserved.has(seat) ? ', đã đặt' : ''}`}
                        disabled={!current || current.reserved.has(seat)}
                        aria-pressed={booking.seats.includes(seat)}
                        onClick={() => onSeat(seat)}
                      >
                        {seat.slice(1)}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <p className={styles.seatHint} id={seatHintId}>
              Chạm để chọn hoặc đổi ghế.{seatOverflow && <span> Cuộn ngang để xem đủ ghế.</span>}
            </p>
          </div>
        </div>
      )}
      {kind === 'review' && (
        <div className={styles.review}>
          <img src={movie.poster} alt="" />
          <div>
            <span className={styles.eyebrow}>VÉ CỦA BẠN</span>
            <h3>{movie.title}</h3>
            <p>
              {booking.theater} · {booking.time} · Hôm nay
            </p>
            <dl>
              <div>
                <dt>Ghế đã chọn</dt>
                <dd>{booking.seats.join(', ')}</dd>
              </div>
              <div>
                <dt>Tổng tiền</dt>
                <dd>{money(booking.seats.length * seatPrice)}</dd>
              </div>
            </dl>
            <button className={styles.quiet} onClick={() => onNavigate('seats')}>
              Sửa ghế
            </button>
            <p className={styles.hint}>Chưa giữ chỗ tại rạp.</p>
            <button
              className="primary-button full"
              disabled={!booking.seats.length}
              onClick={onCheckout}
            >
              Tiếp tục với lựa chọn này <Icon name="arrowRight" size={17} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
