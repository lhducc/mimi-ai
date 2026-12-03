import { CalendarPage } from '@/pages/library/CalendarPage'
import { ScheduleContext } from '@/shared/lib/schedule'
import {
  authenticateBusiness,
  businessRequest,
  clearBusinessSession,
  hasBusinessSession,
  loadReminders,
} from '@/shared/lib/businessApi'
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
import { canUseAssistant, requiresAccount } from './assistantAccess'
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
  'calendar',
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
  const [signedIn, setSignedIn] = useState(false)
  const [profile, setProfile] = useStoredState<Profile>('mimi.demo.profile', emptyProfile)
  const [accounts, setAccounts] = useStoredState<
    Record<
      string,
      { profile: Profile; orders: DemoOrder[]; reminders?: Reminder[]; passwordHash?: string }
    >
  >('mimi.demo.accounts', {})
  const [orders, setOrders] = useStoredState<DemoOrder[]>('mimi.demo.orders', [])
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [voiceService, setVoiceService] = useState<Service | null>(null)
  const [voiceRequest, setVoiceRequest] = useState('')
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [transition, setTransition] = useState<Service | null>(null)
  const transitionTimers = useRef<number[]>([])
  useEffect(() => () => transitionTimers.current.forEach(window.clearTimeout), [])
  const [messages, setMessages] = useState<Message[]>([])
  const [aiReply, setAiReply] = useState('MiMi đây! Bạn cứ nói nhé.')
  const ai = useAiAssistant(
    `${signedIn}:${profile.phone}`,
    {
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
    },
    signedIn && isOnboarded(profile),
  )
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
  const expireSession = useEffectEvent(() => {
    signOut()
    setToast('Phiên đã hết hạn. Bạn đăng nhập lại nhé.')
  })
  useEffect(() => {
    const expire = () => expireSession()
    window.addEventListener('mimi-session-expired', expire)
    return () => window.removeEventListener('mimi-session-expired', expire)
  }, [])
  const accountGeneration = useRef(0)
  const reminderSaving = useRef(false)
  useEffect(() => {
    if (!hasBusinessSession()) return
    const generation = accountGeneration.current
    void Promise.all([businessRequest<Profile>('/me'), loadReminders()])
      .then(([savedProfile, savedReminders]) => {
        if (generation !== accountGeneration.current) return
        setProfile(savedProfile)
        setReminders(savedReminders)
        setSignedIn(true)
      })
      .catch(() => {
        if (generation === accountGeneration.current) clearBusinessSession()
      })
  }, [setProfile])
  useEffect(() => {
    if (!signedIn) return
    const generation = accountGeneration.current
    const timer = window.setInterval(() => {
      if (reminderSaving.current) return
      void loadReminders()
        .then((items) => {
          if (generation === accountGeneration.current && !reminderSaving.current)
            setReminders(items)
        })
        .catch(() => undefined)
    }, 30_000)
    return () => window.clearInterval(timer)
  }, [signedIn])
  const [nextPage, setNextPage] = useStoredState<Page>('mimi.demo.returnTo', 'home')
  useEffect(() => {
    if (!signedIn && requiresAccount(page)) setNextPage(page)
  }, [page, signedIn, setNextPage])
  function effectivePage(next: Page): Page {
    if (next === 'landing' || next === 'login') return next
    if (signedIn && !validPhone(profile.phone)) return 'login'
    if (signedIn && !isOnboarded(profile)) return 'onboarding'
    if (!signedIn && requiresAccount(next)) return 'login'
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
    if (!signedIn && requiresAccount(next)) {
      setNextPage(next)
      next = 'login'
    }
    navigate(next)
  }
  function navigate(next: Page) {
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
    if (!signedIn) {
      requireLogin('accessibility')
      return
    }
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
    if (!signedIn || !isOnboarded(profile)) {
      requireLogin('voice')
      return
    }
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
    accountGeneration.current += 1
    if (!validPhone(phone) || !password.trim()) return false
    let next: Profile
    try {
      next = await authenticateBusiness(phone, password, registration)
    } catch (error) {
      throw new Error(error instanceof Error ? error.message : 'Đăng nhập chưa thành công.')
    }
    setAssistantOpen(false)
    setProfile(next)
    setOrders(accounts[next.phone]?.orders ?? [])
    setReminders(await loadReminders())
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
    navigate(isOnboarded(next) ? nextPage : 'onboarding')
    return true
  }
  async function saveProfile(next: Profile) {
    const generation = accountGeneration.current
    try {
      const saved = await businessRequest<Profile>('/me/setup', 'PUT', {
        name: next.name,
        email: next.email,
        addresses: (next.addresses ?? []).map((item) => ({
          ...item,
          location: item.location ?? null,
        })),
        defaultAddressId: next.defaultAddressId ?? null,
        acceptedPolicy: Boolean(next.consent),
      })
      if (generation !== accountGeneration.current) return
      next = saved
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Chưa lưu được hồ sơ.')
      throw error
    }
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
  async function saveReminders(next: Reminder[]) {
    if (!signedIn) throw new Error('Vui lòng đăng nhập.')
    if (reminderSaving.current) throw new Error('Đang lưu lịch. Bạn chờ một chút nhé.')
    const generation = accountGeneration.current
    reminderSaving.current = true
    const ensureCurrent = () => {
      if (generation !== accountGeneration.current) throw new Error('Phiên đã thay đổi.')
    }
    try {
      const previous = new Map(reminders.map((item) => [item.id, item]))
      for (const item of next) {
        ensureCurrent()
        const old = previous.get(item.id)
        if (JSON.stringify(old) === JSON.stringify(item)) continue
        await businessRequest(
          old ? `/me/reminders/${item.id}` : '/me/reminders',
          old ? 'PUT' : 'POST',
          {
            text: item.text,
            at: item.at,
            endAt: item.endAt ?? null,
            ...(old ? { done: item.done } : { clientId: item.id }),
          },
        )
      }
      for (const item of reminders) {
        ensureCurrent()
        if (!next.some((value) => value.id === item.id))
          await businessRequest(`/me/reminders/${item.id}`, 'DELETE')
      }
      ensureCurrent()
      const saved = await loadReminders()
      if (generation === accountGeneration.current) setReminders(saved)
    } catch (error) {
      setToast(error instanceof Error ? error.message : 'Chưa lưu được lịch.')
      throw error
    } finally {
      reminderSaving.current = false
    }
  }
  async function deleteAccount(password: string) {
    await businessRequest('/me', 'DELETE', { password })
    signOut()
  }
  function signOut() {
    accountGeneration.current += 1
    void businessRequest('/auth/logout', 'POST').catch(() => undefined)
    clearBusinessSession()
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
  const assistantAvailable = signedIn && isOnboarded(profile) && canUseAssistant(current)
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
    case 'calendar':
      content = <CalendarPage />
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
    <ScheduleContext value={signedIn ? reminders : []}>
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
            if (!signedIn || !isOnboarded(profile)) {
              requireLogin('voice')
              return
            }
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
    </ScheduleContext>
  )
}
