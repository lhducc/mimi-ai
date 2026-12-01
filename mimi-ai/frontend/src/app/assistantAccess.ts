import type { Page } from './AppContext'

// Only screens with an implemented MiMi task opt into the quick-call controls.
const assistantPages: ReadonlySet<Page> = new Set([
  'home',
  'voice',
  'accessibility',
  'cinema',
  'bus',
  'seats',
  'checkout',
  'food',
  'highlands',
  'tickets',
  'history',
  'profile',
])

export const canUseAssistant = (page: Page) => assistantPages.has(page)
