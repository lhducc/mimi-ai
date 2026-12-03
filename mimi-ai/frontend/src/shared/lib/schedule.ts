import { createContext } from 'react'
import type { Reminder } from '@/shared/types/services'

export const ScheduleContext = createContext<Reminder[]>([])

export function scheduleConflicts(items: Reminder[], at: string, endAt?: string) {
  const start = Date.parse(at)
  const end = endAt ? Date.parse(endAt) : start
  if (!Number.isFinite(start) || !Number.isFinite(end)) return []
  // Leave 30 minutes between activities. A reminder without an end is a point in time.
  const buffer = 30 * 60_000
  return items.filter((item) => {
    const from = Date.parse(item.at)
    const to = item.endAt ? Date.parse(item.endAt) : from
    return (
      !item.done &&
      Number.isFinite(from) &&
      Number.isFinite(to) &&
      from < end + buffer &&
      to > start - buffer
    )
  })
}
