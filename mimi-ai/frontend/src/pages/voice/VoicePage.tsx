import { Form } from '@/shared/ui/Form'
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { useApp } from '@/app/AppContext'
import { Mascot } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { useVoiceTask } from '@/features/voice/useVoiceTask'
import { CinemaBookingSurface } from '@/features/cinema/CinemaBookingSurface'
import { BusTaskSurface } from '@/features/bus/BusTaskSurface'
import { HighlandsTaskSurface } from '@/features/food/HighlandsTaskSurface'
import { resolveRequest } from '@/features/assistant/resolveRequest'
import { ServiceArtwork } from '@/shared/ui/ServiceArtwork'
import { serviceNames } from '@/shared/types/services'
import type { Service } from '@/shared/types/services'
import styles from './VoicePage.module.css'

const stageGuidance: Partial<Record<Service, Record<string, string>>> = {
  cinema: {
    branch: 'Bạn muốn xem ở rạp nào?',
    movie: 'Bạn chọn phim nhé.',
    time: 'Bạn muốn xem ngày nào, suất nào?',
    seat: 'Bạn chạm vào ghế muốn chọn nhé.',
    snacks: 'Bạn có muốn thêm bắp nước không?',
    review: 'Bạn kiểm tra vé và thông tin nhận vé nhé.',
    payment: 'Bạn kiểm tra tổng tiền trước khi lưu lựa chọn nhé.',
    saved: 'Lựa chọn vé phim đã được lưu vào Ví tiện ích.',
  },
  bus: {
    search: 'Bạn muốn đi từ đâu đến đâu, ngày nào?',
    trips: 'Bạn chọn chuyến phù hợp nhé.',
    seats: 'Bạn chạm vào chỗ muốn chọn nhé.',
    stops: 'Bạn chọn điểm đón và điểm trả nhé.',
    review: 'Bạn kiểm tra chuyến xe và thông tin hành khách nhé.',
    payment: 'Bạn kiểm tra tổng tiền trước khi lưu lựa chọn nhé.',
    saved: 'Lựa chọn vé xe đã được lưu vào Ví tiện ích.',
  },
  highlands: {
    receive: 'Bạn nhận tại quán hay giao đến địa chỉ của mình?',
    menu: 'Bạn chọn món và tùy chỉnh theo ý thích nhé.',
    review: 'Bạn kiểm tra món, nơi nhận và thông tin liên hệ nhé.',
    payment: 'Bạn kiểm tra tổng tiền trước khi lưu đơn nhé.',
    saved: 'Lựa chọn Highlands đã được lưu vào Ví tiện ích.',
  },
}

