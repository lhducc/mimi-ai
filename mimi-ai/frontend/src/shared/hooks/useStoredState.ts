import { useState } from 'react'
export function useStoredState<T>(key: string, fallback: T, initialize?: (saved: T) => T) {
  const [state, setState] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      const saved = raw ? (JSON.parse(raw) as T) : fallback
      return initialize ? initialize(saved) : saved
    } catch {
      return fallback
    }
  })
  function update(next: T) {
    setState(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      /* Continue without persistence if storage is unavailable. */
    }
  }
  return [state, update] as const
}
