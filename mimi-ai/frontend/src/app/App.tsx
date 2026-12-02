import { digestPassword } from '@/features/account/password'
import type { Profile } from '@/features/account/types'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { HomePage } from '@/pages/home/HomePage'
import { LandingPage } from '@/pages/landing/LandingPage'
import { CinemaPage } from '@/pages/cinema/CinemaPage'
import { FoodPage } from '@/pages/food/FoodPage'
import { JollibeePage } from '@/pages/food/JollibeePage'
import { AccessibilityPage } from '@/pages/accessibility/AccessibilityPage'
import { AccessibilityShell } from '@/pages/accessibility/AccessibilityShell'
import { AccessibilityTickets } from '@/pages/accessibility/AccessibilityTickets'
import { VoicePage } from '@/pages/voice/VoicePage'
import { LoginPage, ProfileForm } from '@/pages/account/AccountPages'
import { HistoryPage } from '@/pages/library/LibraryPages'
import { TicketsPage } from '@/pages/library/TicketsPage'
import { BusPage } from '@/pages/bus/BusPage'
import { PersonalAssistant } from '@/features/assistant/PersonalAssistant'
import { useAiAssistant } from '@/features/assistant/useAiAssistant'
import { Mascot } from '@/shared/ui/Brand'
import type { DemoOrder, Reminder, Service } from '@/shared/types/services'
import { serviceNames } from '@/shared/types/services'
import transitionStyles from './ServiceTransition.module.css'
import assistantLayout from './AssistantLayout.module.css'
import { AppContext } from './AppContext'
import type { Page, Message } from './AppContext'
import type { VoiceTaskState } from '@/features/voice/useVoiceTask'
import { AppShell } from './AppShell'
import { canUseAssistant } from './assistantAccess'
import { useStoredState } from '@/shared/hooks/useStoredState'
import type { Booking } from '@/features/cinema/types'
import { emptyProfile, isOnboarded, validPhone } from '@/features/account/types'
import { Icon } from '@/shared/ui/Icon'
import { endPartnerSession, livePartners } from '@/shared/lib/partnerApi'
import './app.css'
import './responsive.css'
import './polish.css'
import './viewport.css'
import './branding.css'
import './context-headers.css'
import './booking-experience.css'

