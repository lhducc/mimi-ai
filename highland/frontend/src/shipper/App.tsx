import { useEffect } from 'react';
import { NavLink, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import Forbidden from '../shared/Forbidden';
import { redirectToLogin } from '../shared/session';
import { Spinner } from './components';
import ActiveJob from './pages/ActiveJob';
import Earnings from './pages/Earnings';
import History from './pages/History';
import Home from './pages/Home';
import Profile from './pages/Profile';
import { useSession } from './session';

function Shell() {
  const { user, booting, wrongRole, me } = useSession();
  // Chưa đăng nhập: sang trang đăng nhập chung.
  useEffect(() => {
    if (!booting && !user && !wrongRole) redirectToLogin();
  }, [booting, user, wrongRole]);
  if (booting) return <Spinner />;
  if (wrongRole) return <Forbidden area="shipper" role={wrongRole.role} />;
  if (!user) return null;
  return (
    <>
      <header className="topbar">
        <b>Shipper</b>
        <span className={`dot ${me?.shipper.online ? 'on' : ''}`}>{me?.shipper.online ? 'Online' : 'Offline'}</span>
      </header>
      <main>
        <Outlet />
      </main>
      <nav className="tabs">
        <NavLink to="/" end>
          <span>🏠</span>Trang chủ
        </NavLink>
        <NavLink to="/lich-su">
          <span>🧾</span>Lịch sử
        </NavLink>
        <NavLink to="/thu-nhap">
          <span>💰</span>Thu nhập
        </NavLink>
        <NavLink to="/ca-nhan">
          <span>👤</span>Cá nhân
        </NavLink>
      </nav>
    </>
  );
}

export default function App() {
  return (
    <div className="app">
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Home />} />
          <Route path="job/:id" element={<ActiveJob />} />
          <Route path="lich-su" element={<History />} />
          <Route path="thu-nhap" element={<Earnings />} />
          <Route path="ca-nhan" element={<Profile />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}
