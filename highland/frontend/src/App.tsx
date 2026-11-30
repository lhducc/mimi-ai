import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import RequireAuth from './components/RequireAuth';
import MenuPage from './pages/MenuPage';
import CategoryPage from './pages/CategoryPage';
import CartPage from './pages/CartPage';
import PaymentPage from './pages/PaymentPage';
import OrderPage from './pages/OrderPage';
import OrdersPage from './pages/OrdersPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import AddressesPage from './pages/AddressesPage';
import VouchersPage from './pages/VouchersPage';
import LoyaltyPage from './pages/LoyaltyPage';
import ProfilePage from './pages/ProfilePage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<MenuPage />} />
        <Route path="thuc-don/:categoryId" element={<CategoryPage />} />
        <Route path="gio-hang" element={<CartPage />} />
        <Route path="don-hang" element={<OrdersPage />} />
        <Route path="don-hang/:orderId" element={<OrderPage />} />
        <Route path="dang-nhap" element={<LoginPage />} />
        <Route path="dang-ky" element={<RegisterPage />} />
        <Route path="khuyen-mai" element={<VouchersPage />} />
        <Route path="vi-voucher" element={<VouchersPage />} />
        <Route path="dia-chi" element={<RequireAuth><AddressesPage /></RequireAuth>} />
        <Route path="thanh-vien" element={<RequireAuth><LoyaltyPage /></RequireAuth>} />
        <Route path="tai-khoan" element={<RequireAuth><ProfilePage /></RequireAuth>} />
        <Route path="*" element={<p className="empty">Không tìm thấy trang.</p>} />
      </Route>
      {/* Trang cổng thanh toán giả lập, tách khỏi layout cửa hàng giống cổng thanh toán thật. */}
      <Route path="thanh-toan/:paymentId" element={<PaymentPage />} />
    </Routes>
  );
}
