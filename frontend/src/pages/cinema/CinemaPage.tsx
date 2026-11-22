import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { Avatar } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { movies, theaters, showtimes } from '@/mocks/catalog'
import { MovieCard } from '@/features/cinema/MovieCard'
export function CinemaPage() {
  const { booking, setBooking, requireLogin } = useApp()
  const [filter, setFilter] = useState('Tất cả')
  const movie = movies.find((item) => item.id === booking.movieId) ?? movies[0]!
  const filtered = movies.filter((item) => filter === 'Tất cả' || item.genre.includes(filter))
  return (
    <div className="page-stack">
      <div className="page-heading">
        <span className="eyebrow">MIMI CINEMA</span>
        <h1>Một chiếc hẹn với điện ảnh</h1>
        <p>Chọn bộ phim bạn thích, MiMi tìm chỗ ngồi phù hợp.</p>
      </div>
      <div className="assistant-message">
        <Avatar />
        <p>
          Mình đã chọn vài bộ phim cho bạn nè. Bạn muốn một chuyến phiêu lưu hay một chút vui vẻ?
        </p>
      </div>
      <div className="filter-row" aria-label="Lọc thể loại">
        {['Tất cả', 'Hoạt hình', 'Hành động', 'Khoa học viễn tưởng'].map((item) => (
          <button
            key={item}
            className={`chip ${filter === item ? 'active' : ''}`}
            aria-pressed={filter === item}
            onClick={() => setFilter(item)}
          >
            {item === 'Tất cả' && <Icon name="sparkles" size={16} />}
            {item}
          </button>
        ))}
      </div>
      <div className="movie-grid">
        {filtered.map((item) => (
          <MovieCard
            key={item.id}
            movie={item}
            selected={booking.movieId === item.id}
            onSelect={() => setBooking({ ...booking, movieId: item.id, seats: [] })}
          />
        ))}
      </div>
      <section className="booking-options glass">
        <div className="section-heading">
          <h2>
            <Icon name="pin" /> Chọn rạp của bạn
          </h2>
          <span className="muted">TP. Hồ Chí Minh</span>
        </div>
        <div className="theater-list">
          {theaters.map((theater, i) => (
            <button
              key={theater}
              className={booking.theater === theater ? 'selected' : ''}
              aria-pressed={booking.theater === theater}
              onClick={() => setBooking({ ...booking, theater, seats: [] })}
            >
              <span>
                <strong>{theater}</strong>
                <small>{['Quận 1', 'Quận 1', 'Thành phố Thủ Đức'][i]}</small>
              </span>
              <span className="radio-dot" />
            </button>
          ))}
        </div>
        <h2 className="option-title">
          <Icon name="calendar" /> Chọn suất chiếu
        </h2>
        <p className="muted">Hôm nay · Suất chiếu minh họa</p>
        <div className="showtime-grid">
          {showtimes.map((time) => (
            <button
              key={time}
              aria-pressed={booking.time === time}
              className={`chip ${booking.time === time ? 'active' : ''}`}
              onClick={() => setBooking({ ...booking, time, seats: [] })}
            >
              {time}
            </button>
          ))}
        </div>
        <button className="primary-button full" onClick={() => requireLogin('seats')}>
          Chọn ghế · {movie.title} <Icon name="arrowRight" size={19} />
        </button>
      </section>
    </div>
  )
}
