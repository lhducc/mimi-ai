import { useApp } from '@/app/AppContext'
import { isOnboarded } from '@/features/account/types'
import { useEffect, useRef, useState } from 'react'
import { Brand, Mascot, Wave } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { InstallCard } from '@/pwa/InstallCard'
import { findAdjacentSeats, reservedSeats, seatRows } from '@/features/cinema/seatSelection'
import styles from './LandingPage.module.css'

function SeatPreview() {
  const [count, setCount] = useState(5)
  const [selected, setSelected] = useState(() => findAdjacentSeats(5))
  const [searchedCount, setSearchedCount] = useState(5)
  const [announcement, setAnnouncement] = useState('')
  function findSeats() {
    const result = findAdjacentSeats(count)
    setSelected(result)
    setSearchedCount(count)
    setAnnouncement(`Đã tìm thấy ${count} ghế liền nhau: ${result.join(', ')}.`)
  }
  return (
    <div className={styles.appFrame}>
      <div className={styles.frameBar}>
        <span className={styles.frameDots} aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span>MiMi / Chọn ghế</span>
        <span className={styles.demoTag}>Thử chọn ghế</span>
      </div>
      <div className={styles.previewContent}>
        <div className={styles.previewTitle}>
          <span className={styles.filmMark}>
            <Icon name="film" size={24} />
          </span>
          <div>
            <strong>Chọn ghế</strong>
            <span>Nhóm bạn · Ghế liền nhau · Gần trung tâm</span>
          </div>
        </div>
        <div className={styles.previewScreen}>MÀN HÌNH</div>
        <div
          className={styles.previewMap}
          role="img"
          aria-label={`Sơ đồ chọn ghế, ${searchedCount} ghế được chọn: ${selected.join(', ')}`}
        >
          {seatRows.map((row) => (
            <div key={row} className={styles.previewRow}>
              <b>{row}</b>
              {Array.from({ length: 10 }, (_, index) => `${row}${index + 1}`).map((seat) => (
                <span
                  key={seat}
                  className={`${styles.previewSeat} ${reservedSeats.has(seat) ? styles.reserved : ''} ${selected.includes(seat) ? styles.chosen : ''}`}
                  aria-hidden="true"
                >
                  {seat.slice(1)}
                </span>
              ))}
              <b>{row}</b>
            </div>
          ))}
        </div>
        <div className={styles.previewLegend}>
          <span>
            <i />
            Còn trống
          </span>
          <span>
            <i className={styles.chosen} />
            MiMi chọn
          </span>
          <span>
            <i className={styles.reserved} />
            Đã đặt
          </span>
        </div>
        <div className={styles.previewResult}>
          <Icon name="check" size={20} />
          <div>
            <strong>{searchedCount} ghế cạnh nhau, gần giữa rạp</strong>
            <span>{selected.join(' · ')}</span>
          </div>
          <Icon name="ticket" size={25} />
        </div>
        <div className={styles.tryControls}>
          <fieldset>
            <legend>Thử cho nhóm của bạn</legend>
            <div>
              {[2, 3, 5].map((number) => (
                <button
                  key={number}
                  aria-pressed={count === number}
                  onClick={() => setCount(number)}
                >
                  {number} người
                </button>
              ))}
            </div>
          </fieldset>
          <button className={styles.findButton} onClick={findSeats}>
            <Icon name="sparkles" size={17} />
            MiMi tìm ghế
          </button>
        </div>
        <span className={styles.srOnly} role="status">
          {announcement}
        </span>
      </div>
    </div>
  )
}

