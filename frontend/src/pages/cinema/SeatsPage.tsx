import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { Icon } from '@/shared/ui/Icon'
import { Avatar } from '@/shared/ui/Brand'
import { movies, money, seatPrice } from '@/mocks/catalog'
import { seatRows, reservedSeats, findAdjacentSeats } from '@/features/cinema/seatSelection'
export function SeatsPage() {
  const { booking, setBooking, go, notify } = useApp()
  const [count, setCount] = useState(2)
  const movie = movies.find((item) => item.id === booking.movieId) ?? movies[0]!
  function toggle(seat: string) {
    if (booking.seats.includes(seat))
      setBooking({ ...booking, seats: booking.seats.filter((item) => item !== seat) })
    else if (booking.seats.length < 10) setBooking({ ...booking, seats: [...booking.seats, seat] })
    else notify('Bạn có thể chọn tối đa 10 ghế trong bản trải nghiệm.')
  }
  function suggest() {
    const seats = findAdjacentSeats(count)
    setBooking({ ...booking, seats })
    notify(
      seats.length
        ? `MiMi đã chọn ${seats.join(', ')} — ${count} ghế liền nhau gần giữa rạp.`
        : 'Không có đủ ghế liền nhau. Bạn thử giảm số người nhé.',
    )
  }
  return (
    <div className="page-stack seats-page">
      <div className="back-heading">
        <button
          className="icon-button"
          onClick={() => go('cinema')}
          aria-label="Quay lại chọn suất"
        >
          <Icon name="arrowLeft" />
        </button>
        <h1>Chọn chỗ ngồi của bạn</h1>
      </div>
      <ol className="booking-steps">
        {['Chọn phim', 'Chọn suất', 'Chọn ghế', 'Thanh toán'].map((step, i) => (
          <li key={step} className={i <= 2 ? 'done' : ''}>
            <span>{i < 2 ? <Icon name="check" size={16} /> : i + 1}</span>
            {step}
          </li>
        ))}
      </ol>
      <div className="selected-movie glass">
        <img src={movie.poster} alt={movie.title} />
        <div>
          <h2>{movie.title}</h2>
          <p>
            <Icon name="pin" size={15} />
            {booking.theater}
          </p>
          <p>
            <Icon name="calendar" size={15} />
            Hôm nay, {booking.time} · Phòng 02 · 2D
          </p>
        </div>
      </div>
      <div className="assistant-seat glass">
        <Avatar />
        <div>
          <strong>Để MiMi chọn ghế liền nhau nhé?</strong>
          <p>Ưu tiên vị trí gần trung tâm phòng chiếu.</p>
          <div className="seat-assist-controls">
            <div className="stepper">
              <button
                disabled={count <= 1}
                aria-label="Giảm số người"
                onClick={() => setCount(count - 1)}
              >
                <Icon name="minus" size={16} />
              </button>
              <span>{count} người</span>
              <button
                disabled={count >= 10}
                aria-label="Tăng số người"
                onClick={() => setCount(count + 1)}
              >
                <Icon name="plus" size={16} />
              </button>
            </div>
            <button className="soft-button" onClick={suggest}>
              <Icon name="sparkles" size={17} /> MiMi chọn giúp
            </button>
          </div>
        </div>
      </div>
      <section className="seat-panel glass" aria-label="Sơ đồ ghế">
        <div className="seat-legend">
          <span>
            <i />
            Ghế trống
          </span>
          <span>
            <i className="chosen" />
            Đang chọn
          </span>
          <span>
            <i className="reserved" />
            Đã đặt
          </span>
        </div>
        <div className="cinema-screen">
          <span>Màn hình</span>
        </div>
        <p className="seat-pan-hint">
          <Icon name="arrowRight" size={14} /> Vuốt ngang để xem trọn hàng ghế
        </p>
        <div
          className="seat-map-scroll"
          tabIndex={0}
          role="region"
          aria-label="Ghế theo hàng, cuộn ngang trên màn hình nhỏ"
        >
          <div className="seat-map">
            {seatRows.map((row) => (
              <div className="seat-row" key={row}>
                <span>{row}</span>
                {Array.from({ length: 10 }, (_, i) => `${row}${i + 1}`).map((seat) => (
                  <button
                    key={seat}
                    aria-label={`Ghế ${seat}${reservedSeats.has(seat) ? ', đã đặt' : ''}`}
                    disabled={reservedSeats.has(seat)}
                    aria-pressed={booking.seats.includes(seat)}
                    className={`seat ${booking.seats.includes(seat) ? 'chosen' : ''}`}
                    onClick={() => toggle(seat)}
                  >
                    <span>{seat.slice(1)}</span>
                  </button>
                ))}
                <span>{row}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="seat-note">Sơ đồ ghế mô phỏng · Chưa giữ chỗ tại rạp</p>
      </section>
      <div className="checkout-summary glass">
        <div>
          <small>Ghế đã chọn ({booking.seats.length})</small>
          <strong>{booking.seats.join(', ') || 'Chạm ghế hoặc để MiMi chọn'}</strong>
        </div>
        <strong className="total-price">{money(booking.seats.length * seatPrice)}</strong>
        <button
          className="primary-button full"
          disabled={!booking.seats.length}
          onClick={() => go('checkout')}
        >
          Tiếp tục thanh toán <Icon name="arrowRight" size={19} />
        </button>
      </div>
    </div>
  )
}
