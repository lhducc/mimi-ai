import { HashRouter, NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { DemoBanner } from '../components/Shared';
import Bookings from './pages/Bookings';
import Dashboard from './pages/Dashboard';
import { Buses, BusTypes, Promotions } from './pages/Fleet';
import { Demo, LiveMap, Reviews, Settings, Users, Webhooks } from './pages/Misc';
import RoutesPage from './pages/RoutesPage';
import Stations from './pages/Stations';
import Trips from './pages/Trips';

const NAV: [string, string][] = [
  ['/', 'Tổng quan'],
  ['/dat-ve', 'Đơn đặt vé'],
  ['/chuyen', 'Chuyến xe'],
  ['/tuyen', 'Tuyến xe'],
  ['/ben', 'Bến xe'],
  ['/xe', 'Xe'],
  ['/loai-xe', 'Loại xe'],
  ['/khuyen-mai', 'Khuyến mãi'],
  ['/nguoi-dung', 'Người dùng'],
  ['/danh-gia', 'Đánh giá'],
  ['/cai-dat', 'Cài đặt'],
  ['/webhook', 'Webhook'],
  ['/ban-do', 'Bản đồ trực tiếp'],
  ['/demo', 'Công cụ demo'],
];

export default function AdminApp() {
  const { user, logout } = useAuth();
  return (
    <HashRouter>
      <DemoBanner />
      <div className="adm">
        <aside className="adm-side">
          <div className="adm-brand">FUTA Admin</div>
          <nav>
            {NAV.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === '/'}>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="adm-user">
            <span className="small">{user?.name}</span>
            <button
              className="btn small"
              onClick={async () => {
                await logout();
                window.location.href = '/dang-nhap';
              }}
            >
              Đăng xuất
            </button>
          </div>
        </aside>
        <main className="adm-main">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="dat-ve" element={<Bookings />} />
            <Route path="chuyen" element={<Trips />} />
            <Route path="tuyen" element={<RoutesPage />} />
            <Route path="ben" element={<Stations />} />
            <Route path="xe" element={<Buses />} />
            <Route path="loai-xe" element={<BusTypes />} />
            <Route path="khuyen-mai" element={<Promotions />} />
            <Route path="nguoi-dung" element={<Users />} />
            <Route path="danh-gia" element={<Reviews />} />
            <Route path="cai-dat" element={<Settings />} />
            <Route path="webhook" element={<Webhooks />} />
            <Route path="ban-do" element={<LiveMap />} />
            <Route path="demo" element={<Demo />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </HashRouter>
  );
}
