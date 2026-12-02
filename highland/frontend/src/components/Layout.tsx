import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import type { Category } from '../api/types';
import { useCart } from '../cart/CartContext';
import DemoBanner from './DemoBanner';
import { useAuth } from '../auth/AuthContext';
import Img from './Img';
import NotificationBell from './NotificationBell';
import StorePicker from './StorePicker';
import { MAP_ATTRIBUTION_TEXT } from '../mapTiles';
import { useUserLocation } from '../userLocation';

export default function Layout() {
  const { cart, stores, storeId, error } = useCart();
  const [categories, setCategories] = useState<Category[]>([]);
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [storeOpen, setStoreOpen] = useState(false);
  const count = cart?.item_count ?? 0;
  const { pos } = useUserLocation();
  const current = stores.find((s) => s.id === storeId);

  // Đổi trang thì đóng bảng chọn cửa hàng.
  useEffect(() => setStoreOpen(false), [pathname]);

  // Esc đóng bảng chọn cửa hàng.
  useEffect(() => {
    if (!storeOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setStoreOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [storeOpen]);

  useEffect(() => {
    api.categories().then(setCategories).catch(() => setCategories([]));
  }, []);

  return (
    <div className="app">
      <DemoBanner />
      <header className="header">
        <div className="header-inner">
          <Link to="/" className="brand" aria-label="Trang chủ">
            <span className="brand-name">HIGHLANDS</span>
            <span className="brand-sub">SANDBOX · DEMO</span>
          </Link>
          <nav className="nav">
            <div className="nav-item has-menu">
              {/* Sáng cả khi đang ở trang danh mục /thuc-don/... */}
              <NavLink
                to="/"
                className={({ isActive }) => (isActive || pathname.startsWith('/thuc-don') ? 'active' : '')}
                end
              >
                Thực đơn
              </NavLink>
              <div className="nav-menu">
                {categories.map((c) => (
                  <NavLink key={c.id} to={`/thuc-don/${c.id}`}>
                    {c.name}
                  </NavLink>
                ))}
              </div>
            </div>
            <NavLink to="/don-hang">Đơn hàng</NavLink>
            <NavLink to="/khuyen-mai">Khuyến mãi</NavLink>
            {/* Liên kết sang khu vực khác: tải lại trang vì là entry riêng. */}
            {user?.role === 'ADMIN' && <a href="/admin/" data-testid="link-admin">Quản trị</a>}
            {user?.role === 'SHIPPER' && <a href="/shipper/" data-testid="link-shipper">Ứng dụng shipper</a>}
            {user?.role === 'STORE' && <a href="/quan/" data-testid="link-store">Màn hình quán</a>}
          </nav>
          <div className="store-picker">
            <button
              type="button"
              className="store-chip"
              onClick={() => setStoreOpen((o) => !o)}
              aria-expanded={storeOpen}
              data-testid="store-chip"
            >
              <span className="store-chip-label">Cửa hàng</span>
              <span className="store-chip-value">
                {current ? current.name.replace('Highlands ', '') : 'Chọn cửa hàng'}
                {current?.distance_km != null && pos ? ` · ${current.distance_km.toFixed(1)} km` : ''}
                {current && !current.is_open_now ? ' · đóng cửa' : ''}
              </span>
            </button>
            {storeOpen && (
              <>
                <div className="store-pop-backdrop" onClick={() => setStoreOpen(false)} />
                <div className="store-pop" role="dialog" aria-label="Chọn cửa hàng" data-testid="store-pop">
                  <div className="store-pop-head">
                    <strong>Chọn cửa hàng</strong>
                    <button type="button" className="icon-btn" onClick={() => setStoreOpen(false)} aria-label="Đóng">×</button>
                  </div>
                  <StorePicker pickupOnly={false} onPicked={() => setStoreOpen(false)} />
                </div>
              </>
            )}
          </div>
          {user?.role === 'CUSTOMER' && <NotificationBell />}
          <div className="account">
            {user ? (
              <>
                <button className="account-btn" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} data-testid="account-menu">
                  <span className="avatar avatar-sm"><Img srcs={[user.avatar_url]} alt="" fallbackLabel={user.name} /></span>
                  <span className="account-name">{user.name}</span>
                </button>
                {menuOpen && (
                  <div className="account-menu" onClick={() => setMenuOpen(false)}>
                    <Link to="/tai-khoan">Tài khoản</Link>
                    <Link to="/don-hang">Đơn hàng</Link>
                    <Link to="/dia-chi">Sổ địa chỉ</Link>
                    <Link to="/vi-voucher">Ví voucher</Link>
                    <Link to="/thanh-vien">Hạng thành viên</Link>
                    <button onClick={async () => { await logout(); navigate('/'); }}>Đăng xuất</button>
                  </div>
                )}
              </>
            ) : (
              <Link to="/dang-nhap" className="login-link">Đăng nhập</Link>
            )}
          </div>
          <Link to="/gio-hang" className="cart-button">
            Giỏ hàng <span className="badge">{count}</span>
          </Link>
        </div>
      </header>
      {error && <div className="alert error container">{error}</div>}
      <main className="container">
        <Outlet />
      </main>
      <footer className="footer">
        <div className="footer-inner">
          <div>
            <div className="footer-brand">HIGHLANDS SANDBOX</div>
            <p>Môi trường giả lập đặt đồ uống cho MiMi, MoMo Tech Contest 2026.</p>
          </div>
          <div>
            <h4>Thực đơn</h4>
            {categories.map((c) => (
              <Link key={c.id} to={`/thuc-don/${c.id}`}>
                {c.name}
              </Link>
            ))}
          </div>
          <div>
            <h4>Lưu ý</h4>
            <p>
              Đây là bản giả lập cho MoMo Tech Contest 2026, không phải hệ thống thật của Highlands Coffee. Món, giá, cửa hàng và đơn
              hàng là dữ liệu giả lập, không xử lý tiền thật.
            </p>
            <p className="small">Ảnh minh họa: xem nguồn trong thư mục ảnh của backend (CREDITS.md). Bản đồ: {MAP_ATTRIBUTION_TEXT}.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

