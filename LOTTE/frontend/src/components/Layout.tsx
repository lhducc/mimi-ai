import { useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { CinemaSelector } from './CinemaSelector'
import { useAuth } from '../auth/auth'

function Logo() {
  // Text wordmark, not the official logo artwork (asset rights not established).
  return (
    <Link
      to="/"
      className="flex items-baseline gap-2"
      aria-label="LOTTE Cinema — trang chủ"
    >
      <span className="text-2xl font-black tracking-tight text-signal">LOTTE</span>
      <span className="text-lg font-bold text-fg">Cinema</span>
    </Link>
  )
}

const MENU: [string, string][] = [
  ['/booking', 'Mua vé'],
  ['/movies/now-showing', 'Phim'],
  ['/cinemas', 'Rạp'],
  ['/promotions', 'Ưu đãi'],
  ['/membership', 'Thành viên'],
  ['/concessions', 'Bắp nước'],
]

function SearchBar({ onDone }: { onDone?: () => void }) {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    nav(`/movies?q=${encodeURIComponent(q.trim())}`)
    onDone?.()
  }
  return (
    <form onSubmit={submit} role="search" className="relative w-full">
      <label htmlFor="global-search" className="sr-only">
        Tìm phim
      </label>
      <input
        id="global-search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Tìm phim, rạp"
        className="h-9 w-full border border-line bg-paper px-4 pr-9 text-sm text-fg placeholder:text-gray-500"
      />
      <button
        type="submit"
        className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full text-fg"
        aria-label="Tìm"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      </button>
    </form>
  )
}

function UserMenu() {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  if (!user)
    return (
      <Link to="/login" className="text-sm font-semibold hover:text-signal">
        Đăng nhập
      </Link>
    )
  return (
    <details className="relative">
      <summary className="cursor-pointer list-none text-sm font-semibold hover:text-signal text-fg">
        {user.fullName}
      </summary>
      <div className="absolute right-0 z-30 mt-2 w-52 rounded-lg border border-line bg-ink-850 p-1 text-sm shadow-xl">
        <Link className="block rounded px-3 py-2 hover:bg-ink-800" to="/profile/bookings">
          Vé & lịch sử
        </Link>
        <Link className="block rounded px-3 py-2 hover:bg-ink-800" to="/profile">
          Tài khoản
        </Link>
        {(user.role === 'STAFF' || user.role === 'ADMIN') && (
          <Link className="block rounded px-3 py-2 hover:bg-ink-800" to="/staff/tickets">
            Soát vé (Staff)
          </Link>
        )}
        {user.role === 'ADMIN' && (
          <Link className="block rounded px-3 py-2 hover:bg-ink-800" to="/admin">
            Quản trị
          </Link>
        )}
        <button
          className="block w-full rounded px-3 py-2 text-left hover:bg-ink-800"
          onClick={async () => {
            await logout()
            nav('/')
          }}
        >
          Đăng xuất
        </button>
      </div>
    </details>
  )
}

export function AppHeader() {
  const [open, setOpen] = useState(false)
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      {/* Kept on purpose: real brand name, so visitors must not mistake this for the official site. */}
      <div
        className="bg-fg px-4 py-1 text-center text-[11px] text-paper/75"
        data-testid="sandbox-banner"
      >
        Bản nghiên cứu — không phải website chính thức của LOTTE Cinema. Không nhập tài khoản, thẻ
        hay thông tin thật.
      </div>
      <div className="mx-auto flex h-16 max-w-[980px] items-center gap-4 px-4">
        <Logo />
        <div className="ml-auto hidden w-56 md:block">
          <SearchBar />
        </div>
        <div className="hidden items-center gap-3 md:flex">
          <UserMenu />
        </div>
        <Link to="/booking" className="btn-signal hidden h-9 md:inline-flex">
          Mua vé ngay
        </Link>
        <button
          className="btn-ghost ml-auto h-9 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen(!open)}
        >
          Menu
        </button>
      </div>
      <nav className="hidden border-t border-line md:block" aria-label="Menu chính">
        <div className="mx-auto flex h-11 max-w-[980px] items-center gap-7 px-4 text-[15px]">
          {MENU.map(([to, l]) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `font-bold uppercase hover:text-signal ${isActive ? 'text-signal' : 'text-fg'}`
              }
            >
              {l}
            </NavLink>
          ))}
          <div className="ml-auto">
            <CinemaSelector />
          </div>
        </div>
      </nav>
      {open && (
        <div id="mobile-menu" className="space-y-3 border-t border-line px-4 py-4 md:hidden">
          <SearchBar onDone={() => setOpen(false)} />
          <div className="grid grid-cols-2 gap-2" onClick={() => setOpen(false)}>
            {MENU.map(([to, l]) => (
              <Link key={to} to={to} className={to === '/booking' ? 'btn-signal' : 'btn-ghost'}>
                {l}
              </Link>
            ))}
          </div>
          <UserMenu />
        </div>
      )}
    </header>
  )
}

export function Footer() {
  return (
    <footer className="mt-16 bg-fg text-paper/80">
      <div className="mx-auto grid max-w-[980px] gap-8 px-4 py-10 text-sm sm:grid-cols-3">
        <div>
          <p className="text-lg font-bold text-paper">LOTTE Cinema — Research Sandbox</p>
          <p className="mt-2">
            Dự án mô phỏng nghiệp vụ rạp phim phục vụ học tập. Không liên kết, không đại diện LOTTE
            Cinema.
          </p>
        </div>
        <div>
          <p className="font-bold text-paper">Khám phá</p>
          <ul className="mt-2 space-y-1">
            {MENU.map(([to, l]) => (
              <li key={to}>
                <Link className="hover:text-paper" to={to}>
                  {l}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="font-bold text-paper">Dữ liệu</p>
          <p className="mt-2">
            Danh sách phim và địa chỉ rạp lấy từ trang công khai lottecinemavn.com (kiểm tra
            25/11/2026). Lịch chiếu, giá vé, ghế, ưu đãi và thanh toán là dữ liệu mô phỏng.
          </p>
        </div>
      </div>
    </footer>
  )
}

export function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-signal focus:p-2 focus:text-signal-ink"
      >
        Bỏ qua tới nội dung
      </a>
      <AppHeader />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
