import { useEffect, useRef, useState } from 'react'
import type { DemoOrder, Reminder, Service } from '@/shared/types/services'
import { Form, FieldError } from '@/shared/ui/Form'
import { Mascot } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import { resolveRequest } from './resolveRequest'
import styles from './PersonalAssistant.module.css'

type Props = {
  profile: { name: string; email: string; phone: string; area: string }
  signedIn: boolean
  orders: DemoOrder[]
  reminders: Reminder[]
  saveReminders: (items: Reminder[]) => void
  onService: (service: Service, text: string) => void
  onExchange: (user: string, reply: string) => void
  onClose: () => void
  onLogin: () => void
}
export function PersonalAssistant(props: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [reply, setReply] = useState(
    'MiMi đây! Bạn muốn xem lịch trình, hỏi về vé & đơn hay thêm một việc cần nhớ?',
  )
  const [adding, setAdding] = useState(false)
  const [reminderText, setReminderText] = useState('')
  const [at, setAt] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    const panel = dialog.current
    const previous = document.activeElement
    panel?.showModal()
    return () => {
      panel?.close()
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true })
    }
  }, [])
  function send(raw: string) {
    if (!raw.trim()) return
    const result = resolveRequest(raw, props)
    if (result.kind === 'service') {
      props.onService(result.service, raw)
      return
    }
    setReply(result.text)
    props.onExchange(raw, result.text)
    setText('')
    if (result.addReminder) {
      setReminderText(raw.replace(/^.*?nhắc(?:\s+tôi)?\s*/i, ''))
      setAdding(true)
    }
  }
  function addReminder() {
    if (new Date(at).getTime() <= Date.now()) {
      setError('Chọn thời gian trong tương lai nhé.')
      dialog.current?.querySelector<HTMLElement>('[name=reminderAt]')?.focus()
      return
    }
    props.saveReminders([
      ...props.reminders,
      {
        id: crypto.randomUUID(),
        text: reminderText.trim(),
        at: new Date(at).toISOString(),
        done: false,
      },
    ])
    setAdding(false)
    setReminderText('')
    setAt('')
    setError('')
    setReply(
      'Đã lưu việc cần nhớ trên thiết bị. MiMi chưa gửi thông báo nền trong bản demo này nhé.',
    )
  }
  return (
    <dialog
      ref={dialog}
      className={styles.panel}
      aria-labelledby="personal-assistant-title"
      onCancel={props.onClose}
    >
      <header className={styles.header}>
        <div>
          <Icon name="mic" size={20} />
          <h2 id="personal-assistant-title">MiMi bên bạn</h2>
        </div>
        <button className="icon-button" aria-label="Đóng trợ lý" onClick={props.onClose}>
          <Icon name="close" />
        </button>
      </header>
      <p className={styles.demo}>Voice demo · Chạm gợi ý hoặc nhập, chưa thu âm.</p>
      <div className={styles.reply}>
        <Mascot pose="callIdle" />
        <p role="status">{reply}</p>
      </div>
      <div className={styles.suggestions}>
        {[
          'Lịch trình sắp tới của tôi',
          'Đơn Highlands của tôi',
          'Thông tin cá nhân',
          'Danh sách công việc',
        ].map((item) => (
          <button key={item} onClick={() => send(item)}>
            {item}
          </button>
        ))}
      </div>
      <Form
        className={styles.composer}
        onSubmit={(e) => {
          e.preventDefault()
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
          onChange={(e) => setText(e.target.value)}
          placeholder="Hỏi MiMi ngay tại đây…"
        />
        <button
          className="icon-button"
          type="submit"
          aria-label="Gửi cho trợ lý"
          disabled={!text.trim()}
        >
          <Icon name="arrowRight" />
        </button>
        <FieldError name="request" />
      </Form>
      <section className={styles.tasks} aria-labelledby="reminders-title">
        <div className={styles.taskHeading}>
          <h3 id="reminders-title">Việc cần nhớ</h3>
          <button
            className="text-button"
            onClick={() => (props.signedIn ? setAdding(!adding) : props.onLogin())}
          >
            <Icon name="plus" size={16} /> Thêm việc
          </button>
        </div>
        <p className="data-note">Lưu local · Chưa có thông báo nền.</p>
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
            {error && (
              <p id="reminder-time-error" role="alert">
                {error}
              </p>
            )}
            <button className="soft-button" type="submit">
              Lưu việc
            </button>
          </Form>
        )}
        {props.reminders.length ? (
          <ul>
            {[...props.reminders]
              .sort((a, b) => a.at.localeCompare(b.at))
              .map((item) => (
                <li key={item.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() =>
                        props.saveReminders(
                          props.reminders.map((r) =>
                            r.id === item.id ? { ...r, done: !r.done } : r,
                          ),
                        )
                      }
                    />
                    <span>
                      <span className={item.done ? styles.done : ''}>{item.text}</span>
                      <small>{new Date(item.at).toLocaleString('vi-VN')}</small>
                    </span>
                  </label>
                  <button
                    className="icon-button"
                    aria-label={`Xóa việc ${item.text}`}
                    onClick={() =>
                      props.saveReminders(props.reminders.filter((r) => r.id !== item.id))
                    }
                  >
                    <Icon name="close" size={16} />
                  </button>
                </li>
              ))}
          </ul>
        ) : (
          <p className="data-note">Chưa có việc nào. Mình bắt đầu từ một việc nhỏ nhé.</p>
        )}
      </section>
      <div className={styles.services}>
        {(['cinema', 'bus', 'highlands'] as Service[]).map((service) => (
          <button
            className="soft-button"
            key={service}
            onClick={() =>
              props.onService(
                service,
                service === 'bus'
                  ? 'Mình muốn đặt vé xe'
                  : service === 'cinema'
                    ? 'Mình muốn xem phim'
                    : 'Mình muốn đặt Highlands',
              )
            }
          >
            {service === 'bus'
              ? 'Đặt vé xe'
              : service === 'cinema'
                ? 'Đặt vé phim'
                : 'Đặt Highlands'}
          </button>
        ))}
      </div>
    </dialog>
  )
}
