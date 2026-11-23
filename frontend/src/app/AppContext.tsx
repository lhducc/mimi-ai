import { createContext, useContext } from 'react'
import type { Booking, DemoOrder, Profile } from '@/features/cinema/types'
import type { VoiceStep } from '@/features/voice/useVoiceTask'
export type Page =
  | 'landing'
  | 'home'
  | 'cinema'
  | 'seats'
  | 'checkout'
  | 'food'
  | 'highlands'
  | 'jollibee'
  | 'voice'
  | 'tickets'
  | 'history'
  | 'profile'
  | 'login'
  | 'onboarding'
export type Message = { role: 'user' | 'assistant'; text: string }
export type AppState = {
  page: Page
  go: (page: Page) => void
  profile: Profile
  saveProfile: (profile: Profile) => void
  signedIn: boolean
  signIn: () => void
  signOut: () => void
  booking: Booking
  setBooking: (booking: Booking) => void
  orders: DemoOrder[]
  addOrder: (order: DemoOrder) => void
  messages: Message[]
  setMessages: (messages: Message[]) => void
  voiceTask: { step: VoiceStep; count: number }
  setVoiceTask: (task: { step: VoiceStep; count: number }) => void
  notify: (message: string) => void
  requireLogin: (next: Page) => void
}
export const AppContext = createContext<AppState | null>(null)
export function useApp() {
  const state = useContext(AppContext)
  if (!state) throw new Error('Missing MiMi app provider')
  return state
}
