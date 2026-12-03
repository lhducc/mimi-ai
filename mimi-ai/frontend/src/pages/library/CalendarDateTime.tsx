import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/shared/ui/Icon'
import { FieldError } from '@/shared/ui/Form'
import styles from './Calendar.module.css'

function parts(value: string) {
  if (!value) return { date: '', time: '' }
  const date = new Date(value)
  return {
    date: `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`,
    time: `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`,
  }
}
function parseDate(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value)
  if (!match) return null
  const date = new Date(+match[3]!, +match[2]! - 1, +match[1]!)
  return date.getDate() === +match[1]! &&
    date.getMonth() === +match[2]! - 1 &&
    date.getFullYear() === +match[3]!
    ? date
    : null
}
export function CalendarDateTime({
  label,
  name,
  value,
  required,
  onChange,
}: {
  label: string
  name: string
  value: string
  required?: boolean
  onChange: (value: string) => void
}) {
  const [date, setDate] = useState(() => parts(value).date)
  const [time, setTime] = useState(() => parts(value).time)
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState(() => (value ? new Date(value) : new Date()))
  const root = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    if (window.matchMedia('(max-width: 760px)').matches)
      requestAnimationFrame(() =>
        root.current?.querySelector('[role=group]')?.scrollIntoView({ block: 'nearest' }),
      )
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])
  function change(nextDate: string, nextTime: string) {
    setDate(nextDate)
    setTime(nextTime)
    const parsed = parseDate(nextDate)
    if (parsed && /^([01]\d|2[0-3]):[0-5]\d$/.test(nextTime)) {
      parsed.setHours(Number(nextTime.slice(0, 2)), Number(nextTime.slice(3)), 0, 0)
      onChange(parsed.toISOString())
    } else onChange('')
  }
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const offset = (first.getDay() + 6) % 7
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  return (
    <div
      ref={root}
      className={styles.dateField}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation()
          setOpen(false)
          toggle.current?.focus()
        }
      }}
    >
      <span className={styles.fieldLabel}>
        {label}
        {!required && <small>Tùy chọn</small>}
      </span>
      <div className={styles.dateInputs}>
        <div className={styles.dateInput}>
          <input
            aria-label={label}
            name={`${name}Date`}
            pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}"
            data-pattern-message="Nhập ngày theo dạng dd/mm/yyyy."
            required={required || Boolean(time)}
            placeholder="dd/mm/yyyy"
            inputMode="numeric"
            maxLength={10}
            value={date}
            onChange={(event) => change(event.target.value, time)}
          />
          <button
            ref={toggle}
            type="button"
            aria-label={`Chọn ngày ${label.toLowerCase()}`}
            aria-expanded={open}
            onClick={() => {
              setMonth(parseDate(date) ?? new Date())
              setOpen(!open)
            }}
          >
            <Icon name="calendar" size={18} />
          </button>
        </div>
        <div className={styles.timeInput}>
          <Icon name="clock" size={17} />
          <input
            aria-label={`Giờ ${label.toLowerCase()}`}
            name={`${name}Time`}
            required={required || Boolean(date)}
            placeholder="HH:mm"
            inputMode="numeric"
            maxLength={5}
            pattern="([01][0-9]|2[0-3]):[0-5][0-9]"
            data-pattern-message="Nhập giờ 24 giờ, ví dụ 17:30."
            value={time}
            onChange={(event) => change(date, event.target.value)}
          />
        </div>
      </div>
      <FieldError name={`${name}Date`} />
      <FieldError name={`${name}Time`} />
      {open && (
        <div
          className={styles.picker}
          role="group"
          aria-label={`Lịch chọn ngày ${label.toLowerCase()}`}
        >
          <div className={styles.monthHeader}>
            <button
              type="button"
              aria-label="Tháng trước"
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
            >
              <Icon name="arrowLeft" size={17} />
            </button>
            <strong>
              Tháng {month.getMonth() + 1}, {month.getFullYear()}
            </strong>
            <button
              type="button"
              aria-label="Tháng sau"
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
            >
              <Icon name="arrowRight" size={17} />
            </button>
          </div>
          <div className={styles.dayGrid}>
            {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((day) => (
              <span key={day}>{day}</span>
            ))}
            {Array.from({ length: offset }, (_, index) => (
              <span key={`space-${index}`} />
            ))}
            {Array.from({ length: count }, (_, index) => {
              const selected = new Date(month.getFullYear(), month.getMonth(), index + 1)
              const text = parts(selected.toISOString()).date
              return (
                <button
                  type="button"
                  key={index}
                  aria-label={text}
                  aria-pressed={date === text}
                  data-today={text === parts(new Date().toISOString()).date}
                  onClick={() => {
                    change(text, time || '09:00')
                    setOpen(false)
                    toggle.current?.focus()
                  }}
                >
                  {index + 1}
                </button>
              )
            })}
          </div>
          <button
            type="button"
            className={styles.today}
            onClick={() => {
              change(parts(new Date().toISOString()).date, time || '09:00')
              setOpen(false)
              toggle.current?.focus()
            }}
          >
            Hôm nay
          </button>
        </div>
      )}
    </div>
  )
}
