import { useContext } from 'react'
import { ScheduleContext, scheduleConflicts } from '@/shared/lib/schedule'
import styles from './PartnerContext.module.css'

export function ScheduleNotice({ at, endAt }: { at?: string; endAt?: string }) {
  const items = useContext(ScheduleContext)
  const conflicts = at ? scheduleConflicts(items, at, endAt) : []
  if (!conflicts.length) return null
  return (
    <aside className={styles.panel} role="status" aria-label="Lưu ý lịch cá nhân">
      <strong>Lịch này trùng hoặc cách hoạt động của bạn dưới 30 phút</strong>
      {conflicts.map((item) => (
        <p key={item.id}>
          {item.text} · {new Date(item.at).toLocaleString('vi-VN')}
          {item.endAt && ` – ${new Date(item.endAt).toLocaleString('vi-VN')}`}
        </p>
      ))}
      <p>Bạn có thể chọn giờ khác hoặc tiếp tục với lựa chọn này.</p>
    </aside>
  )
}
