import { useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { api, auth, logout, type User } from './api';
import { useUi } from './ui';
import Forbidden from '../shared/Forbidden';
import { redirectToLogin, setStoredUser } from '../shared/session';
import Dashboard from './pages/Dashboard';
import Orders from './pages/Orders';
import LiveMap from './pages/LiveMap';
import Products from './pages/Products';
import Categories from './pages/Categories';
import OptionGroups from './pages/OptionGroups';
import Stores from './pages/Stores';
import Promotions from './pages/Promotions';
import Shippers from './pages/Shippers';
import Customers from './pages/Customers';
import Reviews from './pages/Reviews';
import Settings from './pages/Settings';
import Demo from './pages/Demo';

const NAV: { group: string; items: { to: string; label: string; ico: string }[] }[] = [
  { group: 'Tổng quan', items: [
    { to: '/', label: 'Bảng điều khiển', ico: '📊' },
    { to: '/orders', label: 'Đơn hàng', ico: '🧾' },
    { to: '/live', label: 'Bản đồ giao hàng', ico: '🗺️' },
  ] },
  { group: 'Thực đơn', items: [
    { to: '/products', label: 'Sản phẩm', ico: '🥤' },
    { to: '/categories', label: 'Danh mục', ico: '🗂️' },
    { to: '/option-groups', label: 'Topping & tùy chọn', ico: '🧋' },
  ] },
  { group: 'Vận hành', items: [
    { to: '/stores', label: 'Cửa hàng', ico: '🏪' },
    { to: '/promotions', label: 'Khuyến mãi', ico: '🎟️' },
    { to: '/shippers', label: 'Shipper', ico: '🛵' },
  ] },
  { group: 'Khách hàng', items: [
    { to: '/customers', label: 'Khách hàng', ico: '👥' },
    { to: '/reviews', label: 'Đánh giá', ico: '⭐' },
  ] },
  { group: 'Hệ thống', items: [
    { to: '/settings', label: 'Cài đặt', ico: '⚙️' },
    { to: '/demo', label: 'Công cụ demo', ico: '🧪' },
  ] },
];

function Shell({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('hl_side') === '1');
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  const toggle = () => {
    if (window.matchMedia('(max-width: 860px)').matches) setOpen((o) => !o);
    else setCollapsed((c) => (localStorage.setItem('hl_side', c ? '0' : '1'), !c));
  };
  return (
    <div className="shell">
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${open ? 'open' : ''}`} data-testid="sidebar">
        <div className="brand">
          <div className="brand-logo">☕</div>
          <span className="brand-name">Bamboo Bean Admin</span>
        </div>
        <nav className="nav">
          {NAV.map((g) => (
            <div key={g.group}>
              <div className="nav-group">{g.group}</div>
              {g.items.map((i) => (
                <NavLink key={i.to} to={i.to} end={i.to === '/'} title={i.label}>
                  <span className="ico">{i.ico}</span>
                  <span className="nav-label">{i.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-foot">
          <a href="#logout" onClick={(e) => { e.preventDefault(); onLogout(); }} style={{ display: 'flex', gap: 12, padding: '9px 12px', color: '#d8d3d0' }} data-testid="logout">
            <span className="ico">🚪</span><span className="nav-label">Đăng xuất</span>
          </a>
        </div>
      </aside>
      <div className={`scrim ${open ? 'open' : ''}`} onClick={() => setOpen(false)} />
      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" aria-label="Thu gọn menu" data-testid="toggle-sidebar" onClick={toggle}>☰</button>
          <strong>Demo Sandbox</strong>
          <span className="spacer" />
          <div className="user-pill">
            <div className="avatar">{user.name.slice(0, 1).toUpperCase()}</div>
            <div className="user-name">
              <div style={{ fontWeight: 600, lineHeight: 1.2 }}>{user.name}</div>
              <small className="muted">Quản trị viên</small>
            </div>
          </div>
        </header>
        <main className="content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/live" element={<LiveMap />} />
            <Route path="/products" element={<Products />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/option-groups" element={<OptionGroups />} />
            <Route path="/stores" element={<Stores />} />
            <Route path="/promotions" element={<Promotions />} />
            <Route path="/shippers" element={<Shippers />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/reviews" element={<Reviews />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/demo" element={<Demo />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<User | null>(() => (auth.token() ? auth.user() : null));
  const { toast } = useUi();

  useEffect(() => {
    // Nhiều request 401 cùng lúc chỉ báo một lần, rồi về trang đăng nhập chung.
    const h = () => {
      toast('Phiên đăng nhập đã hết hạn', 'err');
      setUser(null);
    };
    window.addEventListener('hl-unauthorized', h);
    return () => window.removeEventListener('hl-unauthorized', h);
  }, [toast]);

  // Chưa đăng nhập: sang trang đăng nhập chung.
  useEffect(() => {
    if (!user) redirectToLogin();
  }, [user]);

  // Xác minh token còn hiệu lực và lấy role mới nhất (role sai thì hiện 403, không xóa phiên).
  useEffect(() => {
    if (!user) return;
    api.get<User>('/api/v1/auth/me').then((u) => {
      setStoredUser(u);
      setUser(u);
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!user) return null;
  if (user.role !== 'ADMIN') return <Forbidden area="quản trị" role={user.role} />;
  return <Shell user={user} onLogout={() => void logout()} />;
}