import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth, HOME_BY_ROLE } from '../auth/AuthContext';
import type { Notification } from '../api/types';
import { DemoBanner } from '../components/Shared';
import { dateTimeVN } from './util';

const NAV = [
  { to: '/', label: 'Trang chủ', end: true },
  { to: '/tim-chuyen', label: 'Tìm chuyến' },
  { to: '/ve-cua-toi', label: 'Vé của tôi' },
  { to: '/tra-ve', label: 'Tra vé' },
  { to: '/khuyen-mai', label: 'Khuyến mãi' },
  { to: '/thanh-vien', label: 'Thành viên' },
];

function Bell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const nav = useNavigate();

  const load = () =>
    api
      .notifications()
      .then((r) => {
        setItems(r.items.slice(0, 8));
        setUnread(r.unread);
      })
      .catch(() => undefined);

  useEffect(() => {
    void load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, []);

  async function click(n: Notification) {
    setOpen(false);
    if (!n.read_at) await api.readNotification(n.id).catch(() => undefined);
    void load();
    if (n.booking_code) nav(`/ve/${n.booking_code}`);
  }

  return (
    <div className="c-bell">
      <button className="icon-btn" aria-label={`Thông báo, ${unread} chưa đọc`} onClick={() => setOpen((o) => !o)}>
        🔔{unread > 0 && <span className="c-badge">{unread}</span>}
      </button>
      {open && (
        <div className="c-bell-menu panel">
          <div className="row spread">
            <strong>Thông báo</strong>
            {unread > 0 && (
              <button className="btn small ghost" onClick={() => api.readAllNotifications().then(load)}>
                Đọc hết
              </button>
            )}
          </div>
          {items.length === 0 && <p className="empty">Chưa có thông báo.</p>}
          {items.map((n) => (
            <button key={n.id} className={'c-note' + (n.read_at ? '' : ' unread')} onClick={() => click(n)}>
              <b>{n.title}</b>
              <span className="small">{n.body}</span>
              <span className="muted small">{dateTimeVN(n.created_at)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CustomerLayout() {
  const { user, logout } = useAuth();
  const loc = useLocation();
  const nav = useNavigate();
  const [menu, setMenu] = useState(false);
  const bare = loc.pathname.startsWith('/thanh-toan/');

  useEffect(() => {
    setMenu(false);
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  if (bare) {
    return (
      <>
        <DemoBanner />
        <Outlet />
      </>
    );
  }

  return (
    <div className="c-app">
      <DemoBanner />
      <header className="c-header">
        <div className="container c-header-in">
          <Link to="/" className="c-logo" aria-label="FUTA Bus Lines">
            <span className="c-logo-mark">F</span>
            <span>
              FUTA <small>Bus Lines</small>
            </span>
          </Link>
          <button className="c-burger icon-btn" aria-label="Mở menu" onClick={() => setMenu((m) => !m)}>
            ☰
          </button>
          <nav className={'c-nav' + (menu ? ' open' : '')}>
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => (isActive ? 'active' : '')}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="c-user">
            {user ? (
              <>
                {user.role === 'CUSTOMER' && <Bell />}
                <Link to="/tai-khoan" className="c-user-name">
                  {user.name}
                </Link>
                {user.role !== 'CUSTOMER' && (
                  <a className="btn small" href={HOME_BY_ROLE[user.role]}>
                    Khu vực của tôi
                  </a>
                )}
                <button
                  className="btn small"
                  onClick={async () => {
                    await logout();
                    nav('/');
                  }}
                >
                  Đăng xuất
                </button>
              </>
            ) : (
              <>
                <Link className="btn small" to={`/dang-nhap?next=${encodeURIComponent(loc.pathname + loc.search)}`}>
                  Đăng nhập
                </Link>
                <Link className="btn small primary" to="/dang-ky">
                  Đăng ký
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="c-main">
        <Outlet />
      </main>
      <footer className="c-footer">
        <div className="container c-footer-in">
          <div>
            <strong>FUTA Bus Lines (Demo Sandbox)</strong>
            <p className="small">Trang giả lập phục vụ MoMo Tech Contest 2026. Không bán vé thật.</p>
          </div>
          <div className="small">
            <Link to="/tra-ve">Tra cứu vé</Link> · <Link to="/khuyen-mai">Khuyến mãi</Link> · <Link to="/thanh-vien">Thành viên</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
