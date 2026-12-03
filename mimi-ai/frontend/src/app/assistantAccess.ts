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
  'calendar',
  'profile',
])

export const canUseAssistant = (page: Page) => assistantPages.has(page)

const accountPages: ReadonlySet<Page> = new Set([
  'voice',
  'accessibility',
  'cinema',
  'bus',
  'seats',
  'checkout',
  'food',
  'highlands',
  'calendar',
  'tickets',
  'history',
  'profile',
  'onboarding',
])
export const requiresAccount = (page: Page) => accountPages.has(page)
