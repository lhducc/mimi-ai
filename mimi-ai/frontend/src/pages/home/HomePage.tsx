import { useApp } from '@/app/AppContext'
import { BrandIllustration } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { movies } from '@/mocks/catalog'
import { MovieCard } from '@/features/cinema/MovieCard'
import { ServiceDirectory } from './ServiceDirectory'
import { HomeHero } from './HomeHero'
export function HomePage() {
  const { go, profile, setBooking, booking, requireLogin, openAssistant } = useApp()
  return (
    <div className="home-page">
      <HomeHero name={profile.name} />
      <button className="ask-bar glass" onClick={openAssistant}>
        <span className="ask-mic">
          <Icon name="mic" />
        </span>
        <span>Hỏi MiMi điều bạn đang cần…</span>
        <span className="ask-spark">
          <Icon name="sparkles" />
        </span>
      </button>
      <ServiceDirectory />
      <section className="cinema-banner">
        <div>
          <span className="small-label">HẸN NHAU Ở RẠP</span>
          <h2>
            Một buổi tối hay,
            <br />
            bắt đầu bằng một lời nói.
          </h2>
          <button className="primary-button small" onClick={() => go('cinema')}>
            Chọn phim cùng MiMi <Icon name="arrowRight" size={17} />
          </button>
        </div>
        <BrandIllustration kind="cinema" />
        <span className="banner-star">✦</span>
      </section>
      <section className="home-movies">
        <div className="section-heading">
          <div>
            <h2>Hôm nay xem gì?</h2>
          </div>
          <button className="text-button" onClick={() => go('cinema')}>
            Xem tất cả <Icon name="chevronRight" size={17} />
          </button>
        </div>
        <div className="movie-grid">
          {movies.map((movie) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              onSelect={() => {
                setBooking({ ...booking, movieId: movie.id, seats: [] })
                try {
                  sessionStorage.setItem('mimi.cinema.requestedMovie', movie.id)
                } catch {
                  /* The service still opens if storage is unavailable. */
                }
                go('cinema')
              }}
            />
          ))}
        </div>
      </section>
      <section className="little-prompt glass">
        <Icon name="heart" />
        <div>
          <strong>
            {profile.name ? 'Góc nhỏ của bạn, MiMi giữ giúp' : 'Làm quen với MiMi nhé'}
          </strong>
          <p>
            {profile.name
              ? 'Xem lại thông tin và những địa chỉ thân quen.'
              : 'Tạo tài khoản để lưu thông tin và những lựa chọn của bạn.'}
          </p>
        </div>
        <button
          className="icon-button"
          aria-label="Mở tài khoản của bạn"
          onClick={() => requireLogin('profile')}
        >
          <Icon name="arrowRight" />
        </button>
      </section>
    </div>
  )
}
