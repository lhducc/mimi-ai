import { useApp } from '@/app/AppContext'
import { Mascot, ProductArt, BrandIllustration } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { movies } from '@/mocks/catalog'
import { MovieCard } from '@/features/cinema/MovieCard'
export function HomePage() {
  const { go, profile, setBooking, booking, requireLogin } = useApp()
  return (
    <div className="home-page">
      <section className="home-hero" aria-labelledby="home-title">
        <div className="hero-copy">
          <span className="eyebrow">
            <span /> TRỢ LÝ AI CỦA BẠN
          </span>
          <h1 id="home-title">
            Chào {profile.name || 'bạn'}! <span className="hello-hand">👋</span>
          </h1>
          <div className="hero-question">
            Hôm nay MiMi có thể
            <br />
            giúp gì cho bạn?
          </div>
        </div>
        <div className="hero-mascot">
          <div className="hero-aura" />
          <span className="hero-star star-one" aria-hidden="true">
            ✦
          </span>
          <span className="hero-star star-two" aria-hidden="true">
            ✧
          </span>
          <Mascot />
          <span className="hero-float float-ticket">
            <Icon name="ticket" size={27} />
          </span>
          <span className="hero-float float-heart">
            <Icon name="heart" size={24} />
          </span>
        </div>
      </section>
      <button className="ask-bar glass" onClick={() => go('voice')}>
        <span className="ask-mic">
          <Icon name="mic" />
        </span>
        <span>Hỏi MiMi điều bạn đang cần…</span>
        <span className="ask-spark">
          <Icon name="sparkles" />
        </span>
      </button>
      <section className="service-section" aria-label="Dịch vụ MiMi">
        <div className="service-grid">
          {(
            [
              { kind: 'jollibee', title: 'Jollibee', page: 'jollibee' },
              { kind: 'popcorn', title: 'Vé xem phim', page: 'cinema' },
              { kind: 'highlands', title: 'Highlands', page: 'highlands' },
              { kind: 'wallet', title: 'Tiện ích của tôi', page: 'tickets' },
            ] as const
          ).map((item) => (
            <button
              key={item.kind}
              aria-label={item.title}
              className="service-card glass"
              onClick={() => go(item.page)}
            >
              <ProductArt kind={item.kind} />
              <span>{item.title}</span>
            </button>
          ))}
        </div>
      </section>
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
