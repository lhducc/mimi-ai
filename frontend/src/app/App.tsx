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
import { TicketsPage, HistoryPage } from '@/pages/library/LibraryPages'
import { AppContext } from './AppContext'
import type { Page, Message } from './AppContext'
import type { VoiceStep } from '@/features/voice/useVoiceTask'
import { AppShell } from './AppShell'
import { useStoredState } from '@/shared/hooks/useStoredState'
import type { Booking, DemoOrder, Profile } from '@/features/cinema/types'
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
const emptyProfile: Profile = {
  name: '',
  email: '',
  phone: '',
  area: 'TP. Hồ Chí Minh',
  genres: [],
  ready: false,
}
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
  const [orders, setOrders] = useStoredState<DemoOrder[]>('mimi.demo.orders', [])
  const [messages, setMessages] = useState<Message[]>([])
  const [voiceTask, setVoiceTask] = useState<{ step: VoiceStep; count: number }>({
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
  const nextPage = useRef<Page>('home')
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
    if (signedIn && profile.ready) go(next)
    else {
      nextPage.current = next
      go(signedIn ? 'onboarding' : 'login')
    }
  }
  function signIn() {
    setSignedIn(true)
    go(profile.ready ? nextPage.current : 'onboarding')
  }
  function saveProfile(next: Profile) {
    setProfile(next)
    if (page === 'onboarding') go(nextPage.current)
  }
  function signOut() {
    try {
      localStorage.removeItem('mimi.demo.cart')
      localStorage.removeItem('mimi.demo.foodNote')
    } catch {
      /* Storage may be disabled by the browser. */
    }
    setSignedIn(false)
    setProfile(emptyProfile)
    setOrders([])
    setMessages([])
    setVoiceTask({ step: 'welcome', count: 2 })
    setBooking({ movieId: 'dune', theater: 'Cinestar Quốc Thanh', time: '20:30', seats: [] })
    go('home')
  }
  const protectedPage = ['seats', 'checkout', 'onboarding'].includes(page)
  const current = protectedPage && !signedIn ? 'login' : page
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
      content = <ProfileForm onboarding />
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
        signOut,
        booking,
        setBooking,
        orders,
        addOrder: (order) => setOrders([order, ...orders]),
        messages,
        setMessages,
        voiceTask,
        setVoiceTask,
        notify: setToast,
        requireLogin,
      }}
    >
      {current === 'login' || current === 'landing' ? content : <AppShell>{content}</AppShell>}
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