export function LandingPage() {
  const { signedIn, profile, openAssistant } = useApp()
  const [menuOpen, setMenuOpen] = useState(false)
  const landingRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = landingRef.current
    if (!root || !('IntersectionObserver' in window)) return
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-revealed', '')
            observer.unobserve(entry.target)
          }
        })
      },
      { root, threshold: 0, rootMargin: '0px 0px -30px 0px' },
    )
    const sections = root.querySelectorAll('main > section:not(:first-child), footer')
    const syncMotion = () => {
      root.classList.toggle(styles.revealReady!, !media.matches)
      if (media.matches) sections.forEach((section) => section.setAttribute('data-revealed', ''))
    }
    sections.forEach((section) => observer.observe(section))
    syncMotion()
    media.addEventListener('change', syncMotion)
    return () => {
      observer.disconnect()
      root.classList.remove(styles.revealReady!)
      media.removeEventListener('change', syncMotion)
    }
  }, [])
  function jump(id: string) {
    setMenuOpen(false)
    const root = landingRef.current
    const section = document.getElementById(id)
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    if (!root || !section) return
    const headerHeight = root.querySelector('header')?.getBoundingClientRect().height ?? 0
    const top =
      id === 'landing-top'
        ? 0
        : root.scrollTop +
          section.getBoundingClientRect().top -
          root.getBoundingClientRect().top -
          headerHeight
    root.scrollTo({ top, behavior })
    section?.focus({ preventScroll: true })
  }
  return (
    <div id="landing-page" className={styles.landing} ref={landingRef}>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('main-content')?.focus()
        }}
      >
        Đến nội dung chính
      </a>
      <header
        className={styles.header}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setMenuOpen(false)
            document.getElementById('landing-menu-toggle')?.focus()
          }
        }}
      >
        <div className={styles.navWrap}>
          <button
            className={styles.logoButton}
            aria-label="MiMi — Đầu trang"
            onClick={() => jump('landing-top')}
          >
            <Brand />
          </button>
          <nav
            id="landing-navigation"
            className={`${styles.nav} ${menuOpen ? styles.navOpen : ''}`}
            aria-label="Giới thiệu MiMi"
          >
            <button
              aria-label="Hỏi MiMi tại màn này"
              onClick={() => {
                setMenuOpen(false)
                openAssistant()
              }}
            >
              <Icon name="mic" size={17} /> Hỏi MiMi
            </button>
            <button onClick={() => jump('landing-platform')}>Đa thiết bị</button>
            <button onClick={() => jump('landing-story')}>MiMi có gì?</button>
            <button onClick={() => jump('landing-everyday')}>Dịch vụ</button>
            <button onClick={() => jump('landing-questions')}>Bạn muốn biết</button>
          </nav>
          <a
            href={signedIn ? (isOnboarded(profile) ? '#home' : '#onboarding') : '#login'}
            className={styles.navCta}
          >
            {signedIn ? (isOnboarded(profile) ? 'Mở MiMi' : 'Thiết lập') : 'Đăng nhập'}{' '}
            <Icon name="arrowRight" size={17} />
          </a>
          <button
            id="landing-menu-toggle"
            className={styles.menuToggle}
            aria-label={menuOpen ? 'Đóng menu' : 'Mở menu'}
            aria-controls="landing-navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <Icon name={menuOpen ? 'close' : 'grid'} size={22} />
          </button>
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>
        <section className={styles.hero} id="landing-top" tabIndex={-1}>
          <div className={`${styles.wrap} ${styles.heroGrid}`}>
            <div className={styles.heroCopy} data-enter="hero">
              <span className={styles.projectTag}>
                <span />
                MiMi · Trợ lý nhỏ của bạn
              </span>
              <h1>
                <span className={styles.headlineLine}>Bạn cứ nói,</span>
                <br />
                <span className={`${styles.headlineLine} ${styles.headlineAccent}`}>MiMi lo!</span>
                <span className={styles.headlineStar} aria-hidden="true">
                  ✦
                </span>
              </h1>
              <p className={styles.heroDescription}>
                Một buổi xem phim, một ly nước yêu thích.
                <br className={styles.desktopBreak} /> Cùng MiMi chọn điều bạn muốn, ngay trong lúc
                trò chuyện.
              </p>
              <div className={styles.heroActions}>
                <InstallCard />
                <button className={styles.secondary} onClick={() => jump('landing-story')}>
                  <Icon name="volume" size={19} />
                  Xem cách MiMi giúp bạn
                </button>
              </div>
              <p className={styles.releaseNote}>
                <span />
                Dùng trên điện thoại, máy tính bảng và máy tính
              </p>
            </div>
            <div className={styles.heroVisual} data-enter="visual">
              <div className={styles.orbit} aria-hidden="true" />
              <div className={styles.orbitInner} aria-hidden="true" />
              <span className={styles.visualStar} aria-hidden="true">
                ✦
              </span>
              <span className={styles.visualStarSmall} aria-hidden="true">
                ✧
              </span>
              <div className={styles.voicePill}>
                <Wave />
                Trò chuyện bằng giọng nói · Sắp có
              </div>
              <Mascot className={styles.heroMascot} />
            </div>
            <button className={styles.scrollHint} onClick={() => jump('landing-platform')}>
              <span>Cùng gặp MiMi</span>
              <Icon name="arrowRight" size={17} />
            </button>
          </div>
        </section>
        <section
          className={`${styles.story} ${styles.platform}`}
          id="landing-platform"
          tabIndex={-1}
        >
          <div className={styles.wrap}>
            <div className={styles.sectionHeading}>
              <span className={styles.sectionLabel}>Ở ĐÂU CŨNG CÓ MIMI</span>
              <h2>
                Một MiMi.
                <br />
                <span>Trên màn hình bạn quen.</span>
              </h2>
              <p>
                Mở MiMi trên điện thoại hay máy tính. Thêm vào màn hình chính để lần sau gặp nhau
                nhanh hơn.
              </p>
            </div>
            <div className={styles.deviceStage}>
              <div className={styles.desktopDevice}>
                <div className={styles.deviceToolbar}>
                  <span aria-hidden="true">● ● ●</span>
                  <span>MiMi · Máy tính</span>
                </div>
                <img
                  src="/showcase/home-desktop.webp"
                  width="1440"
                  height="1000"
                  alt="Giao diện trang chủ MiMi trên máy tính với các dịch vụ xem phim, Jollibee và Highlands"
                  loading="lazy"
                />
              </div>
              <div className={styles.phoneDevice}>
                <img
                  src="/showcase/home-mobile.webp"
                  width="390"
                  height="844"
                  alt="Trang chủ MiMi với bố cục dành riêng cho điện thoại"
                  loading="lazy"
                />
              </div>
            </div>
            <div className={styles.platformList}>
              <span>Điện thoại</span>
              <span>Máy tính bảng</span>
              <span>Máy tính</span>
              <span>Mở ngay, không cần tải</span>
            </div>
          </div>
        </section>
        <section className={styles.story} id="landing-story" tabIndex={-1}>
          <div className={`${styles.wrap} ${styles.voiceGrid}`}>
            <div className={styles.storyCopy}>
              <span className={styles.sectionLabel}>TRÒ CHUYỆN CÙNG MIMI</span>
              <h2>
                Cứ trò chuyện.
                <br />
                <span>Chạm khi bạn muốn.</span>
              </h2>
              <p>Muốn xem phim tối nay hay tìm chỗ cho cả nhóm? Cứ nhắn MiMi điều bạn đang nghĩ.</p>
              <ul className={styles.featureList}>
                <li>
                  <strong>Đổi ý vẫn tiếp tục được</strong>
                  <span>Đổi giờ xem mà không cần chọn lại bộ phim từ đầu.</span>
                </li>
                <li>
                  <strong>Nhắn một câu, chạm để chọn</strong>
                  <span>Vừa trao đổi với MiMi, vừa tự chọn phim, suất chiếu và ghế.</span>
                </li>
              </ul>
              <span className={styles.availability}>
                Hiện có thể nhắn và chạm · Giọng nói đang phát triển
              </span>
              <a className={styles.inlineLink} href="#voice">
                Gặp MiMi <Icon name="arrowRight" size={18} />
              </a>
            </div>
            <div className={styles.productScreenshot}>
              <img
                src="/showcase/voice.webp"
                width="1440"
                height="1000"
                alt="MiMi cùng bạn chọn phim và suất chiếu"
                loading="lazy"
              />
            </div>
          </div>
        </section>
        <section className={`${styles.story} ${styles.dynamic}`} id="landing-dynamic" tabIndex={-1}>
          <div className={`${styles.wrap} ${styles.storyGrid}`}>
            <div className={styles.storyCopy}>
              <span className={styles.sectionLabel}>BẠN NÓI ĐẾN ĐÂU, MIMI HIỆN ĐẾN ĐÓ</span>
              <h2>
                Bạn cần gì,
                <br />
                <span>giao diện hiện điều đó.</span>
              </h2>
              <p>
                Cần chọn phim thì thấy phim. Đến lúc chọn chỗ, sơ đồ ghế xuất hiện ngay trước mắt.
              </p>
              <ol className={styles.storySteps}>
                <li>
                  <span>01</span>
                  <div>
                    <h3>Tìm điều bạn muốn</h3>
                    <p>Chọn phim, giờ xem và chỗ ngồi ngay trong cuộc trao đổi.</p>
                  </div>
                </li>
                <li>
                  <span>02</span>
                  <div>
                    <h3>Chạm để đổi ý, bất cứ lúc nào</h3>
                    <p>Đổi rạp, đổi giờ hay chọn ghế khác mà không phải bắt đầu lại.</p>
                  </div>
                </li>
                <li>
                  <span>03</span>
                  <div>
                    <h3>Bạn luôn là người quyết định</h3>
                    <p>Xem lại thông tin, sửa lựa chọn rồi mới xác nhận.</p>
                  </div>
                </li>
              </ol>
              <a className={styles.inlineLink} href="#voice">
                Thử cùng MiMi <Icon name="arrowRight" size={18} />
              </a>
            </div>
            <SeatPreview />
          </div>
        </section>
        <section className={styles.everyday} id="landing-everyday" tabIndex={-1}>
          <div className={styles.wrap}>
            <div className={styles.sectionHeading}>
              <span className={styles.sectionLabel}>NHỮNG NIỀM VUI QUEN THUỘC</span>
              <h2>
                Một MiMi.
                <br />
                <span>Nhiều nhu cầu mỗi ngày.</span>
              </h2>
              <p>Từ một buổi hẹn ở rạp đến ly cà phê bạn thích. MiMi cùng bạn chọn.</p>
            </div>
            <div className={styles.ecosystemGrid}>
              {(
                [
                  {
                    id: 'cinema',
                    name: 'Vé xem phim',
                    art: 'popcorn',
                    image: 'cinema',
                    status: 'Khám phá',
                    description: 'Hẹn nhau ở rạp. MiMi giúp bạn chọn phim và tìm ghế cạnh nhau.',
                    action: 'Chọn phim cùng MiMi',
                  },
                  {
                    id: 'jollibee',
                    name: 'Jollibee',
                    art: 'jollibee',
                    image: 'jollibee',
                    status: 'Đang phát triển',
                    description:
                      'Một bữa ngon cùng MiMi. Tính năng đang được chuẩn bị, chưa nhận đặt món.',
                    action: 'Khám phá Jollibee',
                  },
                  {
                    id: 'highlands',
                    name: 'Highlands',
                    art: 'highlands',
                    image: 'highlands',
                    status: 'Khám phá',
                    description:
                      'Một ly quen hay thử vị mới? Chọn đồ uống, thêm ghi chú theo ý bạn.',
                    action: 'Khám phá Highlands',
                  },
                ] as const
              ).map((service) => (
                <article className={styles.serviceCard} key={service.id}>
                  <div className={styles.serviceScreenshot}>
                    <img
                      src={`/showcase/${service.image}.webp`}
                      width="1100"
                      height="850"
                      alt={`Giao diện ${service.name} trong MiMi`}
                      loading="lazy"
                    />
                  </div>
                  <div className={styles.serviceCopy}>
                    <div className={styles.serviceTitle}>
                      <span className={styles.availability}>{service.status}</span>
                    </div>
                    <h3>{service.name}</h3>
                    <p>{service.description}</p>
                    <a href={`#${service.id}`} className={styles.inlineLink}>
                      {service.action}
                      <Icon name="arrowRight" size={18} />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className={styles.closing} id="landing-questions" tabIndex={-1}>
        <div className={styles.wrap}>
          <div className={styles.closingGrid}>
            <div className={styles.closingCopy}>
              <span className={styles.sectionLabel}>BẠN LUÔN LÀ NGƯỜI QUYẾT ĐỊNH</span>
              <h2>
                MiMi chuẩn bị.
                <br />
                <span>Bạn xác nhận.</span>
              </h2>
              <p>
                Mọi lựa chọn đều hiện ra để bạn kiểm tra.
                <br />
                Đến bước thanh toán, quyền quyết định là của bạn.
              </p>
              <a href="#home" className={styles.primary}>
                Bắt đầu cùng MiMi <Icon name="arrowRight" size={20} />
              </a>
              <div className={styles.closingMascot}>
                <Mascot pose="listening" />
                <span>
                  MiMi ở đây,
                  <br />
                  khi bạn cần.
                </span>
              </div>
            </div>
            <div className={styles.faq}>
              <h3>Bạn muốn biết thêm?</h3>
              <details open>
                <summary>
                  MiMi có thể giúp mình những gì?
                  <Icon name="plus" size={19} />
                </summary>
                <p>
                  Khám phá phim, chọn suất và ghế ngồi, chuẩn bị lựa chọn đồ uống Highlands.
                  Jollibee đang phát triển; MiMi sẽ tiếp tục mở rộng sang những dịch vụ khác.
                </p>
              </details>
              <details>
                <summary>
                  Dùng MiMi trên những thiết bị nào?
                  <Icon name="plus" size={19} />
                </summary>
                <p>
                  Mở MiMi bằng trình duyệt trên điện thoại, máy tính bảng hoặc máy tính. Bạn cũng có
                  thể thêm MiMi vào màn hình chính để mở nhanh, không cần tìm trên kho ứng dụng.
                </p>
              </details>
              <details>
                <summary>
                  Mình có thể vừa trò chuyện vừa chạm không?
                  <Icon name="plus" size={19} />
                </summary>
                <p>
                  Có nhé. Bạn có thể nhắn MiMi rồi chạm để chọn hoặc đổi ý ngay trên màn hình. MiMi
                  vẫn giữ những gì bạn đã chọn. Trò chuyện bằng giọng nói đang được phát triển.
                </p>
              </details>
              <details>
                <summary>
                  MiMi có tự quyết định thay mình không?
                  <Icon name="plus" size={19} />
                </summary>
                <p>
                  Bạn có thể xem, sửa và kiểm tra lựa chọn trước khi xác nhận. MiMi hỗ trợ chuẩn bị;
                  quyết định cuối cùng luôn thuộc về bạn.
                </p>
              </details>
            </div>
          </div>
          <div className={styles.footerBar}>
            <Brand />
            <span>MiMi · Bạn cứ nói, MiMi lo!</span>
            <span>Trợ lý nhỏ, giúp thật nhiều.</span>
            <button onClick={() => jump('landing-top')}>
              Về đầu trang <Icon name="arrowRight" size={16} />
            </button>
          </div>
        </div>
      </footer>
    </div>
  )
}