export function VoicePage() {
  const app = useApp()
  const { ai, aiReply } = app
  const { go, requireLogin, messages, voiceRequest, setVoiceRequest } = app
  const task = useVoiceTask(app)
  const [stage, setStage] = useState('')
  const [input, setInput] = useState('')
  const [mic, setMic] = useState(false)
  const [submittedRequest, setSubmittedRequest] = useState('')
  const [composerOpen, setComposerOpen] = useState(false)
  const [answer, setAnswer] = useState('')
  const [answerStep, setAnswerStep] = useState('')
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
  const active = service !== null
  const publishUi = ai.ui.publish
  useEffect(() => () => publishUi(null, {}), [publishUi])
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
  function changeService() {
    task.interrupt()
    app.setVoiceService(null)
    app.setVoiceTask({ step: 'welcome', count: 2 })
    setStage('')
    setAnswer('')
    setServiceRequest('')
  }
  function send(text: string, fromHandoff = false) {
    if (!text.trim()) return
    setAnswerStep(stage)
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
      {
        task.interrupt()
        if (!ai.enabled) {
          const reply =
            app.voiceService === 'cinema'
              ? 'Bạn chọn hệ thống rạp và chi nhánh nhé.'
              : app.voiceService === 'bus'
                ? 'Bạn muốn đi đâu?'
                : 'Bạn muốn uống gì?'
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
        task.interrupt()
        const reply = 'Bạn tiếp tục chọn rạp, phim và suất chiếu bên dưới nhé.'
        setAnswer(reply)
        app.setMessages([...messages, { role: 'user', text }, { role: 'assistant', text: reply }])
      } else {
        task.interrupt()
        const reply = result.service === 'bus' ? 'Bạn muốn đi đâu?' : 'Bạn muốn uống gì?'
        setAnswer(reply)
        app.setMessages([...messages, { role: 'user', text }, { role: 'assistant', text: reply }])
      }
    } else if (service === 'cinema' && result.unrecognized) {
      task.interrupt()
      const reply = 'Bạn có thể tiếp tục lựa chọn ở bên dưới nhé.'
      setAnswer(reply)
      app.setMessages([...messages, { role: 'user', text }, { role: 'assistant', text: reply }])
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
  return (
    <div
      ref={session}
      className={styles.session}
      data-active={active}
      data-step={stage || task.step}
    >
      <div className={styles.scroll} ref={workspaceScroll}>
        <header className={styles.header}>
          {active ? (
            <button className={styles.quiet} onClick={changeService}>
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
              <span role="status" aria-live="polite">
                {ai.enabled
                  ? ai.waitingMessage ||
                    (ai.startingMic
                      ? 'Đang mở micro…'
                      : ai.recording
                        ? 'MiMi đang nghe'
                        : ai.phase === 'speaking'
                          ? 'MiMi đang nói'
                          : ai.busy
                            ? 'MiMi đang suy nghĩ'
                            : 'MiMi sẵn sàng trò chuyện')
                  : task.pending
                    ? 'Bạn · MiMi đang xử lý'
                    : mic
                      ? 'Chưa thu âm'
                      : 'MiMi'}
              </span>
            </div>
            <div role="status" aria-live="polite">
              <h1 ref={heading} tabIndex={-1} className={styles.reply}>
                {ai.enabled
                  ? ai.error || (!ai.response && ai.waitingMessage ? ai.waitingMessage : aiReply)
                  : task.pending && service === 'cinema'
                    ? submittedRequest
                    : answer && answerStep === stage && messages.at(-1)?.text === answer
                      ? answer
                      : service
                        ? (stageGuidance[service]?.[stage] ?? reply)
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
                ai.endConversation()
                task.interrupt()
                app.setVoiceService(null)
                app.setVoiceRequest('')
                app.setVoiceTask({ step: 'welcome', count: 2 })
                go('home')
              }}
            >
              <Icon name="close" size={21} />
            </button>
          </div>
        </aside>
        <section className={styles.workspace} aria-label="Không gian tác vụ với MiMi">
          {!service ? (
            <div className={styles.welcome}>
              <div className={styles.starters}>
                {(['cinema', 'bus', 'highlands'] as Service[]).map((item) => (
                  <button
                    key={item}
                    onClick={() =>
                      send(
                        item === 'cinema'
                          ? 'Mình muốn đặt vé xem phim'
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
                <button className={styles.comingSoon} disabled>
                  <span className={styles.serviceArt}>
                    <ServiceArtwork service="jollibee" />
                  </span>
                  <strong>
                    Jollibee <small className={styles.serviceBadge}>Sắp ra mắt</small>
                  </strong>
                  <span>Chưa hỗ trợ đặt món</span>
                </button>
              </div>
            </div>
          ) : service === 'bus' ? (
            <BusTaskSurface
              onStepChange={setStage}
              aiController={ai.ui}
              embedded
              request={serviceRequest}
              profile={app.profile}
              signedIn={app.signedIn}
              onLogin={() => requireLogin('voice')}
              onSave={app.addOrder}
              onTickets={() => go('tickets')}
              onBack={changeService}
            />
          ) : service === 'highlands' ? (
            <HighlandsTaskSurface
              onStepChange={setStage}
              onBack={changeService}
              aiController={ai.ui}
              embedded
              profile={app.profile}
              signedIn={app.signedIn}
              onLogin={() => requireLogin('voice')}
              onSave={app.addOrder}
              onTickets={() => go('tickets')}
            />
          ) : service === 'cinema' ? (
            <CinemaBookingSurface
              onStepChange={setStage}
              embedded
              profile={app.profile}
              signedIn={app.signedIn}
              aiController={ai.ui}
              onBack={changeService}
              onLogin={() => requireLogin('voice')}
              onSave={app.addOrder}
              onTickets={() => go('tickets')}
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
