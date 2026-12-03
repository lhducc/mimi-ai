import type { Profile } from '@/features/account/types'
import { createContext, useContext } from 'react'
import type { Booking } from '@/features/cinema/types'
import type { DemoOrder, Reminder, Service } from '@/shared/types/services'
import type { VoiceTaskState } from '@/features/voice/useVoiceTask'
import type { AiAssistant } from '@/features/assistant/useAiAssistant'
export type Page =
  | 'landing'
  | 'home'
  | 'cinema'
  | 'bus'
  | 'seats'
  | 'checkout'
  | 'food'
  | 'highlands'
  | 'jollibee'
  | 'accessibility'
  | 'voice'
  | 'tickets'
  | 'calendar'
  | 'history'
  | 'profile'
  | 'login'
  | 'onboarding'
export type Message = { role: 'user' | 'assistant'; text: string }
export type AppState = {
  ai: AiAssistant
  aiReply: string
  accessibilityPreferences: { output: 'reader' | 'mimi'; autoStart: boolean }
  setAccessibilityPreferences: (value: { output: 'reader' | 'mimi'; autoStart: boolean }) => void
  accessibilityMode: boolean
  setAccessibilityMode: (enabled: boolean) => void
  page: Page
  go: (page: Page) => void
  profile: Profile
  saveProfile: (profile: Profile) => Promise<void>
  signedIn: boolean
  signIn: (phone: string, password: string, registration?: boolean) => Promise<boolean>
  hasAccount: (phone: string) => boolean
  deleteAccount: (password: string) => Promise<void>
  signOut: () => void
  booking: Booking
  setBooking: (booking: Booking) => void
  orders: DemoOrder[]
  addOrder: (order: DemoOrder) => void
  updateOrder: (order: DemoOrder) => void
  reminders: Reminder[]
  saveReminders: (reminders: Reminder[]) => Promise<void>
  voiceService: Service | null
  setVoiceService: (service: Service | null) => void
  voiceRequest: string
  setVoiceRequest: (text: string) => void
  startService: (service: Service, text?: string) => void
  openAssistant: () => void
  messages: Message[]
  setMessages: (messages: Message[]) => void
  voiceTask: VoiceTaskState
  setVoiceTask: (task: VoiceTaskState) => void
  notify: (message: string) => void
  requireLogin: (next: Page) => void
}
export const AppContext = createContext<AppState | null>(null)
export function useApp() {
  const state = useContext(AppContext)
  if (!state) throw new Error('Missing MiMi app provider')
  return state
}
