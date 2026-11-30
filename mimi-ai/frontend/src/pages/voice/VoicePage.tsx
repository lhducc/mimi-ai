import { Form } from '@/shared/ui/Form'
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { useApp } from '@/app/AppContext'
import { Mascot } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { movies } from '@/mocks/catalog'
import { useVoiceTask } from '@/features/voice/useVoiceTask'
import { CinemaTaskSurface } from '@/features/cinema/CinemaTaskSurface'
import { BusTaskSurface } from '@/features/bus/BusTaskSurface'
import { HighlandsTaskSurface } from '@/features/food/HighlandsTaskSurface'
import { resolveRequest } from '@/features/assistant/resolveRequest'
import { ServiceArtwork } from '@/shared/ui/ServiceArtwork'
import { serviceNames } from '@/shared/types/services'
import type { Service } from '@/shared/types/services'
import styles from './VoicePage.module.css'

export function VoicePage() {
  const app = useApp()
  const { ai, aiReply } = app
  const { booking, go, requireLogin, messages, voiceRequest, setVoiceRequest } = app
  const task = useVoiceTask(app)
  const [input, setInput] = useState('')
  const [mic, setMic] = useState(false)
  const [submittedRequest, setSubmittedRequest] = useState('')
  const [composerOpen, setComposerOpen] = useState(false)
  const [answer, setAnswer] = useState('')
  const [serviceRequest, setServiceRequest] = useState(voiceRequest)
  const service = app.voiceService ?? (task.step !== 'welcome' ? 'cinema' : null)
  const inputToggle = useRef<HTMLButtonElement>(null)
  const requestInput = useRef<HTMLTextAreaElement>(null)
  const transcript = useRef<HTMLDialogElement>(null)
  const workspaceScroll = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const session = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (composerOpen) requestInput.current?.focus({ preventScroll: true })
  }, [composerOpen])
  useEffect(() => {
    const viewport = window.visualViewport
    const shell = session.current?.closest<HTMLElement>('.app-shell')
    if (!viewport || !shell) return
    const update = () => {
      const typing = requestInput.current === document.activeElement
      const keyboard =
        typing && window.innerHeight - viewport.height > 120 && window.innerWidth <= 760
      shell.dataset.keyboardOpen = String(keyboard)
      shell.style.setProperty('--voice-viewport-height', `${viewport.height}px`)
      shell.style.setProperty('--voice-viewport-top', `${viewport.offsetTop}px`)
    }
    viewport.addEventListener('resize', update)
    viewport.addEventListener('scroll', update)
    document.addEventListener('focusin', update)
    document.addEventListener('focusout', update)
    update()
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
      document.removeEventListener('focusin', update)
      document.removeEventListener('focusout', update)
      delete shell.dataset.keyboardOpen
      shell.style.removeProperty('--voice-viewport-height')
      shell.style.removeProperty('--voice-viewport-top')
    }
  }, [])
  const workspaceState = `${service ?? 'welcome'}:${task.step}`
  const previousStep = useRef(workspaceState)
  useEffect(() => {
    if (previousStep.current === workspaceState) return
    previousStep.current = workspaceState
    workspaceScroll.current?.scrollTo({ top: 0 })
    heading.current?.focus({ preventScroll: true })
  }, [workspaceState])
  const movie = movies.find((movie) => movie.id === booking.movieId) ?? movies[0]!
  const active = service === 'cinema' ? task.step !== 'welcome' : service !== null
  const callPose =
    ai.enabled && ai.conversationActive
      ? ai.phase === 'thinking' || ai.phase === 'transcribing'
        ? 'callThinking'
        : ai.recording
          ? 'callListening'
          : 'callWaiting'
      : task.pending
        ? 'callThinking'
        : mic
          ? 'callListening'
          : active
            ? 'callWaiting'
            : 'callIdle'
  function send(text: string, fromHandoff = false) {
    if (!text.trim()) return
    if (ai.enabled && !fromHandoff) {
      if (ai.send(text)) {
        setInput('')
        setComposerOpen(false)
      }
      return
    }
    setSubmittedRequest(text.trim())
    if (fromHandoff && app.voiceService) {
      // The validated AI proposal already chose the service. Parsing the same
      // transcript again here can let an incidental destination overwrite it.
      setServiceRequest(text)
      setAnswer('')
      if (app.voiceService === 'cinema') task.send(text)
      else {
        task.interrupt()
        if (!ai.enabled) {
          const reply = app.voiceService === 'bus' ? 'Bạn muốn đi đâu?' : 'Bạn muốn uống gì?'
          setAnswer(reply)
          app.setMessages([...messages, { role: 'user', text }, { role: 'assistant', text: reply }])
        }
      }
      return
    }
    const result = resolveRequest(text, app)
    if (result.kind === 'service') {
      setServiceRequest(text)
      app.setVoiceService(result.service)
      if (result.service === 'cinema') {
        setAnswer('')
        task.send(text)
      } else {
        task.interrupt()
        const reply = result.service === 'bus' ? 'Bạn muốn đi đâu?' : 'Bạn muốn uống gì?'
        setAnswer(reply)
        app.setMessages([...messages, { role: 'user', text }, { role: 'assistant', text: reply }])
      }
    } else if (service === 'cinema' && result.unrecognized) {
      setAnswer('')
      task.send(text)
    } else {
      task.interrupt()
      setAnswer(result.text)
      app.setMessages([
        ...messages,
        { role: 'user', text },
        { role: 'assistant', text: result.text },
      ])
      if (result.addReminder) app.openAssistant()
    }
    setInput('')
    setComposerOpen(false)
    inputToggle.current?.focus({ preventScroll: true })
  }
  const consumeRequest = useEffectEvent((text: string) => send(text, true))
  const lastRequest = useRef('')
  useEffect(() => {
    if (!voiceRequest) {
      lastRequest.current = ''
      return
    }
    if (lastRequest.current === voiceRequest) return
    // StrictMode replays mount effects. Consume only after that replay has settled,
    // otherwise useVoiceTask's first cleanup cancels the request's response timer.
    let active = true
    queueMicrotask(() => {
      if (!active || lastRequest.current === voiceRequest) return
      lastRequest.current = voiceRequest
      setVoiceRequest('')
      consumeRequest(voiceRequest)
    })
    return () => {
      active = false
    }
  }, [voiceRequest, setVoiceRequest])
  const reply =
    answer && messages.at(-1)?.text === answer
      ? answer
      : service === 'cinema'
        ? task.reply
        : service === 'bus'
          ? 'Bạn muốn đi đâu?'
          : service === 'highlands'
            ? 'Bạn muốn uống gì?'
            : 'Hôm nay bạn muốn MiMi giúp gì?'
  const context = [
    ...(task.requestedMovie || task.movieChosen
      ? [{ text: task.requestedMovie ?? movie.title, label: 'Đổi phim', step: 'movies' as const }]
      : []),
    ...(task.theaterChosen
      ? [{ text: booking.theater, label: 'Đổi rạp', step: 'theaters' as const }]
      : []),
    ...(task.timeChosen ? [{ text: booking.time, label: 'Đổi suất', step: 'times' as const }] : []),
    ...(booking.seats.length && task.timeChosen
      ? [{ text: booking.seats.join(', '), label: 'Sửa ghế', step: 'seats' as const }]
      : []),
  ]
  return (
    <div ref={session} className={styles.session} data-active={active} data-step={task.step}>
      <div className={styles.scroll} ref={workspaceScroll}>
        <header className={styles.header}>
          {active ? (
            <button
              className={styles.quiet}
              onClick={() => {
                task.interrupt()
                app.setVoiceService(null)
                app.setVoiceTask({ step: 'welcome', count: 2 })
                setAnswer('')
              }}
            >
              <Icon name="grid" size={17} /> Đổi dịch vụ
            </button>
          ) : (
            <span>
              <span className={styles.statusDot} /> Cùng MiMi
            </span>
          )}
          <button className={styles.quiet} onClick={() => go(service ?? 'home')}>
            {service ? 'Tự chọn dịch vụ' : 'Khám phá dịch vụ'} <Icon name="arrowRight" size={16} />
          </button>
        </header>
        <aside className={styles.presence} aria-label="Trạng thái MiMi">
          <div className={styles.portrait}>
            <div className={styles.orbit} />
            <Mascot pose={callPose} />
          </div>
          <div className={styles.voiceContent}>
            <div className={styles.voiceStatus}>
              <span
                className={styles.wave}
                aria-hidden="true"
                data-active={
                  ai.enabled ? ai.recording || ai.phase === 'speaking' : mic && !task.pending
                }
              >
                {Array.from({ length: 9 }, (_, i) => (
                  <i
                    key={i}
                    style={{ height: 7 + ((i * 7) % 18), animationDelay: `${i * -0.1}s` }}
                  />
                ))}
              </span>
              <span>
                {ai.enabled
                  ? ai.startingMic
                    ? 'Đang mở micro…'
                    : ai.recording
                      ? 'MiMi đang nghe'
                      : ai.phase === 'speaking'
                        ? 'MiMi đang nói'
                        : ai.busy
                          ? 'MiMi đang suy nghĩ'
                          : 'MiMi sẵn sàng trò chuyện'
                  : task.pending
                    ? 'Bạn · MiMi đang xử lý'
                    : mic
                      ? 'Voice demo · Chưa thu âm'
                      : 'MiMi · Demo'}
              </span>
            </div>
            <div role="status" aria-live="polite">
              <h1 ref={heading} tabIndex={-1} className={styles.reply}>
                {ai.enabled
                  ? ai.error || aiReply
                  : task.pending && service === 'cinema'
                    ? submittedRequest
                    : reply}
              </h1>
            </div>
          </div>
          <div className={styles.callControls}>
            <button
              aria-label={
                ai.enabled
                  ? ai.conversationActive
                    ? 'Kết thúc cuộc nói chuyện'
                    : 'Bắt đầu cuộc nói chuyện'
                  : mic
                    ? 'Tắt chế độ giọng nói'
                    : 'Bật chế độ giọng nói'
              }
              aria-pressed={ai.enabled ? ai.conversationActive : mic}
              onClick={() => {
                if (ai.enabled) {
                  ai.toggleRecording()
                  return
                }
                if (task.pending) task.interrupt()
                setMic(!mic)
              }}
            >
              <Icon
                name={(ai.enabled ? ai.conversationActive : mic) ? 'mic' : 'micOff'}
                size={21}
              />
            </button>
            <button
              aria-label="Ngắt lời MiMi"
              onClick={() => (ai.enabled ? ai.interrupt() : task.interrupt())}
            >
              <Icon name="volume" size={20} />
            </button>
            <button
              className={styles.end}
              aria-label="Kết thúc phiên gọi"
              onClick={() => {
                ai.cancel()
                go('home')
              }}
            >
              <Icon name="close" size={21} />
            </button>
          </div>
        </aside>
        <section className={styles.workspace} aria-label="Không gian tác vụ với MiMi">
          {active && service === 'cinema' && (
            <nav className={styles.context} aria-label="Lựa chọn hiện tại">
              {context.map((item) => (
                <button
                  key={item.label}
                  aria-label={`${item.label}: ${item.text}`}
                  onClick={() => task.navigate(item.step)}
                >
                  <span>{item.text}</span>
                  <Icon name="chevronDown" size={14} />
                </button>
              ))}
              <span className={styles.people}>
                <Icon name="user" size={15} />
                {task.count} người
              </span>
            </nav>
          )}
          {!service || (service === 'cinema' && task.step === 'welcome') ? (
            <div className={styles.welcome}>
              <div className={styles.starters}>
                {(['cinema', 'bus', 'highlands'] as Service[]).map((item) => (
                  <button
                    key={item}
                    onClick={() =>
                      send(
                        item === 'cinema'
                          ? 'Tìm phim cho 2 người'
                          : item === 'bus'
                            ? 'Mình muốn đặt vé xe'
                            : 'Mình muốn đặt Highlands',
                      )
                    }
                  >
                    <span className={styles.serviceArt}>
                      <ServiceArtwork service={item} />
                    </span>
                    <strong>{item === 'cinema' ? 'Đặt vé xem phim' : serviceNames[item]}</strong>
                    <span>
                      {item === 'cinema'
                        ? 'Chọn rạp, suất chiếu và ghế'
                        : item === 'bus'
                          ? 'Chọn hành trình và chỗ ngồi'
                          : 'Chọn món và cách nhận'}
                    </span>
                    <Icon name="arrowRight" />
                  </button>
                ))}
                <button onClick={() => go('jollibee')}>
                  <span className={styles.serviceArt}>
                    <ServiceArtwork service="jollibee" />
                  </span>
                  <strong>Jollibee · Sắp mở</strong>
                  <span>MiMi đang chuẩn bị thêm lựa chọn cho bạn</span>
                  <Icon name="arrowRight" />
                </button>
              </div>
              {booking.seats.length > 0 && (
                <button className={styles.resume} onClick={() => task.navigate('review')}>
                  <Icon name="history" size={19} />
                  <span>
                    Tiếp tục lựa chọn đang có{' '}
                    <small>
                      {movie.title} · {booking.time} · {booking.seats.join(', ')}
                    </small>
                  </span>
                  <Icon name="arrowRight" size={18} />
                </button>
              )}
            </div>
          ) : service === 'bus' ? (
            <BusTaskSurface
              embedded
              key={serviceRequest}
              request={serviceRequest}
              profile={app.profile}
              signedIn={app.signedIn}
              onLogin={() => requireLogin('voice')}
              onSave={(order) => {
                app.addOrder(order)
                app.notify('Đã lưu vé xe demo vào Ví tiện ích.')
                go('tickets')
              }}
            />
          ) : service === 'highlands' ? (
            <HighlandsTaskSurface
              embedded
              profile={app.profile}
              signedIn={app.signedIn}
              onLogin={() => requireLogin('voice')}
              onSave={(order) => {
                app.addOrder(order)
                app.notify('Đã lưu đơn Highlands demo vào Ví tiện ích.')
                go('tickets')
              }}
            />
          ) : task.step !== 'welcome' ? (
            <CinemaTaskSurface
              surface={{
                kind: task.step,
                count: task.count,
                compare: task.compare,
                requestedMovie: task.requestedMovie,
              }}
              booking={booking}
              onTheater={task.chooseTheater}
              onMovie={task.chooseMovie}
              onTime={task.chooseTime}
              onSeat={task.toggleSeat}
              onCount={task.setCount}
              onSuggest={task.suggest}
              onCompare={() => send('Suất nào còn nhiều ghế đẹp?')}
              onNavigate={task.navigate}
              onCheckout={() => requireLogin('checkout')}
            />
          ) : null}
        </section>
      </div>
      <footer className={styles.supportDock}>
        <div className={styles.supportBar}>
          <button
            ref={inputToggle}
            className={styles.inputButton}
            aria-expanded={composerOpen}
            aria-controls="mimi-inline-request"
            onClick={() => {
              setComposerOpen(!composerOpen)
            }}
          >
            <Icon name="chat" size={18} />
            Nhập yêu cầu <Icon name="chevronDown" size={16} />
          </button>
          <button
            className={styles.historyButton}
            aria-label={`Xem nội dung trao đổi (${messages.length})`}
            onClick={() => transcript.current?.showModal()}
            aria-haspopup="dialog"
          >
            <Icon name="chat" size={17} />
            <span className={`${styles.historyLabel} ${styles.historyFull}`}>
              Xem nội dung trao đổi
            </span>
            <span className={`${styles.historyLabel} ${styles.historyShort}`}>Xem trao đổi</span>
            <span className={styles.historyCount}>({messages.length})</span>
          </button>
        </div>
        <div
          id="mimi-inline-request"
          className={styles.composerReveal}
          data-open={composerOpen}
          inert={!composerOpen}
          aria-hidden={!composerOpen}
        >
          <div className={styles.composerInner}>
            <Form
              className={styles.inlineComposer}
              aria-label="Nhập yêu cầu cho MiMi"
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.stopPropagation()
                  setComposerOpen(false)
                  inputToggle.current?.focus({ preventScroll: true })
                }
              }}
              onSubmit={(e) => {
                e.preventDefault()
                send(input)
              }}
            >
              <textarea
                ref={requestInput}
                name="request"
                aria-label="Nhắn cho MiMi"
                placeholder="Nhập điều bạn muốn…"
                value={input}
                maxLength={500}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === 'Enter' &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing &&
                    e.nativeEvent.keyCode !== 229
                  ) {
                    e.preventDefault()
                    if (!e.repeat) e.currentTarget.form?.requestSubmit()
                  }
                }}
                rows={2}
              />
              <button type="submit" aria-label="Gửi yêu cầu" disabled={!input.trim()}>
                <Icon name="arrowRight" size={20} />
              </button>
            </Form>
          </div>
        </div>
      </footer>
      <dialog ref={transcript} className={styles.panel} aria-labelledby="history-title">
        <div className={styles.panelHeader}>
          <h2 id="history-title">Nội dung trao đổi</h2>
          <button
            aria-label="Đóng nội dung trao đổi"
            autoFocus
            onClick={() => transcript.current?.close()}
          >
            <Icon name="close" />
          </button>
        </div>
        <div className={styles.transcript}>
          {messages.length ? (
            messages.map((message, i) => (
              <div key={i}>
                <span>{message.role === 'user' ? 'Bạn' : 'MiMi'}</span>
                <p>{message.text}</p>
              </div>
            ))
          ) : (
            <p>Chưa có nội dung trao đổi.</p>
          )}
        </div>
      </dialog>
    </div>
  )
}
