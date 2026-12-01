import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useApp } from '@/app/AppContext'
import { Form, FieldError } from '@/shared/ui/Form'
import { Mascot } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { CinemaBookingSurface } from '@/features/cinema/CinemaBookingSurface'
import { BusTaskSurface } from '@/features/bus/BusTaskSurface'
import { HighlandsTaskSurface } from '@/features/food/HighlandsTaskSurface'
import { resolveRequest } from '@/features/assistant/resolveRequest'
import { serviceNames, type Service } from '@/shared/types/services'
import { ServiceArtwork } from '@/shared/ui/ServiceArtwork'
import { useReadout } from './useReadout'
import styles from './Accessibility.module.css'

export function AccessibilityPage() {
  const app = useApp()
  const { ai } = app
  const readout = useReadout()
  const [input, setInput] = useState('')
  const [composerOpen, setComposerOpen] = useState(false)
  const requestInput = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (composerOpen) requestInput.current?.focus()
  }, [composerOpen])
  const [notice, setNotice] = useState('')
  const [localReply, setLocalReply] = useState('')
  const [sessionEnded, setSessionEnded] = useState(false)
  const [showServices, setShowServices] = useState(false)
  const [stage, setStage] = useState('')
  const [sessionStarted, setSessionStarted] = useState(false)
  const autoAttempt = useRef(false)
  const autoInitiated = useRef(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const reader = app.accessibilityPreferences.output === 'reader'
  const service = app.voiceService
  const finalReply =
    localReply || (app.messages.at(-1)?.role === 'assistant' ? app.messages.at(-1)!.text : '')
  const status = notice
    ? 'Hội thoại tạm dừng'
    : sessionEnded
      ? 'Đã kết thúc phiên'
      : ai.error
        ? 'Hội thoại tạm dừng'
        : ai.startingMic
          ? 'Đang mở micro'
          : ai.recording
            ? 'Đang nghe bạn'
            : ai.busy
              ? ai.phase === 'speaking'
                ? 'Đang trả lời'
                : 'Đang xử lý'
              : ai.conversationActive
                ? 'Sẵn sàng nghe tiếp'
                : 'Sẵn sàng hỗ trợ'
  const error = ai.error
    ? !ai.connected
      ? 'Kết nối bị gián đoạn. Bạn thử kết nối lại nhé.'
      : ai.error
    : notice
  const ready = ai.enabled && ai.connected && ai.capabilities.llm && ai.capabilities.stt
  const pauseReaderInput = useEffectEvent(() => ai.pauseMicrophone())
  useEffect(() => {
    if (
      reader &&
      ai.conversationActive &&
      !ai.recording &&
      !ai.startingMic &&
      ['transcribing', 'thinking', 'speaking'].includes(ai.phase)
    )
      pauseReaderInput()
  }, [reader, ai.conversationActive, ai.recording, ai.startingMic, ai.phase])
  const autoStart = useEffectEvent(() => {
    if (!autoAttempt.current) {
      autoAttempt.current = true
      autoInitiated.current = true
      setSessionStarted(true)
      setSessionEnded(false)
      ai.startConversation()
    }
  })
  useEffect(() => {
    if (!app.accessibilityPreferences.autoStart || !ready || !navigator.permissions) return
    let active = true
    void navigator.permissions
      .query({ name: 'microphone' as PermissionName })
      .then((permission) => {
        if (active && permission.state === 'granted' && document.visibilityState === 'visible')
          autoStart()
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [app.accessibilityPreferences.autoStart, ready])
  const recoverAutoStart = useEffectEvent(() => {
    if (autoInitiated.current && ai.startingMic && !ai.recording) {
      autoInitiated.current = false
      ai.pauseMicrophone()
      setNotice('Không thể tự mở micro. Bấm Bắt đầu trò chuyện để tiếp tục.')
    }
  })
  useEffect(() => {
    if (!ai.startingMic || !autoInitiated.current) return
    const timer = window.setTimeout(() => recoverAutoStart(), 2500)
    return () => window.clearTimeout(timer)
  }, [ai.startingMic])
  const leave = useEffectEvent(() => {
    ai.cancel()
    ai.ui.publish(null, {})
  })
  useEffect(() => () => leave(), [])
  // Consume an already validated handoff without parsing the transcript a second time.
  const consume = useEffectEvent(() => {
    if (app.voiceRequest) app.setVoiceRequest('')
  })
  useEffect(() => {
    consume()
  }, [app.voiceRequest])
  function end() {
    ai.endConversation()
    setSessionStarted(false)
    app.setVoiceService(null)
    app.setVoiceRequest('')
    setStage('')
    setNotice('')
    setSessionEnded(true)
    heading.current?.focus()
  }
  function select(service: Service) {
    app.setVoiceService(service)
    setShowServices(false)
    setNotice('')
  }
  function send() {
    setSessionEnded(false)
    setLocalReply('')
    if (ai.enabled) {
      if (ai.send(input)) {
        setSessionStarted(true)
        setInput('')
        setNotice('')
      }
      return
    }
    const result = resolveRequest(input, app)
    if (result.kind === 'service') select(result.service)
    else setLocalReply(result.text)
    setInput('')
  }
  const props = {
    profile: app.profile,
    signedIn: app.signedIn,
    onLogin: () => app.requireLogin('accessibility'),
    onSave: app.addOrder,
    onTickets: () => {
      ai.cancel()
      app.go('tickets')
    },
    onBack: () => {
      app.setVoiceService(null)
      setStage('')
    },
    headerAction: (
      <button
        className={styles.changeService}
        aria-label="Đổi dịch vụ"
        onClick={() => {
          app.setVoiceService(null)
          setStage('')
          setShowServices(true)
        }}
      >
        <Icon name="grid" size={18} />
        <span>Đổi dịch vụ</span>
      </button>
    ),
    embedded: true,
    aiController: ai.ui,
    onStepChange: setStage,
    onReadReview: readout.read,
  }
  return (
    <div
      className={styles.experience}
      data-active={Boolean(service)}
      data-ai-connected={ai.connected}
      data-state={ai.recording ? 'listening' : ai.busy ? 'thinking' : error ? 'error' : 'ready'}
    >
      <aside className={styles.companion} aria-label="Điều khiển hội thoại với MiMi">
        <span className={styles.outputBadge}>
          <Icon name={reader ? 'headphones' : 'volume'} size={18} />
          {reader ? 'Giọng MiMi tắt' : 'Giọng MiMi bật'}
        </span>
        <div className={styles.portrait} aria-hidden="true">
          <span className={styles.orbit} />
          <span className={styles.sparkle}>✦</span>
          <Mascot pose={ai.recording ? 'callListening' : ai.busy ? 'callThinking' : 'callIdle'} />
        </div>
        <div
          className={styles.status}
          role="status"
          aria-live={reader ? 'polite' : 'off'}
          aria-atomic="true"
        >
          <span className={styles.statusDot} />
          {status}
        </div>
        <button
          className={styles.start}
          onClick={() => {
            autoAttempt.current = true
            autoInitiated.current = false
            if (ready) {
              setNotice('')
              setSessionStarted(true)
              setSessionEnded(false)
              ai.startConversation()
            } else
              setNotice(
                ai.enabled
                  ? 'Chưa kết nối được giọng nói. Bạn thử lại hoặc nhập yêu cầu.'
                  : 'Chưa kết nối được giọng nói. Bạn có thể nhập yêu cầu.',
              )
          }}
          disabled={ai.conversationActive || ai.startingMic || ai.busy}
        >
          <span className={styles.callMark} aria-hidden="true">
            <svg viewBox="0 0 40 32">
              {[10, 18, 26, 18, 10].map((height, index) => (
                <rect
                  key={index}
                  x={5 + index * 7}
                  y={(32 - height) / 2}
                  width="3"
                  height={height}
                  rx="1.5"
                  fill="currentColor"
                />
              ))}
            </svg>
          </span>
          {ai.conversationActive ? 'Hội thoại đang mở' : 'Bắt đầu trò chuyện'}
        </button>
        <div className={styles.callActions}>
          <button
            onClick={() => ai.pauseMicrophone()}
            disabled={!ai.conversationActive && !ai.startingMic}
          >
            <Icon name="micOff" size={21} />
            Tắt micro
          </button>
          <button
            onClick={() => {
              ai.interrupt()
              if (ready) {
                setSessionStarted(true)
                ai.startConversation()
              }
            }}
            disabled={!ai.busy}
            aria-describedby="access-interrupt-help"
          >
            <Icon name="volume" size={21} />
            Ngắt lời
          </button>
        </div>
        <span id="access-interrupt-help" className={styles.replyAnnouncement}>
          Dừng phản hồi hiện tại để nói tiếp với MiMi.
        </span>
        <button
          className={styles.end}
          onClick={end}
          disabled={!sessionStarted && !ai.busy && !service}
        >
          <Icon name="close" size={20} />
          Kết thúc phiên
        </button>
      </aside>
      <section className={styles.conversation} aria-labelledby="access-title">
        {readout.error && (
          <p role="alert" className={styles.error}>
            {readout.error}
          </p>
        )}
        <div
          className={styles.replyAnnouncement}
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {readout.announcement}
        </div>
        {!service && (
          <h1 id="access-title" ref={heading} tabIndex={-1} className={styles.replyAnnouncement}>
            Trò chuyện với MiMi
          </h1>
        )}
        {service && (
          <h1 id="access-title" ref={heading} tabIndex={-1} className={styles.replyAnnouncement}>
            {serviceNames[service]}
          </h1>
        )}
        {error && (
          <div role="alert" className={styles.error}>
            <Icon name="chat" size={24} />
            <div>
              <h2>
                {/micro|quyền/i.test(ai.error || notice)
                  ? 'Chưa mở được micro'
                  : 'Chưa kết nối được MiMi'}
              </h2>
              <p>{error}</p>
              {ai.enabled && !ai.connected && (
                <button
                  className={styles.secondary}
                  onClick={() => {
                    setNotice('')
                    ai.endConversation()
                  }}
                >
                  Thử kết nối lại
                </button>
              )}
            </div>
          </div>
        )}
        {!service && (
          <>
            {finalReply && (
              <section className={styles.answer} aria-label="Phản hồi gần nhất">
                <h2>MiMi</h2>
                <p>{finalReply}</p>
              </section>
            )}
          </>
        )}
        <div
          className={styles.replyAnnouncement}
          role="status"
          aria-live={reader ? 'polite' : 'off'}
          aria-atomic="true"
        >
          {finalReply}
        </div>
        {service === 'cinema' && <CinemaBookingSurface {...props} />}
        {service === 'bus' && <BusTaskSurface {...props} />}
        {service === 'highlands' && <HighlandsTaskSurface {...props} />}
        <div className={styles.entryActions}>
          <button
            className={styles.secondary}
            onClick={() => setComposerOpen(!composerOpen)}
            aria-expanded={composerOpen}
            aria-controls="access-composer"
          >
            <Icon name="chat" size={21} />
            Nhập yêu cầu
            <Icon name="chevronDown" size={18} />
          </button>
          {!service && (
            <button
              className={styles.secondary}
              onClick={() => setShowServices(!showServices)}
              aria-expanded={showServices}
              aria-controls="access-services"
            >
              <Icon name="grid" size={20} />
              Tự chọn dịch vụ
            </button>
          )}
        </div>
        {composerOpen && (
          <Form
            id="access-composer"
            className={styles.composer}
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
          >
            <label htmlFor="access-request">Yêu cầu của bạn</label>
            <textarea
              ref={requestInput}
              id="access-request"
              name="request"
              required
              maxLength={500}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={service ? undefined : 'Ví dụ: Mình muốn đặt vé xe đi Đà Lạt'}
              rows={3}
            />
            <FieldError name="request" />
            <div className={styles.actions}>
              <button className={styles.primary} type="submit" disabled={ai.busy}>
                Gửi yêu cầu
                <Icon name="arrowRight" size={20} />
              </button>
            </div>
          </Form>
        )}
        {showServices && !service && (
          <div
            id="access-services"
            className={styles.serviceOptions}
            aria-label="Dịch vụ có thể tự chọn"
          >
            {(['cinema', 'bus', 'highlands'] as const).map((item) => (
              <button key={item} onClick={() => select(item)}>
                <span aria-hidden="true">
                  <ServiceArtwork service={item} />
                </span>
                {serviceNames[item]}
                <Icon name="arrowRight" size={20} />
              </button>
            ))}
          </div>
        )}
        {stage === 'review' && (
          <p className={styles.confirmation}>
            <Icon name="shield" size={20} />
            Chỉ tiếp tục sau khi bạn kiểm tra và xác nhận thông tin.
          </p>
        )}
      </section>
    </div>
  )
}
