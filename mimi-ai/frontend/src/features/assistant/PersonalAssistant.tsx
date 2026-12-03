import { ReminderNotice } from '@/shared/ui/ReminderNotice'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { DemoOrder, Reminder, Service } from '@/shared/types/services'
import { Form, FieldError } from '@/shared/ui/Form'
import { Mascot, Wave } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { resolveRequest } from './resolveRequest'
import type { AiAssistant } from './useAiAssistant'
import styles from './PersonalAssistant.module.css'

type Props = {
  ai: AiAssistant
  reply: string
  onReply: (text: string) => void
  active: boolean
  onActivate: () => void
  profile: { name: string; email: string; phone: string; area: string }
  signedIn: boolean
  orders: DemoOrder[]
  reminders: Reminder[]
  saveReminders: (items: Reminder[]) => Promise<void>
  onService: (service: Service, text: string) => void
  onExchange: (user: string, reply: string) => void
  onClose: () => void
  onLogin: () => void
}
export function PersonalAssistant(props: Props) {
  const panelRef = useRef<HTMLElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const tasksRef = useRef<HTMLDetailsElement>(null)
  const [text, setText] = useState('')
  const { ai, reply } = props
  const [adding, setAdding] = useState(false)
  const [tasksVisible, setTasksVisible] = useState(false)
  const [reminderText, setReminderText] = useState('')
  const [at, setAt] = useState('')
  const [endAt, setEndAt] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const closeFromKeyboard = useEffectEvent(() => close())
  useEffect(() => {
    if (!props.active && !ai.conversationActive) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) closeFromKeyboard()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [props.active, ai.conversationActive])
  useEffect(() => {
    if (!props.active) return
    const previous = document.activeElement
    panelRef.current?.focus({ preventScroll: true })
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true })
    }
  }, [props.active])
  useEffect(() => {
    if (adding && tasksRef.current) tasksRef.current.open = true
  }, [adding])
  function send(raw: string) {
    if (!props.signedIn) {
      props.onLogin()
      return
    }
    if (!raw.trim()) return
    if (/công việc|việc cần nhớ|nhắc|lịch/i.test(raw)) setTasksVisible(true)
    const result = resolveRequest(raw, props)
    if (ai.enabled && (result.kind === 'service' || result.unrecognized)) {
      if (ai.send(raw)) setText('')
      return
    }
    if (result.kind === 'service') {
      ai.cancel()
      props.onService(result.service, raw)
      return
    }
    ai.replyLocally(raw, result.text)
    setText('')
    if (result.addReminder) {
      setReminderText(raw.replace(/^.*?nhắc(?:\s+tôi)?\s*/i, ''))
      setAdding(true)
    }
  }
  async function addReminder() {
    if (saving) return
    if (
      !Number.isFinite(new Date(at).getTime()) ||
      (new Date(at).getTime() <= Date.now() &&
        props.reminders.find((item) => item.id === editingId)?.at !== new Date(at).toISOString())
    ) {
      setError('Chọn thời gian trong tương lai nhé.')
      panelRef.current?.querySelector<HTMLElement>('[name=reminderAt]')?.focus()
      return
    }
    if (endAt && (!Number.isFinite(new Date(endAt).getTime()) || new Date(endAt) <= new Date(at))) {
      setError('Giờ kết thúc phải sau giờ bắt đầu.')
      return
    }
    setSaving(true)
    try {
      await props.saveReminders([
        ...props.reminders.filter((item) => item.id !== editingId),
        {
          id: editingId ?? crypto.randomUUID(),
          text: reminderText.trim(),
          at: new Date(at).toISOString(),
          endAt: endAt ? new Date(endAt).toISOString() : undefined,
          done: props.reminders.find((item) => item.id === editingId)?.done ?? false,
        },
      ])
    } catch {
      return
    } finally {
      setSaving(false)
    }
    setEditingId(null)
    setAdding(false)
    setReminderText('')
    setAt('')
    setEndAt('')
    setError('')
    ai.replyLocally(reminderText.trim(), 'Đã lưu lịch của bạn.')
  }
  function close() {
    ai.cancel()
    setTasksVisible(false)
    props.onClose()
  }
  function activate() {
    if (!props.signedIn) {
      props.onLogin()
      return
    }
    props.onActivate()
    if (ai.connected && ai.capabilities.stt && ai.capabilities.llm) ai.startConversation()
  }
  const inSession = props.active || ai.conversationActive
  const mascotPose =
    ai.recording || ai.startingMic
      ? 'callListening'
      : ai.phase === 'speaking' || ai.phase === 'opening'
        ? 'callSuggesting'
        : ai.busy
          ? 'callThinking'
          : inSession
            ? 'callWaiting'
            : 'callIdle'
  const conversationLabel =
    ai.waitingMessage ||
    (ai.startingMic
      ? 'Đang mở micro…'
      : ai.recording
        ? 'MiMi đang nghe bạn.'
        : ai.phase === 'speaking'
          ? 'MiMi đang nói với bạn.'
          : ai.phase === 'opening'
            ? 'MiMi đang mở dịch vụ cho bạn.'
            : ai.busy
              ? 'MiMi đang suy nghĩ…'
              : 'Bạn cứ nói tiếp nhé.')
  return (
    <aside
      ref={panelRef}
      tabIndex={-1}
      role="region"
      aria-label="MiMi bên bạn"
      className={`companion ${styles.card}`}
      data-assistant-active={inSession}
      data-ai-connected={ai.connected}
      data-voice-state={ai.phase}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && inSession) {
          event.stopPropagation()
          close()
        }
      }}
    >
      <ReminderNotice items={props.reminders} />
      <div className="companion-status">
        <span />
        MiMi luôn ở đây
      </div>
      <div className="companion-orb">
        <Mascot pose={mascotPose} className={styles.companionMascot} />
        <span className="orb-star">✦</span>
      </div>
      <div className={styles.introStage} data-calling={ai.conversationActive}>
        <div className={styles.introRest} aria-hidden={ai.conversationActive || undefined}>
          <h2 id="personal-assistant-title">
            Bạn cứ nói,
            <br />
            MiMi lo!
          </h2>
          <p className={styles.cardDescription} role={inSession ? 'status' : undefined}>
            {inSession ? (
              <span className={styles.sessionDescription}>
                {ai.error
                  ? ai.error
                  : ai.waitingMessage
                    ? ai.waitingMessage
                    : ai.startingMic
                      ? 'Đang mở micro…'
                      : ai.recording
                        ? 'MiMi đang nghe bạn.'
                        : ai.phase === 'speaking'
                          ? 'MiMi đang nói với bạn.'
                          : ai.phase === 'opening'
                            ? 'MiMi đang mở dịch vụ cho bạn.'
                            : ai.busy
                              ? 'MiMi đang suy nghĩ…'
                              : reply}
              </span>
            ) : (
              <>
                Một lời nói, bớt nhiều thao tác.
                <br />
                Cùng MiMi lên kế hoạch hôm nay nhé.
              </>
            )}
          </p>
        </div>
        {ai.conversationActive && (
          <div className={styles.conversation}>
            <div className={styles.conversationStatus} role="status">
              <Icon
                name={
                  ai.recording || ai.startingMic
                    ? 'mic'
                    : ai.phase === 'speaking'
                      ? 'volume'
                      : 'sparkles'
                }
                size={15}
              />
              {conversationLabel}
            </div>
            <div
              className={styles.conversationText}
              tabIndex={0}
              role="region"
              aria-label="Nội dung cuộc nói chuyện"
            >
              {ai.response && ai.heard && <p className={styles.heard}>Bạn · {ai.heard}</p>}
              <p className={styles.speaker}>
                {ai.response ? 'MiMi' : ai.heard ? 'Bạn đang nói' : 'MiMi bên bạn'}
              </p>
              <p className={styles.utterance}>
                {ai.response ||
                  ai.waitingMessage ||
                  ai.heard ||
                  'Bạn cứ nói,\nmình đang lắng nghe.'}
              </p>
            </div>
          </div>
        )}
      </div>
      <button
        className="companion-call"
        aria-label={
          ai.conversationActive
            ? 'Kết thúc cuộc nói chuyện'
            : ai.busy
              ? 'Dừng phản hồi'
              : 'Hỏi MiMi ngay'
        }
        aria-pressed={ai.conversationActive}
        onClick={() => (ai.conversationActive ? close() : ai.busy ? ai.cancel() : activate())}
      >
        <Wave active={ai.conversationActive || ai.busy} />
        <span>
          {ai.conversationActive
            ? 'Kết thúc cuộc nói chuyện'
            : ai.busy
              ? 'Dừng phản hồi'
              : 'Hỏi MiMi ngay'}
        </span>
      </button>
      <div className="companion-divider" />
      <span className="small-label">THỬ CÙNG MIMI</span>
      <button
        className="suggestion-bubble"
        onClick={() => {
          props.onActivate()
          send('Lịch trình sắp tới của mình')
        }}
      >
        “Lịch trình sắp tới của mình?” <Icon name="calendar" size={17} />
      </button>
      <button
        className="suggestion-bubble"
        onClick={() => {
          props.onActivate()
          send('Cùng mình lên kế hoạch chuyến đi')
        }}
      >
        “Cùng mình lên kế hoạch chuyến đi” <Icon name="arrowRight" size={17} />
      </button>
      <div className={styles.cardChat}>
        <Form
          className={styles.cardComposer}
          onSubmit={(event) => {
            event.preventDefault()
            props.onActivate()
            send(text)
          }}
        >
          <label className={styles.srOnly} htmlFor="assistant-request">
            Yêu cầu cho trợ lý
          </label>
          <input
            ref={input}
            id="assistant-request"
            name="request"
            maxLength={500}
            required
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Hoặc nhắn MiMi…"
          />
          <button type="submit" aria-label="Gửi cho trợ lý" disabled={!text.trim()}>
            <Icon name="arrowRight" size={18} />
          </button>
          <FieldError name="request" />
        </Form>
        {inSession && (
          <span className={styles.srOnly}>
            {ai.enabled
              ? ai.connected
                ? ai.capabilities.llm
                  ? ai.capabilities.stt
                    ? 'Sẵn sàng nghe'
                    : 'Nhập yêu cầu'
                  : 'AI chưa bật · Chưa thu âm'
                : 'AI chưa kết nối · Chưa thu âm'
              : 'Chưa thu âm'}
          </span>
        )}
      </div>
      {
        <details
          ref={tasksRef}
          className={styles.tasks}
          open={adding || tasksVisible}
          onToggle={(event) => setTasksVisible(event.currentTarget.open)}
        >
          <summary>
            Lịch & việc cần nhớ ({props.reminders.filter((item) => !item.done).length})
          </summary>
          <div className={styles.taskHeading}>
            <h3 id="reminders-title">Việc cần nhớ</h3>
            <button
              className="text-button"
              onClick={() => {
                if (!props.signedIn) {
                  props.onLogin()
                  return
                }
                setEditingId(null)
                setReminderText('')
                setAt('')
                setEndAt('')
                setAdding(!adding)
              }}
            >
              <Icon name="plus" size={16} /> Thêm việc
            </button>
          </div>
          {adding && (
            <Form
              className={styles.reminderForm}
              onSubmit={(e) => {
                e.preventDefault()
                addReminder()
              }}
            >
              <label>
                Nội dung việc
                <input
                  name="reminder"
                  required
                  maxLength={150}
                  value={reminderText}
                  onChange={(e) => setReminderText(e.target.value)}
                />
                <FieldError name="reminder" />
              </label>
              <label>
                Thời gian
                <input
                  name="reminderAt"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? 'reminder-time-error' : undefined}
                  type="datetime-local"
                  required
                  value={at}
                  onChange={(e) => {
                    setAt(e.target.value)
                    setError('')
                  }}
                />
                <FieldError name="reminderAt" />
              </label>
              <label>
                Kết thúc (tùy chọn)
                <input
                  name="reminderEndAt"
                  type="datetime-local"
                  value={endAt}
                  onChange={(event) => {
                    setEndAt(event.target.value)
                    setError('')
                  }}
                />
                <FieldError name="reminderEndAt" />
              </label>
              {error && (
                <p id="reminder-time-error" role="alert">
                  {error}
                </p>
              )}
              <button className="soft-button" type="submit" disabled={saving}>
                Lưu việc
              </button>
            </Form>
          )}
          {props.reminders.length ? (
            <ul>
              {[...props.reminders]
                .sort((a, b) => a.at.localeCompare(b.at))
                .map((item) => (
                  <li key={item.id} data-done={item.done}>
                    <label className={styles.taskContent}>
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() =>
                          void props
                            .saveReminders(
                              props.reminders.map((r) =>
                                r.id === item.id ? { ...r, done: !r.done } : r,
                              ),
                            )
                            .catch(() => undefined)
                        }
                      />
                      <span>
                        <span className={item.done ? styles.done : ''}>{item.text}</span>
                        <small className={styles.taskDate}>
                          <Icon name="calendar" size={13} />
                          {new Date(item.at).toLocaleDateString('vi-VN', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                          })}
                        </small>
                        <small className={styles.taskTime}>
                          <Icon name="clock" size={13} />
                          {new Date(item.at).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: false,
                          })}
                          {item.endAt &&
                            ` – ${new Date(item.endAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false })}`}
                        </small>
                        {item.endAt &&
                          new Date(item.at).toDateString() !==
                            new Date(item.endAt).toDateString() && (
                            <small className={styles.taskDate}>
                              Đến {new Date(item.endAt).toLocaleDateString('vi-VN')}
                            </small>
                          )}
                      </span>
                    </label>
                    <div className={styles.taskActions}>
                      <button
                        className="text-button"
                        aria-label={`Sửa việc ${item.text}`}
                        onClick={() => {
                          const localInput = (value: string) => {
                            const date = new Date(value)
                            return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
                              .toISOString()
                              .slice(0, 16)
                          }
                          setEditingId(item.id)
                          setReminderText(item.text)
                          setAt(localInput(item.at))
                          setEndAt(item.endAt ? localInput(item.endAt) : '')
                          setAdding(true)
                        }}
                      >
                        Sửa
                      </button>
                      <button
                        className="icon-button"
                        aria-label={`Xóa việc ${item.text}`}
                        onClick={() =>
                          void props
                            .saveReminders(props.reminders.filter((r) => r.id !== item.id))
                            .catch(() => undefined)
                        }
                      >
                        <Icon name="close" size={16} />
                      </button>
                    </div>
                  </li>
                ))}
            </ul>
          ) : (
            <p className="data-note">Chưa có việc nào. Mình bắt đầu từ một việc nhỏ nhé.</p>
          )}
        </details>
      }
    </aside>
  )
}
