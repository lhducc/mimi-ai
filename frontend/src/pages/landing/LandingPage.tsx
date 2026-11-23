import { useState } from 'react'
import { Brand, Mascot, Avatar, BrandIllustration, Wave } from '@/shared/ui/Brand'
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
        <span className={styles.demoTag}>Mô phỏng</span>
      </div>
      <div className={styles.previewContent}>
        <div className={styles.previewTitle}>
          <span className={styles.filmMark}>
            <Icon name="film" size={24} />
          </span>
          <div>
            <strong>Một buổi tối ở rạp</strong>
            <span>Nhóm bạn · Ghế liền nhau · Gần trung tâm</span>
          </div>
        </div>
        <div className={styles.previewScreen}>MÀN HÌNH</div>
        <div
          className={styles.previewMap}
          role="img"
          aria-label={`Sơ đồ minh họa, ${searchedCount} ghế được chọn: ${selected.join(', ')}`}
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
        <p className={styles.previewNote}>Dữ liệu minh họa, chưa giữ chỗ tại rạp.</p>
        <span className={styles.srOnly} role="status">
          {announcement}
        </span>
      </div>
    </div>
  )
}

export function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false)
  function jump(id: string) {
    setMenuOpen(false)
    const section = document.getElementById(id)
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    if (id === 'landing-top')
      document.getElementById('landing-page')?.scrollTo({ top: 0, behavior })
    else section?.scrollIntoView({ behavior })
    section?.focus({ preventScroll: true })
  }
  return (
    <div id="landing-page" className={styles.landing}>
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
            <button onClick={() => jump('landing-story')}>MiMi giúp gì?</button>
            <button onClick={() => jump('landing-everyday')}>Một ngày cùng MiMi</button>
            <button onClick={() => jump('landing-questions')}>Bạn muốn biết</button>
          </nav>
          <a href="#home" className={styles.navCta}>
            Mở MiMi <Icon name="arrowRight" size={17} />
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
                <span />Ý tưởng dự thi MoMo TechContest
              </span>
              <h1>
                Bạn cứ nói,
                <br />
                <span>MiMi lo!</span>
                <span className={styles.headlineStar} aria-hidden="true">
                  ✦
                </span>
              </h1>
              <p className={styles.heroDescription}>
                Trợ lý AI voice first cho những việc mỗi ngày.
                <br className={styles.desktopBreak} /> Từ tìm ghế xem phim đến chọn món ngon — bắt
                đầu bằng điều bạn muốn.
              </p>
              <div className={styles.heroActions}>
                <a className={styles.primary} href="#home">
                  Khám phá bản demo <Icon name="arrowRight" size={20} />
                </a>
                <button className={styles.secondary} onClick={() => jump('landing-story')}>
                  <Icon name="volume" size={19} />
                  Xem cách MiMi giúp bạn
                </button>
              </div>
              <p className={styles.releaseNote}>
                <span />
                Bản UI trải nghiệm · Voice và giao dịch đang được phát triển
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
                Một lời nhờ, MiMi lắng nghe
              </div>
              <Mascot className={styles.heroMascot} />
              <div className={styles.speech}>
                <span className={styles.speechIcon}>
                  <Icon name="mic" size={20} />
                </span>
                <p>
                  “MiMi ơi, tìm giúp mình 5 ghế
                  <br />
                  liền nhau tối nay nha!”
                </p>
              </div>
              <span className={styles.heroSignature}>Trợ lý nhỏ, giúp thật nhiều.</span>
            </div>
            <div className={styles.installPlacement}>
              <InstallCard />
            </div>
            <button className={styles.scrollHint} onClick={() => jump('landing-story')}>
              <span>Cùng gặp MiMi</span>
              <Icon name="arrowRight" size={17} />
            </button>
          </div>
        </section>
        <section className={styles.story} id="landing-story" tabIndex={-1}>
          <div className={`${styles.wrap} ${styles.storyGrid}`}>
            <div className={styles.storyCopy}>
              <span className={styles.sectionLabel}>MỘT CUỘC HẸN VỚI ĐIỆN ẢNH</span>
              <h2>
                Cả nhóm đi xem.
                <br />
                <span>Ngồi cùng nhau nhé.</span>
              </h2>
              <p>
                5 người, ghế liền nhau, gần giữa rạp. Thay vì tự dò từng hàng ghế, bạn chỉ cần cho
                MiMi biết mình muốn gì.
              </p>
              <ol className={styles.storySteps}>
                <li>
                  <span>01</span>
                  <div>
                    <h3>Bạn nói điều mình cần</h3>
                    <p>Số người, khoảng giờ và vị trí yêu thích.</p>
                  </div>
                </li>
                <li>
                  <span>02</span>
                  <div>
                    <h3>MiMi tìm lựa chọn phù hợp</h3>
                    <p>Hiện kết quả ngay trên sơ đồ để bạn dễ xem.</p>
                  </div>
                </li>
                <li>
                  <span>03</span>
                  <div>
                    <h3>Bạn xem lại và quyết định</h3>
                    <p>Đổi ghế bằng thao tác trực tiếp khi muốn.</p>
                  </div>
                </li>
              </ol>
              <a className={styles.inlineLink} href="#cinema">
                Thử luồng đặt vé <Icon name="arrowRight" size={18} />
              </a>
            </div>
            <SeatPreview />
          </div>
        </section>
        <section className={styles.everyday} id="landing-everyday" tabIndex={-1}>
          <div className={styles.wrap}>
            <div className={styles.sectionHeading}>
              <span className={styles.sectionLabel}>NHỮNG VIỆC NHỎ, CÓ MIMI</span>
              <h2>
                Một ngày của bạn,
                <br />
                <span>thêm một người đồng hành.</span>
              </h2>
              <p>
                Nói điều bạn muốn. Xem lựa chọn hiện ra.
                <br />
                Chạm để chỉnh, bất cứ khi nào cần.
              </p>
            </div>
            <div className={styles.serviceGrid}>
              <article className={`${styles.serviceCard} ${styles.foodCard}`}>
                <div className={styles.foodVisual}>
                  <BrandIllustration kind="coffeeBreak" />
                  <div className={styles.orderSnippet}>
                    <Icon name="coffee" size={20} />
                    <span>Một ly bạc xỉu, ít ngọt.</span>
                    <Icon name="check" size={18} />
                  </div>
                </div>
                <div className={styles.serviceCopy}>
                  <h3>Highlands, một khoảng nghỉ ngon.</h3>
                  <p>
                    Chọn đồ uống, sửa số lượng, thêm ghi chú. Cùng thử menu Highlands trong bản
                    demo.
                  </p>
                  <a href="#highlands" className={styles.inlineLink}>
                    Thử menu Highlands <Icon name="arrowRight" size={18} />
                  </a>
                </div>
              </article>
              <article className={`${styles.serviceCard} ${styles.profileCard}`}>
                <div className={styles.profileVisual}>
                  <div className={styles.profileSheet}>
                    <span className={styles.profileAvatar}>A</span>
                    <div>
                      <strong>Thông tin của bạn</strong>
                      <span>Điền một lần, sửa khi cần.</span>
                    </div>
                    <div className={styles.profileField}>
                      <Icon name="user" size={16} />
                      <span>Tên bạn muốn MiMi gọi</span>
                    </div>
                    <div className={styles.profileField}>
                      <Icon name="ticket" size={16} />
                      <span>Email nhận vé</span>
                      <Icon name="check" size={15} />
                    </div>
                    <span className={styles.preference}>
                      Hoạt hình <Icon name="heart" size={13} />
                    </span>
                    <span className={styles.preference}>Ghế gần trung tâm</span>
                  </div>
                  <Avatar className={styles.profileMimi} />
                </div>
                <div className={styles.serviceCopy}>
                  <h3>Hiểu bạn từ những điều nhỏ.</h3>
                  <p>
                    Lưu thông tin và sở thích để điền sẵn khi đặt vé. Bạn vẫn xem và sửa lại cho
                    từng đơn.
                  </p>
                  <a href="#profile" className={styles.inlineLink}>
                    Làm quen với MiMi <Icon name="arrowRight" size={18} />
                  </a>
                </div>
              </article>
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
                Khám phá bản demo <Icon name="arrowRight" size={20} />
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
                  Hiện tại mình có thể thử những gì?
                  <Icon name="plus" size={19} />
                </summary>
                <p>
                  Bạn có thể trải nghiệm giao diện chọn phim, tìm ghế liền nhau, chọn món, sửa thông
                  tin nhận vé và thử các trạng thái thanh toán. Hội thoại hiện được mô phỏng bằng
                  văn bản và câu gợi ý; chưa gọi AI hay bật microphone.
                </p>
              </details>
              <details>
                <summary>
                  MiMi đã kết nối MoMo chưa?
                  <Icon name="plus" size={19} />
                </summary>
                <p>
                  Chưa. Đây là dự án đang phát triển cho MoMo TechContest, chưa tích hợp API MoMo,
                  rạp hay cửa hàng. Đơn, vé và thanh toán trong demo không có giá trị giao dịch
                  thật.
                </p>
              </details>
              <details>
                <summary>
                  Thông tin của mình được lưu ở đâu?
                  <Icon name="plus" size={19} />
                </summary>
                <p>
                  Hồ sơ và đơn demo được lưu trên trình duyệt của bạn. Đăng xuất sẽ xóa dữ liệu
                  demo. Hội thoại chỉ giữ trong phiên và mất khi tải lại. Bạn nên dùng thông tin thử
                  nghiệm.
                </p>
              </details>
              <details>
                <summary>
                  Dùng trên điện thoại được không?
                  <Icon name="plus" size={19} />
                </summary>
                <p>
                  Được. Trên iPhone, mở MiMi bằng Safari, chọn Chia sẻ → Thêm vào Màn hình chính,
                  bật “Mở dưới dạng ứng dụng web” nếu có rồi chọn Thêm. Icon MiMi sẽ mở thẳng vào
                  ứng dụng. Gọi thoại và chuyển sang MoMo vẫn đang được phát triển.
                </p>
              </details>
            </div>
          </div>
          <div className={styles.footerBar}>
            <Brand />
            <span>MiMi · Bạn cứ nói, MiMi lo!</span>
            <span>Dự án dự thi MoMo TechContest</span>
            <button onClick={() => jump('landing-top')}>
              Về đầu trang <Icon name="arrowRight" size={16} />
            </button>
          </div>
        </div>
      </footer>
    </div>
  )
}
