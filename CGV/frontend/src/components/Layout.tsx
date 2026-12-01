import { useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { CinemaSelector } from './CinemaSelector';
import { useAuth } from '../auth/auth';
import { NotificationBell } from './NotificationBell';

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 shrink-0" aria-label="CGV Cinemas">
      <img src="/cgv-logo.svg" alt="CGV Cinemas" className="h-9 w-auto" />
    </Link>
  );
}

function SearchBar({ onDone }: { onDone?: () => void }) {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const submit = (e: FormEvent) => { e.preventDefault(); nav(`/movies?q=${encodeURIComponent(q.trim())}`); onDone?.(); };
  return (
    <form onSubmit={submit} role="search" className="relative w-full">
      <label htmlFor="global-search" className="sr-only">Tìm phim</label>
      <input id="global-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm phim, rạp"
        className="h-9 w-full rounded-full border border-fg/15 bg-white px-4 pr-9 text-sm text-fg placeholder:text-mute" />
      <button type="submit" className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full text-fg" aria-label="Tìm">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      </button>
    </form>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  if (!user) return <Link to="/login" className="text-sm font-semibold hover:text-signal">Đăng nhập</Link>;
  return (
    <details className="relative">
      <summary className="cursor-pointer list-none text-sm font-semibold hover:text-signal">{user.fullName}</summary>
      <div className="absolute right-0 z-30 mt-2 w-52 rounded-lg border border-line bg-ink-850 p-1 text-sm shadow-xl">
        <Link className="block rounded px-3 py-2 hover:bg-ink-800" to="/membership">Thành viên &amp; điểm</Link>
        <Link className="block rounded px-3 py-2 hover:bg-ink-800" to="/my-tickets">Vé của tôi</Link>
        <Link className="block rounded px-3 py-2 hover:bg-ink-800" to="/profile">Tài khoản</Link>
        {(user.role === 'STAFF' || user.role === 'ADMIN') && <Link className="block rounded px-3 py-2 hover:bg-ink-800" to="/staff/tickets">Soát vé (Staff)</Link>}
        {user.role === 'ADMIN' && <Link className="block rounded px-3 py-2 hover:bg-ink-800" to="/admin">Quản trị</Link>}
        <button className="block w-full rounded px-3 py-2 text-left hover:bg-ink-800" onClick={async () => { await logout(); nav('/'); }}>Đăng xuất</button>
      </div>
    </details>
  );
}

export function AppHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-t-4 border-t-signal border-b border-b-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[78px] max-w-[1200px] items-center gap-4 px-4 xl:px-0">
        <Logo />
        <nav className="ml-2 hidden items-center gap-2 lg:flex" aria-label="Hành động chính">
          <Link to="/movies" className="btn-signal h-9 uppercase">Đặt vé ngay</Link>
          <Link to="/concessions" className="btn-violet h-9 uppercase">Đặt bắp nước</Link>
        </nav>
        <div className="ml-auto hidden w-64 md:block"><SearchBar /></div>
        <div className="hidden items-center gap-4 md:flex">
          <NotificationBell />
          <UserMenu />
          <span className="rounded border border-line px-1.5 py-0.5 text-xs font-semibold text-mute">VN</span>
        </div>
        <button className="btn-ghost ml-auto h-9 md:hidden" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)}>Menu</button>
      </div>
      <div className="hidden border-t border-fg/5 md:block">
        <div className="mx-auto flex h-11 max-w-[1200px] items-center gap-6 px-4 xl:px-0 text-sm">
          <CinemaSelector />
          {[['/movies', 'Phim'], ['/showtimes', 'Lịch chiếu'], ['/cinemas', 'Rạp & bản đồ'], ['/membership', 'Thành viên'], ['/promotions', 'Khuyến mãi'], ['/concessions', 'Bắp nước'], ['/my-tickets', 'Vé của tôi']].map(([to, l]) => (
            <NavLink key={to} to={to} className={({ isActive }) => `hover:text-signal ${isActive ? 'text-signal' : 'text-fg/85'}`}>{l}</NavLink>
          ))}
        </div>
      </div>
      {open && (
        <div id="mobile-menu" className="space-y-3 border-t border-fg/5 px-4 py-4 md:hidden">
          <SearchBar onDone={() => setOpen(false)} />
          <CinemaSelector onPicked={() => setOpen(false)} />
          <div className="grid grid-cols-2 gap-2" onClick={() => setOpen(false)}>
            <Link to="/movies" className="btn-signal">Đặt vé</Link>
            <Link to="/concessions" className="btn-violet">Bắp nước</Link>
            <Link to="/cinemas" className="btn-ghost">Rạp</Link>
            <Link to="/my-tickets" className="btn-ghost">Vé của tôi</Link>
            <Link to="/membership" className="btn-ghost">Thành viên</Link>
            <Link to="/promotions" className="btn-ghost">Khuyến mãi</Link>
          </div>
          <UserMenu />
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-20 hero-gradient">
      <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-10 text-sm sm:grid-cols-3">
        <div>
          <img src="/cgv-logo.svg" alt="CGV Cinemas" className="h-9 w-auto brightness-0 invert" />
          <p className="mt-2 max-w-xs text-fg/80">CGV Cinemas — Đặt vé xem phim, chọn ghế và bắp nước nhanh chóng.</p>
        </div>
        <div>
          <p className="font-semibold">Khám phá</p>
          <ul className="mt-2 space-y-1 text-fg/80">
            <li><Link to="/movies">Phim</Link></li><li><Link to="/cinemas">Rạp</Link></li><li><Link to="/concessions">Bắp nước</Link></li><li><Link to="/promotions">Khuyến mãi</Link></li><li><Link to="/membership">Thành viên</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold">Lưu ý</p>
          <p className="mt-2 text-fg/80">Không liên kết, không đại diện cho bất kỳ chuỗi rạp nào. Không thu thập thông tin thẻ thật.</p>
        </div>
      </div>
    </footer>
  );
}

export function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-signal focus:p-2 focus:text-signal-ink">Bỏ qua tới nội dung</a>
      <AppHeader />
      <main id="main" className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
}
