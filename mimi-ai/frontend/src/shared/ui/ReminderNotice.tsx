import { useEffect, useState } from 'react'
import type { Reminder } from '@/shared/types/services'
import styles from './PartnerContext.module.css'

export function ReminderNotice({ items }: { items: Reminder[] }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000)
    return () => window.clearInterval(timer)
  }, [])
  const due = items.filter(
    (item) =>
      !item.done &&
      Date.parse(item.at) <= now &&
      Date.parse(item.endAt ?? item.at) >= now - 30 * 60_000,
  )
  if (!due.length) return null
  return (
    <aside className={styles.panel} role="status" aria-label="Lịch đến giờ">
      <strong>Đến giờ rồi bạn nhé</strong>
      {due.map((item) => (
        <p key={item.id}>
          {item.text} ·{' '}
          {new Date(item.at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
        </p>
      ))}
    </aside>
  )
}
