import { digestPassword } from '@/features/account/password'
import type { Profile } from '@/features/account/types'
import { useEffect, useRef, useState } from 'react'
import { HomePage } from '@/pages/home/HomePage'
import { LandingPage } from '@/pages/landing/LandingPage'
import { CinemaPage } from '@/pages/cinema/CinemaPage'
import { SeatsPage } from '@/pages/cinema/SeatsPage'
import { CheckoutPage } from '@/pages/checkout/CheckoutPage'
import { FoodPage } from '@/pages/food/FoodPage'
import { JollibeePage } from '@/pages/food/JollibeePage'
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
import { useStoredState } from '@/shared/hooks/useStoredState'
import type { Booking } from '@/features/cinema/types'
import { emptyProfile, isOnboarded, validPhone } from '@/features/account/types'
import { Icon } from '@/shared/ui/Icon'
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
  return pages.includes(value as Page) ? (value as Page) : value || standalone ? 'home' : 'landing'
}
export function App() {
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
      if (page === 'voice' && voiceService === service) return false
      startService(service, request)
      return true
    },
  })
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
  useEffect(() => {
    const update = () => {
      setPage(readPage())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 6000)
    return () => window.clearTimeout(timer)
  }, [toast])
  function go(next: Page) {
    setAssistantOpen(false)
    if (next === page) window.scrollTo({ top: 0, behavior: 'smooth' })
    else {
      location.hash = next
      setPage(next)
      window.scrollTo(0, 0)
    }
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
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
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
      try {
        localStorage.removeItem('mimi.demo.cart')
        localStorage.removeItem('mimi.demo.foodNote')
        for (const key of ['foodReview', 'foodMethod', 'foodLocation', 'foodContact'])
          localStorage.removeItem(`mimi.demo.${key}`)
        localStorage.removeItem('mimi.demo.busDraft')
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
    try {
      localStorage.removeItem('mimi.demo.cart')
      localStorage.removeItem('mimi.demo.foodNote')
      for (const key of ['foodReview', 'foodMethod', 'foodLocation', 'foodContact'])
        localStorage.removeItem(`mimi.demo.${key}`)
      localStorage.removeItem('mimi.demo.busDraft')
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
  const protectedPage = ['seats', 'checkout', 'onboarding'].includes(page)
  let current: Page = page
  if (page !== 'landing' && page !== 'login') {
    if (signedIn && !validPhone(profile.phone)) current = 'login'
    else if (signedIn && !isOnboarded(profile)) current = 'onboarding'
    else if (protectedPage && !signedIn) current = 'login'
    else if (page === 'onboarding') current = 'profile'
  }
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
      content = <SeatsPage />
      break
    case 'checkout':
      content = <CheckoutPage />
      break
    case 'food':
    case 'highlands':
      content = <FoodPage />
      break
    case 'jollibee':
      content = <JollibeePage />
      break
    case 'voice':
      content = <VoicePage />
      break
    case 'tickets':
      content = <TicketsPage />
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
          if (
            window.matchMedia('(max-width: 1050px)').matches ||
            ['landing', 'login', 'onboarding', 'voice', 'bus', 'seats', 'checkout'].includes(
              current,
            )
          )
            go('voice')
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
          {current === 'login' || current === 'landing' || current === 'onboarding' ? (
            content
          ) : (
            <AppShell assistant={assistant} assistantActive={assistantOpen}>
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
