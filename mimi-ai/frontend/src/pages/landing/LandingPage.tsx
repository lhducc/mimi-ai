import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Brand, Mascot, Wave } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { InstallCard } from '@/pwa/InstallCard'
import { AccessibilityScene, ConversationScene, EverydayScene } from './LandingScenes'
import styles from './LandingPage.module.css'
import { LandingFeatureLink } from './LandingFeatureLink'

const links = [
  ['MiMi có gì?', 'landing-story'],
  ['Mỗi ngày', 'landing-everyday'],
  ['Đa thiết bị', 'landing-platform'],
  ['Hiểu thêm về MiMi', 'landing-questions'],
] as const

const greetings = [
  { src: '/audio/mimi-greeting-hello.mp3?v=1', text: 'Xin chào! Hôm nay MiMi có thể giúp gì cho bạn?' },
  { src: '/audio/mimi-greeting-helo.wav?v=1', text: 'Hello, MiMi đây nè. Bạn đang tìm gì đó? Để MiMi giúp bạn nha!' },
  { src: '/audio/mimi-greeting-tagline.mp3?v=1', text: 'Bạn cứ nói, MiMi lo!' },
] as const

export function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [audioError, setAudioError] = useState('')
  const [greetingText, setGreetingText] = useState<string>('')
  const playback = useRef(0)
  const landingRef = useRef<HTMLDivElement>(null)
  const greeting = useRef<HTMLAudioElement>(null)
  const invalidatePlayback = useEffectEvent(() => {
    playback.current++
  })
  useEffect(() => {
    const audio = greeting.current
    return () => {
      invalidatePlayback()
      audio?.pause()
    }
  }, [])
  useEffect(() => {
    const root = landingRef.current
    if (!root || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.setAttribute('data-in-view', String(entry.isIntersecting))
          if (entry.isIntersecting) entry.target.setAttribute('data-seen', 'true')
        }
      },
      { root, threshold: 0.15 },
    )
    root.querySelectorAll('main > section, footer').forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])
  function jump(id: string) {
    setMenuOpen(false)
    const root = landingRef.current
    const section = document.getElementById(id)
    if (!root || !section) return
    const headerHeight = root.querySelector('header')?.getBoundingClientRect().height ?? 0
    const top =
      id === 'landing-top'
        ? 0
        : root.scrollTop +
          section.getBoundingClientRect().top -
          root.getBoundingClientRect().top -
          headerHeight
    root.scrollTo({
      top,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
    section.focus({ preventScroll: true })
  }
  async function toggleGreeting() {
    const audio = greeting.current
    if (!audio) return
    setAudioError('')
    const request = ++playback.current
    if (speaking || !audio.paused) {
      audio.pause()
      setSpeaking(false)
      return
    }
    const selected = greetings[Math.floor(Math.random() * greetings.length)]!
    audio.src = selected.src
    audio.currentTime = 0
    setGreetingText(selected.text)
    setSpeaking(true)
    try {
      await audio.play()
    } catch {
      if (request !== playback.current) return
      setSpeaking(false)
      setAudioError('Chưa phát được lời chào. Bạn thử lại nhé.')
    }
  }
  return (
    <div
      id="landing-page"
      className={styles.landing}
      ref={landingRef}
      onFocusCapture={(event) => {
        const target = event.target as HTMLElement
        if (
          !target.matches('a, button, summary, input, textarea, select') ||
          Boolean(target.closest('header, dialog, .skip-link')) ||
          !target.matches(':focus-visible')
        )
          return
        requestAnimationFrame(() => {
          const root = landingRef.current
          if (!root || !target.isConnected) return
          const rect = target.getBoundingClientRect()
          const top = root.querySelector('header')!.getBoundingClientRect().bottom + 12
          const bottom = root.getBoundingClientRect().bottom - 16
          if (rect.top < top) root.scrollBy({ top: rect.top - top, behavior: 'instant' })
          else if (rect.bottom > bottom)
            root.scrollBy({ top: rect.bottom - bottom, behavior: 'instant' })
        })
      }}
    >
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
            {links.map(([label, id]) => (
              <button key={id} onClick={() => jump(id)}>
                {label}
              </button>
            ))}
          </nav>
          <LandingFeatureLink destination="home" className={styles.navCta}>
            Mở MiMi <Icon name="arrowRight" size={17} />
          </LandingFeatureLink>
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
                MiMi · Người bạn AI mỗi ngày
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
                Từ một cuộc hẹn đến những chuyến đi.
                <br className={styles.desktopBreak} /> Cùng MiMi chọn điều bạn muốn, ngay trong lúc
                trò chuyện.
              </p>
              <div className={styles.heroActions}>
                <InstallCard />
                <button className={styles.secondary} onClick={() => jump('landing-story')}>
                  <Icon name="sparkles" size={19} />
                  Xem cách MiMi giúp bạn <Icon name="arrowRight" size={17} />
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
              <button
                className={styles.mascotHello}
                onClick={() => void toggleGreeting()}
                aria-label={speaking ? 'Dừng lời chào của MiMi' : 'Nghe MiMi chào'}
                aria-pressed={speaking}
              >
                <span className={styles.voicePill}>
                  <Wave />
                  {speaking ? 'MiMi đang chào bạn' : 'Trò chuyện bằng giọng nói'}
                </span>
                <span className={styles.heroFloat} data-loop>
                  <Mascot className={styles.heroMascot} />
                </span>
                <span className={styles.listenHint}>
                  <Icon name={speaking ? 'close' : 'volume'} size={17} />
                  {speaking ? 'Dừng lời chào' : 'Chạm để nghe MiMi chào'}
                </span>
              </button>
              {speaking && (
                <p className={styles.greetingTranscript} role="status">
                  <strong>{greetingText}</strong>
                </p>
              )}
              <audio
                ref={greeting}
                preload="none"
                onPlay={() => setSpeaking(true)}
                onPause={() => setSpeaking(false)}
                onEnded={() => setSpeaking(false)}
                onError={() => {
                  setSpeaking(false)
                  setAudioError('Chưa phát được lời chào. Bạn thử lại nhé.')
                }}
              />
              {audioError && (
                <p role="alert" className={styles.audioError}>
                  {audioError}
                </p>
              )}
            </div>
            <button className={styles.scrollHint} onClick={() => jump('landing-story')}>
              <span>Cùng gặp MiMi</span>
              <Icon name="arrowRight" size={17} />
            </button>
          </div>
        </section>
        <section className={styles.story} id="landing-story" tabIndex={-1}>
          <div className={`${styles.wrap} ${styles.split}`}>
            <div className={styles.storyCopy}>
              <span className={styles.sectionLabel}>Trò chuyện & chạm chọn</span>
              <h2>
                Bạn cứ nói.
                <br />
                <span>Cùng MiMi chọn.</span>
              </h2>
              <p>Lựa chọn hiện ngay trong cuộc trò chuyện. Muốn đổi ý? Chạm là được.</p>
              <div className={styles.flowSteps}>
                <span>
                  <Icon name="mic" size={19} />
                  Nói điều bạn cần
                </span>
                <Icon name="arrowRight" size={18} />
                <span>
                  <Icon name="check" size={19} />
                  Chọn điều bạn thích
                </span>
              </div>
              <LandingFeatureLink className={styles.inlineLink} destination="voice">
                Trò chuyện cùng MiMi <Icon name="arrowRight" size={18} />
              </LandingFeatureLink>
            </div>
            <ConversationScene />
          </div>
        </section>
        <section
          className={`${styles.story} ${styles.everyday}`}
          id="landing-everyday"
          tabIndex={-1}
        >
          <div className={styles.wrap}>
            <div className={styles.everydayHeading}>
              <h2>
                Một MiMi.
                <br />
                <span>Nhiều niềm vui mỗi ngày.</span>
              </h2>
              <p>Từ một cuộc hẹn nhỏ đến chuyến đi bạn mong chờ. Cùng MiMi chọn điều bạn thích.</p>
            </div>
            <EverydayScene />
          </div>
        </section>
        <section
          className={`${styles.story} ${styles.accessChapter}`}
          id="landing-accessibility"
          tabIndex={-1}
        >
          <div className={`${styles.wrap} ${styles.split}`}>
            <div className={`${styles.storyCopy} ${styles.accessCopy}`}>
              <span className={styles.sectionLabel}>Liền mạch cùng MiMi</span>
              <h2>
                Nói một câu.
                <br />
                <span>Chạm, đúng ý.</span>
              </h2>
              <p>Đang trò chuyện, bạn vẫn có thể chạm để đổi lựa chọn. MiMi tiếp tục cùng bạn.</p>
              <LandingFeatureLink className={styles.inlineLink} destination="accessibility">
                Mở chế độ trợ năng <Icon name="arrowRight" size={18} />
              </LandingFeatureLink>
            </div>
            <AccessibilityScene />
          </div>
        </section>
        <section
          className={`${styles.story} ${styles.platform}`}
          id="landing-platform"
          tabIndex={-1}
        >
          <div className={styles.wrap}>
            <div className={styles.centerHeading}>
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
            <div className={styles.deviceStage} data-loop>
              <div className={styles.desktopDevice}>
                <div className={styles.deviceToolbar}>
                  <span aria-hidden="true">● ● ●</span>
                  <span>MiMi</span>
                  <Icon name="shield" size={12} />
                </div>
                <div
                  className={styles.wallpaper}
                  role="img"
                  aria-label="Wallpaper MiMi suy nghĩ trên màn hình máy tính"
                >
                  <Brand />
                  <Mascot pose="thinking" />
                  <span aria-hidden="true">✦</span>
                </div>
              </div>
              <div className={styles.phoneDevice}>
                <span className={styles.phoneCamera} aria-hidden="true" />
                <div
                  className={`${styles.wallpaper} ${styles.phoneWallpaper}`}
                  role="img"
                  aria-label="Wallpaper MiMi lắng nghe trên điện thoại"
                >
                  <Brand />
                  <Mascot pose="listening" />
                  <span aria-hidden="true">✦</span>
                </div>
              </div>
            </div>
            <div className={styles.platformList}>
              <span>Điện thoại</span>
              <span>Máy tính bảng</span>
              <span>Máy tính</span>
            </div>
          </div>
        </section>
      </main>
      <footer className={styles.closing} id="landing-questions" tabIndex={-1}>
        <div className={styles.wrap}>
          <div className={styles.closingGrid}>
            <div className={styles.closingInvite}>
              <h2>
                Một ngày nhẹ hơn.
                <br />
                <span>Bắt đầu cùng MiMi.</span>
              </h2>
              <div className={styles.closingAction}>
                <div className={styles.closingArt} aria-hidden="true">
                  <Mascot pose="callSuggesting" />
                  <span>✦</span>
                </div>
                <LandingFeatureLink destination="home" className={styles.primary}>
                  Mở MiMi <Icon name="arrowRight" size={20} />
                </LandingFeatureLink>
              </div>
            </div>
            <div className={styles.faq}>
              <h3>Hiểu thêm về MiMi</h3>
              <details>
                <summary>
                  MiMi có thể giúp mình những gì?
                  <Icon name="plus" size={19} />
                </summary>
                <p>
                  Trò chuyện và cùng chọn các dịch vụ mỗi ngày. Bạn có thể bắt đầu với vé phim, vé
                  xe hoặc thức uống.
                </p>
              </details>
              <details>
                <summary>
                  Có cần tải ứng dụng để dùng MiMi không?
                  <Icon name="plus" size={19} />
                </summary>
                <p>
                  Bạn có thể mở MiMi ngay trên trình duyệt điện thoại hoặc máy tính. Muốn gặp MiMi
                  nhanh hơn, chọn “Cách cài MiMi” để thêm vào màn hình chính.
                </p>
              </details>
              <details>
                <summary>
                  Mình có thể vừa nói vừa chạm không?
                  <Icon name="plus" size={19} />
                </summary>
                <p>
                  Có. Bạn có thể trò chuyện với MiMi hoặc trực tiếp chọn và sửa thông tin trên màn
                  hình. Khi trò chuyện bằng giọng nói, bạn cần cho phép sử dụng micro.
                </p>
              </details>
              <details>
                <summary>
                  Mình xem lại vé và đơn đã lưu ở đâu?
                  <Icon name="plus" size={19} />
                </summary>
                <p>
                  Vào Ví tiện ích để xem lại. Bạn có thể lọc theo vé phim, vé xe hoặc đồ ăn và
                  thức uống để tìm nhanh hơn.
                </p>
              </details>
              <details>
                <summary>
                  MiMi có chế độ trợ năng không?
                  <Icon name="plus" size={19} />
                </summary>
                <p>
                  Có. Chọn “Mở chế độ trợ năng” ngay trên trang này để chuyển sang giao diện
                  trợ năng của MiMi. Bạn có thể chuyển về chế độ thường bất cứ lúc nào.
                </p>
              </details>
              <details>
                <summary>
                  MiMi có tự quyết định thay mình không?
                  <Icon name="plus" size={19} />
                </summary>
                <p>
                  Bạn có thể xem, sửa và kiểm tra lựa chọn trước khi xác nhận. MiMi không tự thanh
                  toán hay đặt dịch vụ thay bạn khi chưa được cho phép.
                </p>
              </details>
            </div>
          </div>
          <div className={styles.footerBar}>
            <Brand />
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
