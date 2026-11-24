import type { Profile } from '@/features/account/types'
import { useEffect, useState } from 'react'
import { HomePage } from '@/pages/home/HomePage'
import { LandingPage } from '@/pages/landing/LandingPage'
import { CinemaPage } from '@/pages/cinema/CinemaPage'
import { SeatsPage } from '@/pages/cinema/SeatsPage'
import { CheckoutPage } from '@/pages/checkout/CheckoutPage'
import { FoodPage } from '@/pages/food/FoodPage'
import { JollibeePage } from '@/pages/food/JollibeePage'
import { VoicePage } from '@/pages/voice/VoicePage'
import { LoginPage, ProfileForm } from '@/pages/account/AccountPages'
import { TicketsPage, HistoryPage } from '@/pages/library/LibraryPages'
import { AppContext } from './AppContext'
import type { Page, Message } from './AppContext'
import type { VoiceTaskState } from '@/features/voice/useVoiceTask'
import { AppShell } from './AppShell'
import { useStoredState } from '@/shared/hooks/useStoredState'
import type { Booking, DemoOrder } from '@/features/cinema/types'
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
    Record<string, { profile: Profile; orders: DemoOrder[] }>
  >('mimi.demo.accounts', {})
  const [orders, setOrders] = useStoredState<DemoOrder[]>('mimi.demo.orders', [])
  const [messages, setMessages] = useState<Message[]>([])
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
  function hasAccount(phone: string) {
    return Boolean(accounts[phone])
  }
  function signIn(phone: string, registration?: { name: string; email: string }) {
    const existing = accounts[phone]
    if (registration ? Boolean(existing) : !existing) return false
    const next = existing?.profile ?? { ...emptyProfile, ...registration, phone }
    if (!existing) setAccounts({ ...accounts, [phone]: { profile: next, orders: [] } })
    setProfile(next)
    setOrders(existing?.orders ?? [])
    setSignedIn(true)
    setMessages([])
    setVoiceTask({ step: 'welcome', count: 2 })
    if (signedIn && profile.phone !== phone) {
      try {
        localStorage.removeItem('mimi.demo.cart')
        localStorage.removeItem('mimi.demo.foodNote')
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
    setAccounts({ ...accounts, [next.phone]: { profile: next, orders } })
    if (!isOnboarded(profile) && isOnboarded(next))
      go(
        pages.includes(nextPage) && !['login', 'onboarding'].includes(nextPage) ? nextPage : 'home',
      )
  }
  function addOrder(order: DemoOrder) {
    const nextOrders = [order, ...orders]
    setOrders(nextOrders)
    if (signedIn) setAccounts({ ...accounts, [profile.phone]: { profile, orders: nextOrders } })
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
    } catch {
      /* Storage may be disabled by the browser. */
    }
    setNextPage('home')
    setSignedIn(false)
    setProfile(emptyProfile)
    setOrders([])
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
  return (
    <AppContext
      value={{
        page,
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
        messages,
        setMessages,
        voiceTask,
        setVoiceTask,
        notify: setToast,
        requireLogin,
      }}
    >
      {current === 'login' || current === 'landing' || current === 'onboarding' ? (
        content
      ) : (
        <AppShell>{content}</AppShell>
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
    </AppContext>
  )
}
