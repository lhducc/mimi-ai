import { useRef, useState } from 'react'
import { useApp } from '@/app/AppContext'
import type { Reminder } from '@/shared/types/services'
import { Form, FieldError } from '@/shared/ui/Form'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Icon } from '@/shared/ui/Icon'
import { Mascot } from '@/shared/ui/Brand'
import { ReminderNotice } from '@/shared/ui/ReminderNotice'
import { CalendarDateTime } from './CalendarDateTime'
import styles from './Calendar.module.css'

const dayLabel = (value: string) =>
  new Date(value).toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
const timeLabel = (value: string) =>
  new Date(value).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false })
const dateKey = (value: string) => new Date(value).toLocaleDateString('en-CA')

export function CalendarPage() {
  const { reminders, saveReminders, signedIn, requireLogin } = useApp()
  const [draft, setDraft] = useState<Reminder | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [filter, setFilter] = useState<'pending' | 'done'>('pending')
  const [deleting, setDeleting] = useState<string | null>(null)
  const editor = useRef<HTMLDivElement>(null)
  function edit(item?: Reminder) {
    setError('')
    setDraft(item ?? { id: crypto.randomUUID(), text: '', at: '', done: false })
    requestAnimationFrame(() => {
      editor.current?.scrollIntoView({ block: 'nearest' })
      editor.current
        ?.querySelector<HTMLInputElement>('[name=scheduleText]')
        ?.focus({ preventScroll: true })
    })
  }
  async function save(items: Reminder[]) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await saveReminders(items)
      setDraft(null)
      setDeleting(null)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Chưa lưu được lịch.')
    } finally {
      setBusy(false)
    }
  }
  const visible = reminders
    .filter((item) => item.done === (filter === 'done'))
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
  const days = [...new Set(visible.map((item) => dateKey(item.at)))]
  const pending = reminders.filter((item) => !item.done).length
  return (
    <section className={styles.calendar}>
      <PageHeader
        title="Lịch cá nhân"
        icon="calendar"
        action={
          signedIn && (
            <button className="primary-button" disabled={busy} onClick={() => edit()}>
              <Icon name="plus" size={18} />
              Thêm lịch
            </button>
          )
        }
      />
      <ReminderNotice items={reminders} />
      {!signedIn ? (
        <button className="primary-button" onClick={() => requireLogin('calendar')}>
          Đăng nhập để xem lịch
        </button>
      ) : (
        <>
          {draft && (
            <div ref={editor} className={styles.editor}>
              <div className={styles.editorHeading}>
                <span className={styles.editorIcon}>
                  <Icon name="calendar" size={22} />
                </span>
                <h2>
                  {reminders.some((item) => item.id === draft.id)
                    ? 'Chỉnh sửa cuộc hẹn'
                    : 'Cuộc hẹn mới'}
                </h2>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Đóng chỉnh sửa lịch"
                  disabled={busy}
                  onClick={() => setDraft(null)}
                >
                  <Icon name="close" size={18} />
                </button>
              </div>
              <Form
                className={styles.form}
                validate={(field) => {
                  if (!field.name.endsWith('Date') || !field.value) return ''
                  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(field.value)
                  if (!match) return 'Nhập ngày theo dạng dd/mm/yyyy.'
                  const date = new Date(+match[3]!, +match[2]! - 1, +match[1]!)
                  return date.getDate() === +match[1]! &&
                    date.getMonth() === +match[2]! - 1 &&
                    date.getFullYear() === +match[3]!
                    ? ''
                    : 'Ngày này không tồn tại. Bạn kiểm tra lại nhé.'
                }}
                onSubmit={(event) => {
                  event.preventDefault()
                  if (draft.endAt && Date.parse(draft.endAt) <= Date.parse(draft.at)) {
                    setError('Giờ kết thúc phải sau giờ bắt đầu.')
                    editor.current
                      ?.querySelector<HTMLInputElement>('[name=scheduleEndDate]')
                      ?.focus()
                    return
                  }
                  if (
                    !draft.at ||
                    (draft.endAt === undefined &&
                      editor.current?.querySelector<HTMLInputElement>('[name=scheduleEndDate]')
                        ?.value)
                  ) {
                    setError('Bạn kiểm tra lại ngày và giờ đã nhập nhé.')
                    return
                  }
                  void save([...reminders.filter((item) => item.id !== draft.id), draft])
                }}
              >
                <label className={styles.subject}>
                  Nội dung
                  <input
                    name="scheduleText"
                    required
                    maxLength={500}
                    placeholder="Ví dụ: Họp nhóm, hẹn ăn tối…"
                    value={draft.text}
                    onChange={(event) => {
                      setDraft({ ...draft, text: event.target.value })
                      setError('')
                    }}
                  />
                  <FieldError name="scheduleText" />
                </label>
                <div className={styles.dateFields}>
                  <CalendarDateTime
                    key={`${draft.id}-start`}
                    label="Bắt đầu"
                    name="scheduleStart"
                    required
                    value={draft.at}
                    onChange={(at) => {
                      setDraft({ ...draft, at })
                      setError('')
                    }}
                  />
                  <CalendarDateTime
                    key={`${draft.id}-end`}
                    label="Kết thúc"
                    name="scheduleEnd"
                    value={draft.endAt ?? ''}
                    onChange={(endAt) => {
                      setDraft({ ...draft, endAt: endAt || undefined })
                      setError('')
                    }}
                  />
                </div>
                {error && (
                  <p className={styles.error} role="alert">
                    {error}
                  </p>
                )}
                <div className={styles.formActions}>
                  <button
                    type="button"
                    className="soft-button"
                    disabled={busy}
                    onClick={() => setDraft(null)}
                  >
                    Hủy
                  </button>
                  <button className="primary-button" disabled={busy}>
                    <Icon name="check" size={18} />
                    {busy ? 'Đang lưu…' : 'Lưu lịch'}
                  </button>
                </div>
              </Form>
            </div>
          )}
          <div className={styles.toolbar} role="group" aria-label="Lọc lịch cá nhân">
            <button aria-pressed={filter === 'pending'} onClick={() => setFilter('pending')}>
              Chưa hoàn thành <span>{pending}</span>
            </button>
            <button aria-pressed={filter === 'done'} onClick={() => setFilter('done')}>
              Đã xong <span>{reminders.length - pending}</span>
            </button>
          </div>
          {!draft && error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          {days.map((day) => {
            const items = visible.filter((item) => dateKey(item.at) === day)
            const date = new Date(items[0]!.at)
            return (
              <section className={styles.dayGroup} key={day} aria-label={dayLabel(items[0]!.at)}>
                <div className={styles.dayHeading}>
                  <span className={styles.dateStamp}>
                    <small>THÁNG {date.getMonth() + 1}</small>
                    <strong>{date.getDate()}</strong>
                  </span>
                  <div>
                    <h2>{dayLabel(items[0]!.at)}</h2>
                    <span>{items.length} cuộc hẹn</span>
                  </div>
                </div>
                <div className={styles.timeline}>
                  {items.map((item) => (
                    <article className={styles.event} data-done={item.done} key={item.id}>
                      <div className={styles.eventTime}>
                        <time dateTime={item.at}>{timeLabel(item.at)}</time>
                        {item.endAt && <span>đến {timeLabel(item.endAt)}</span>}
                      </div>
                      <div className={styles.eventBody}>
                        <h3>{item.text}</h3>
                        {item.endAt && dateKey(item.at) !== dateKey(item.endAt) && (
                          <p>Kết thúc {dayLabel(item.endAt)}</p>
                        )}
                        <div className={styles.eventActions}>
                          <button
                            className={styles.complete}
                            disabled={busy}
                            onClick={() =>
                              void save(
                                reminders.map((value) =>
                                  value.id === item.id ? { ...value, done: !value.done } : value,
                                ),
                              )
                            }
                          >
                            <Icon name={item.done ? 'history' : 'check'} size={16} />
                            {item.done ? 'Mở lại' : 'Đã xong'}
                          </button>
                          <button disabled={busy} onClick={() => edit(item)}>
                            Sửa
                          </button>
                          <button
                            className={styles.delete}
                            disabled={busy}
                            onClick={() => setDeleting(deleting === item.id ? null : item.id)}
                          >
                            Xóa
                          </button>
                        </div>
                        {deleting === item.id && (
                          <div className={styles.deleteConfirm}>
                            <span>Xóa cuộc hẹn này?</span>
                            <button disabled={busy} onClick={() => setDeleting(null)}>
                              Giữ lại
                            </button>
                            <button
                              disabled={busy}
                              onClick={() =>
                                void save(reminders.filter((value) => value.id !== item.id))
                              }
                            >
                              Xác nhận xóa
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )
          })}
          {!visible.length && !draft && (
            <div className={styles.empty}>
              <div className={styles.emptyArt}>
                <Mascot pose="welcome" />
                <span>
                  <Icon name="calendar" size={32} />
                </span>
              </div>
              <h2>
                {filter === 'done'
                  ? 'Chưa có lịch đã hoàn thành'
                  : 'Dành chỗ cho những cuộc hẹn của bạn'}
              </h2>
              <p>
                {filter === 'done'
                  ? 'Những việc bạn đánh dấu xong sẽ xuất hiện ở đây.'
                  : 'Lưu một cuộc hẹn để MiMi cùng bạn sắp xếp thời gian.'}
              </p>
              {filter === 'pending' && (
                <button className="soft-button" onClick={() => edit()}>
                  <Icon name="plus" size={18} />
                  Thêm cuộc hẹn đầu tiên
                </button>
              )}
            </div>
          )}
        </>
      )}
    </section>
  )
}