const pages: Page[] = [
  'landing',
  'home',
  'cinema',
  'bus',
  'seats',
  'checkout',
  'food',
  'highlands',
  'jollibee',
  'voice',
  'accessibility',
  'tickets',
  'history',
  'profile',
  'login',
  'onboarding',
]
function readPage(): Page {
  const value = location.hash.slice(1)
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  try {
    if (
      (!value || value === 'home' || value === 'voice') &&
      localStorage.getItem('mimi.preferences.accessibility') === 'true'
    )
      return 'accessibility'
  } catch {
    /* Continue with the requested route if preferences are unavailable. */
  }
  return pages.includes(value as Page) ? (value as Page) : value || standalone ? 'home' : 'landing'
}
export function App() {
  const [accessibilityMode, storeAccessibilityMode] = useStoredState(
    'mimi.preferences.accessibility',
    false,
    (saved) => location.hash === '#accessibility' || saved === true,
  )
  const [accessibilityPreferences, setAccessibilityPreferences] = useStoredState<{
    output: 'reader' | 'mimi'
    autoStart: boolean
  }>('mimi.preferences.accessibilityOptions', { output: 'reader', autoStart: true }, (saved) => ({
    output: saved.output === 'mimi' ? 'mimi' : 'reader',
    autoStart: saved.autoStart !== false,
  }))
  const persistMode = useEffectEvent(() => {
    try {
      localStorage.setItem('mimi.preferences.accessibility', String(accessibilityMode))
    } catch {
      /* The selected mode still works without persistence. */
    }
  })
  useEffect(() => persistMode(), [accessibilityMode])
  const [page, setPage] = useState<Page>(readPage)
  const [signedIn, setSignedIn] = useStoredState('mimi.demo.signedIn', false)
  const [profile, setProfile] = useStoredState<Profile>('mimi.demo.profile', emptyProfile)
  const [accounts, setAccounts] = useStoredState<
    Record<
      string,
      { profile: Profile; orders: DemoOrder[]; reminders?: Reminder[]; passwordHash?: string }
    >
  >('mimi.demo.accounts', {})
  const [orders, setOrders] = useStoredState<DemoOrder[]>('mimi.demo.orders', [])
  const [reminders, setReminders] = useStoredState<Reminder[]>('mimi.demo.reminders', [])
  const [voiceService, setVoiceService] = useState<Service | null>(null)
  const [voiceRequest, setVoiceRequest] = useState('')
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [transition, setTransition] = useState<Service | null>(null)
  const transitionTimers = useRef<number[]>([])
  useEffect(() => () => transitionTimers.current.forEach(window.clearTimeout), [])
  const [messages, setMessages] = useState<Message[]>([])
  const [aiReply, setAiReply] = useState('MiMi đây! Bạn cứ nói nhé.')
  const ai = useAiAssistant(`${signedIn}:${profile.phone}`, {
    onReply: setAiReply,
    onExchange: (user, reply) =>
      setMessages((previous) => [
        ...previous,
        { role: 'user', text: user },
        { role: 'assistant', text: reply },
      ]),
    onService: (service, request) => {
      if ((page === 'voice' || page === 'accessibility') && voiceService === service) return false
      startService(service, request)
      return true
    },
  })
  const setSpeechOutputEnabled = ai.setSpeechOutputEnabled
  useEffect(() => {
    setSpeechOutputEnabled(
      !(accessibilityMode || page === 'accessibility') ||
        accessibilityPreferences.output === 'mimi',
    )
  }, [accessibilityMode, page, accessibilityPreferences.output, setSpeechOutputEnabled])
  const [voiceTask, setVoiceTask] = useState<VoiceTaskState>({
    step: 'welcome',
    count: 2,
  })
  const [booking, setBooking] = useStoredState<Booking>('mimi.demo.booking', {
    movieId: 'dune',
    theater: 'Cinestar Quốc Thanh',
    time: '20:30',
    seats: [],
  })
  const [toast, setToast] = useState('')
  const [nextPage, setNextPage] = useStoredState<Page>('mimi.demo.returnTo', 'home')
  function effectivePage(next: Page): Page {
    if (next === 'landing' || next === 'login') return next
    if (signedIn && !validPhone(profile.phone)) return 'login'
    if (signedIn && !isOnboarded(profile)) return 'onboarding'
    if (['seats', 'checkout', 'onboarding'].includes(next) && !signedIn) return 'login'
    return next === 'onboarding' ? 'profile' : next
  }
  const navigateFromHash = useEffectEvent(() => {
    const next = readPage()
    if (next === 'accessibility') storeAccessibilityMode(true)
    if (!canUseAssistant(effectivePage(next))) {
      setAssistantOpen(false)
      ai.cancel()
    }
    setPage(next)
    window.scrollTo(0, 0)
  })
  useEffect(() => {
    const update = () => navigateFromHash()
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 6000)
    return () => window.clearTimeout(timer)
  }, [toast])
  function go(next: Page) {
    if (accessibilityMode && (next === 'home' || next === 'voice')) next = 'accessibility'

    setAssistantOpen(false)
    if (!canUseAssistant(effectivePage(next))) ai.cancel()
    if (next === page) window.scrollTo({ top: 0, behavior: 'smooth' })
    else {
      location.hash = next
      setPage(next)
      window.scrollTo(0, 0)
    }
  }
  function setAccessibilityMode(enabled: boolean) {
    ai.endConversation()
    storeAccessibilityMode(enabled)
    setAssistantOpen(false)
    setVoiceService(null)
    setVoiceRequest('')
    setVoiceTask({ step: 'welcome', count: 2 })
    const target = enabled ? 'accessibility' : 'home'
    location.hash = target
    setPage(target)
  }
  function requireLogin(next: Page) {
    if (signedIn && isOnboarded(profile)) go(next)
    else {
      setNextPage(next)
      go(signedIn ? 'onboarding' : 'login')
    }
  }
  function startService(service: Service, text = '') {
    if (transition) return
    setAssistantOpen(false)
    setVoiceService(service)
    setVoiceTask({ step: 'welcome', count: 2 })
    setVoiceRequest(text)
    transitionTimers.current.forEach(window.clearTimeout)
    if (accessibilityMode || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      go('voice')
      return
    }
    setTransition(service)
    transitionTimers.current = [
      window.setTimeout(() => go('voice'), 330),
      window.setTimeout(() => {
        setTransition(null)
        document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true })
      }, 700),
    ]
  }
  function hasAccount(phone: string) {
    return Boolean(accounts[phone])
  }
  async function signIn(phone: string, password: string, registration = false) {
    const existing = accounts[phone]
    if (!validPhone(phone) || !password.trim()) return false
    if (registration ? Boolean(existing) || password.length < 6 : !existing) return false
    const passwordHash = await digestPassword(password)
    // Existing OTP demo accounts keep their data and use the old demo code as password.
    if (
      !registration &&
      passwordHash !== (existing?.passwordHash ?? (await digestPassword('123456')))
    )
      return false
    const next = existing?.profile ?? { ...emptyProfile, phone }
    setAccounts({
      ...accounts,
      [phone]: { ...existing, profile: next, orders: existing?.orders ?? [], passwordHash },
    })
    setAssistantOpen(false)
    setProfile(next)
    setOrders(existing?.orders ?? [])
    setReminders(existing?.reminders ?? [])
    setSignedIn(true)
    setMessages([])
    setVoiceTask({ step: 'welcome', count: 2 })
    if (nextPage !== 'voice') setVoiceService(null)
    setVoiceRequest('')
    if (signedIn && profile.phone !== phone) {
      if (livePartners) await endPartnerSession()
      try {
        localStorage.removeItem('mimi.demo.cart')
        localStorage.removeItem('mimi.demo.foodNote')
        for (const key of [
          'foodReview',
          'foodMethod',
          'foodLocation',
          'foodContact',
          'highlandsFlow.v2',
          'highlandsContact.v2',
        ])
          localStorage.removeItem(`mimi.demo.${key}`)
        localStorage.removeItem('mimi.demo.busDraft')
        localStorage.removeItem('mimi.demo.futaFlow.v2')
        localStorage.removeItem('mimi.demo.cinemaFlow.v2')
        localStorage.removeItem('mimi.demo.cinemaContact.v2')
        localStorage.removeItem('mimi.demo.futaContact.v2')
      } catch {
        /* Storage may be unavailable. */
      }
      setBooking({ movieId: 'dune', theater: 'Cinestar Quốc Thanh', time: '20:30', seats: [] })
    }
    go(isOnboarded(next) ? nextPage : 'onboarding')
    return true
  }
  function saveProfile(next: Profile) {
    setProfile(next)
    setAccounts({
      ...accounts,
      [next.phone]: { ...accounts[next.phone], profile: next, orders, reminders },
    })
    if (!isOnboarded(profile) && isOnboarded(next))
      go(
        pages.includes(nextPage) && !['login', 'onboarding'].includes(nextPage) ? nextPage : 'home',
      )
  }
  function addOrder(order: DemoOrder) {
    const nextOrders = [order, ...orders]
    setOrders(nextOrders)
    if (signedIn)
      setAccounts({
        ...accounts,
        [profile.phone]: { ...accounts[profile.phone], profile, orders: nextOrders, reminders },
      })
  }
  function updateOrder(order: DemoOrder) {
    const nextOrders = orders.map((item) => (item.id === order.id ? order : item))
    setOrders(nextOrders)
    if (signedIn)
      setAccounts({
        ...accounts,
        [profile.phone]: { ...accounts[profile.phone], profile, orders: nextOrders, reminders },
      })
  }
  function saveReminders(next: Reminder[]) {
    if (!signedIn) return
    setReminders(next)
    setAccounts({
      ...accounts,
      [profile.phone]: { ...accounts[profile.phone], profile, orders, reminders: next },
    })
  }
  function deleteAccount() {
    const remaining = { ...accounts }
    delete remaining[profile.phone]
    setAccounts(remaining)
    signOut()
  }
  function signOut() {
    if (livePartners) void endPartnerSession()
    try {
      localStorage.removeItem('mimi.demo.cart')
      localStorage.removeItem('mimi.demo.foodNote')
      for (const key of [
        'foodReview',
        'foodMethod',
        'foodLocation',
        'foodContact',
        'highlandsFlow.v2',
        'highlandsContact.v2',
      ])
        localStorage.removeItem(`mimi.demo.${key}`)
      localStorage.removeItem('mimi.demo.busDraft')
      localStorage.removeItem('mimi.demo.futaFlow.v2')
      localStorage.removeItem('mimi.demo.cinemaFlow.v2')
      localStorage.removeItem('mimi.demo.cinemaContact.v2')
      localStorage.removeItem('mimi.demo.futaContact.v2')
    } catch {
      /* Storage may be disabled by the browser. */
    }
    setNextPage('home')
    setSignedIn(false)
    setProfile(emptyProfile)
    setOrders([])
    setReminders([])
    setAssistantOpen(false)
    setVoiceService(null)
    setVoiceRequest('')
    setMessages([])
    setVoiceTask({ step: 'welcome', count: 2 })
    setBooking({ movieId: 'dune', theater: 'Cinestar Quốc Thanh', time: '20:30', seats: [] })
    go('landing')
  }
  const current = effectivePage(page)
  const assistantAvailable = canUseAssistant(current)
  let content
  switch (current) {
    case 'landing':
      content = <LandingPage />
      break
    case 'cinema':
      content = <CinemaPage />
      break
    case 'bus':
      content = <BusPage />
      break
    case 'seats':
    case 'checkout':
      content = <CinemaPage />
      break
    case 'food':
    case 'highlands':
      content = <FoodPage />
      break
    case 'jollibee':
      content = <JollibeePage />
      break
    case 'accessibility':
      content = <AccessibilityPage />
      break
    case 'voice':
      content = <VoicePage />
      break
    case 'tickets':
      content = accessibilityMode ? <AccessibilityTickets /> : <TicketsPage />
      break
    case 'history':
      content = <HistoryPage />
      break
    case 'profile':
      content = <ProfileForm />
      break
    case 'onboarding':
      content = <ProfileForm key={profile.phone} onboarding />
      break
    case 'login':
      content = <LoginPage />
      break
    default:
      content = <HomePage />
  }
  const assistant = (
    <PersonalAssistant
      ai={ai}
      reply={aiReply}
      onReply={setAiReply}
      active={assistantOpen}
      onActivate={() => setAssistantOpen(true)}
      profile={profile}
      signedIn={signedIn}
      orders={orders}
      reminders={reminders}
      saveReminders={saveReminders}
      onClose={() => setAssistantOpen(false)}
      onLogin={() => {
        setAssistantOpen(false)
        requireLogin(page)
      }}
      onService={startService}
      onExchange={(user, reply) =>
        setMessages([...messages, { role: 'user', text: user }, { role: 'assistant', text: reply }])
      }
    />
  )
  return (
    <AppContext
      value={{
        page,
        accessibilityMode,
        setAccessibilityMode,
        accessibilityPreferences,
        setAccessibilityPreferences,
        ai,
        aiReply,
        go,
        profile,
        saveProfile,
        signedIn,
        signIn,
        hasAccount,
        deleteAccount,
        signOut,
        booking,
        setBooking,
        orders,
        addOrder,
        updateOrder,
        reminders,
        saveReminders,
        voiceService,
        setVoiceService,
        voiceRequest,
        setVoiceRequest,
        startService,
        openAssistant: () => {
          if (!assistantAvailable) return
          if (window.matchMedia('(max-width: 1050px)').matches || current === 'voice') go('voice')
          else setAssistantOpen(true)
        },
        messages,
        setMessages,
        voiceTask,
        setVoiceTask,
        notify: setToast,
        requireLogin,
      }}
    >
      <div className={assistantLayout.experience}>
        <div className={assistantLayout.screen}>
          {(accessibilityMode || current === 'accessibility') &&
          !['login', 'landing', 'onboarding'].includes(current) ? (
            <AccessibilityShell>{content}</AccessibilityShell>
          ) : current === 'login' || current === 'landing' || current === 'onboarding' ? (
            content
          ) : (
            <AppShell
              assistant={assistant}
              assistantActive={assistantOpen}
              assistantAvailable={assistantAvailable}
            >
              {content}
            </AppShell>
          )}
          {toast && (
            <div className="toast" role="status">
              <Icon name="sparkles" size={20} />
              <span>{toast}</span>
              <button aria-label="Đóng thông báo" onClick={() => setToast('')}>
                <Icon name="close" size={17} />
              </button>
            </div>
          )}
        </div>
      </div>
      {transition && (
        <div className={transitionStyles.stinger} role="status">
          <Mascot pose="welcome" />
          <strong>Cùng MiMi nhé!</strong>
          <span>Đang mở {serviceNames[transition]}</span>
        </div>
      )}
    </AppContext>
  )
}
