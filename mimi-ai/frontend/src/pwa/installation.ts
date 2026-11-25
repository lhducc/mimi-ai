import { useSyncExternalStore } from 'react'

type InstallPrompt = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}
type InstallState = { available: boolean; installed: boolean; busy: boolean; message: string }
let state: InstallState = { available: false, installed: false, busy: false, message: '' }
let deferred: InstallPrompt | null = null
const listeners = new Set<() => void>()
function publish(update: Partial<InstallState>) {
  state = { ...state, ...update }
  listeners.forEach((listener) => listener())
}

// Start before React mounts, so an event received on another app route is retained.
export function initializeInstallation() {
  const standalone = window.matchMedia('(display-mode: standalone)')
  const refresh = () =>
    publish({
      installed:
        standalone.matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true,
    })
  refresh()
  standalone.addEventListener('change', refresh)
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferred = event as InstallPrompt
    publish({ available: true, message: '' })
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    publish({
      installed: true,
      available: false,
      busy: false,
      message: 'MiMi đã được thêm vào thiết bị.',
    })
  })
}

export function useInstallation() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    () => state,
  )
}

export async function promptInstallation() {
  const prompt = deferred
  if (!prompt || state.busy) return false
  deferred = null
  publish({ available: false, busy: true, message: '' })
  try {
    await prompt.prompt()
    const choice = await prompt.userChoice
    if (!state.installed)
      publish({
        message:
          choice.outcome === 'accepted'
            ? 'Đã gửi yêu cầu cài. Bạn hoàn tất trong cửa sổ trình duyệt nhé.'
            : 'Bạn có thể cài MiMi sau, khi thuận tiện.',
      })
    return true
  } catch {
    publish({ message: 'Chưa mở được lời mời cài. Bạn xem hướng dẫn bên dưới nhé.' })
    return false
  } finally {
    publish({ busy: false })
  }
}
