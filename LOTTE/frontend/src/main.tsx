import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './index.css';
import { ApiError } from './api/client';
import { AuthProvider, RequireAuth } from './auth/auth';
import { Layout } from './components/Layout';
import { NotFound } from './components/ui';
import { CinemaPage } from './pages/CinemaPage';
import { CinemaFinderPage } from './pages/CinemaFinderPage';
import { ConcessionsPage, LoginPage, MovieDetailPage, MoviesPage, ProfilePage, RegisterPage } from './pages/PublicPages';
import { BookingSuccessPage, CheckoutPage, MyTicketsPage, SeatSelectionPage } from './pages/BookingPages';
import { AdminAnalytics } from './pages/admin/AnalyticsPage';
import { AdminReconciliation } from './pages/admin/ReconciliationPage';
import { AdminBookings, AdminCinemas, AdminConcessions, AdminDashboard, AdminHalls, AdminLayout, AdminMovies, AdminPricing, AdminShowtimes } from './pages/admin/AdminPages';
import { AdminTable, BookingShowtimePage, BookingStartPage, HomePage, MembershipPage, PromotionDetailPage, PromotionsPage } from './pages/LottePages';
import { StaffTicketsPage } from './pages/staff/StaffPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 20_000,
      // Don't retry client errors (4xx); retry network/5xx twice.
      retry: (n, e) => !(e instanceof ApiError && e.status < 500) && n < 2,
      refetchOnWindowFocus: true,
    },
  },
});

const router = createBrowserRouter([
  {
    element: <AuthProvider><Layout /></AuthProvider>,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/cinemas', element: <CinemaFinderPage /> },
      { path: '/cinemas/:cinemaId', element: <CinemaPage /> },
      { path: '/movies', element: <MoviesPage /> },
      { path: '/movies/now-showing', element: <MoviesPage fixedStatus="NOW_SHOWING" /> },
      { path: '/movies/coming-soon', element: <MoviesPage fixedStatus="COMING_SOON" /> },
      { path: '/movies/:slug', element: <MovieDetailPage /> },
      { path: '/promotions', element: <PromotionsPage /> },
      { path: '/promotions/:slug', element: <PromotionDetailPage /> },
      { path: '/membership', element: <MembershipPage /> },
      { path: '/concessions', element: <ConcessionsPage /> },
      { path: '/booking', element: <BookingStartPage /> },
      { path: '/booking/showtime', element: <BookingShowtimePage /> },
      { path: '/booking/seats', element: <SeatSelectionPage /> },
      { path: '/booking/combos', element: <RequireAuth><CheckoutPage step="combos" /></RequireAuth> },
      { path: '/booking/payment', element: <RequireAuth><CheckoutPage step="payment" /></RequireAuth> },
      { path: '/booking/success', element: <RequireAuth><BookingSuccessPage /></RequireAuth> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/profile', element: <RequireAuth><ProfilePage /></RequireAuth> },
      { path: '/profile/bookings', element: <RequireAuth><MyTicketsPage initialTab="orders" /></RequireAuth> },
      { path: '/my-tickets', element: <RequireAuth><MyTicketsPage /></RequireAuth> },
      { path: '/staff/tickets', element: <RequireAuth roles={['STAFF', 'ADMIN']}><StaffTicketsPage /></RequireAuth> },
      {
        path: '/admin',
        element: <RequireAuth roles={['ADMIN']}><AdminLayout /></RequireAuth>,
        children: [
          { index: true, element: <AdminDashboard /> },
          { path: 'movies', element: <AdminMovies /> },
          { path: 'cinemas', element: <AdminCinemas /> },
          { path: 'halls', element: <AdminHalls /> },
          { path: 'showtimes', element: <AdminShowtimes /> },
          { path: 'pricing', element: <AdminPricing /> },
          { path: 'concessions', element: <AdminConcessions /> },
          { path: 'bookings', element: <AdminBookings /> },
          { path: 'reconciliation', element: <AdminReconciliation /> },
          { path: 'analytics', element: <AdminAnalytics /> },
          { path: 'payments', element: <AdminTable title="Thanh toán (mô phỏng)" url="/api/admin/payments" cols={[['id', '#'], ['reference', 'Đơn'], ['email', 'Khách'], ['outcome', 'Kết quả'], ['amount', 'Số tiền'], ['createdAt', 'Lúc']]} /> },
          { path: 'tickets', element: <AdminTable title="Vé" url="/api/admin/tickets" cols={[['reference', 'Đơn'], ['movie', 'Phim'], ['cinema', 'Rạp'], ['seat', 'Ghế'], ['status', 'Trạng thái'], ['startsAt', 'Suất']]} /> },
          { path: 'promotions', element: <AdminTable title="Ưu đãi" url="/api/admin/promotions" cols={[['slug', 'Slug'], ['title', 'Tiêu đề'], ['startsOn', 'Từ'], ['endsOn', 'Đến'], ['active', 'Bật']]} /> },
          { path: 'vouchers', element: <AdminTable title="Voucher" url="/api/admin/vouchers" cols={[['code', 'Mã'], ['description', 'Mô tả'], ['discountType', 'Loại'], ['discountValue', 'Giá trị'], ['redeemed', 'Đã dùng'], ['maxRedemptions', 'Tối đa'], ['validUntil', 'Hạn'], ['active', 'Bật']]} /> },
          { path: 'users', element: <AdminTable title="Người dùng sandbox & hạng thành viên" url="/api/admin/users" cols={[['email', 'Email'], ['fullName', 'Tên'], ['role', 'Vai trò'], ['tier', 'Hạng'], ['points', 'Điểm'], ['bookings', 'Đơn']]} /> },
          { path: 'reports', element: <AdminTable title="Doanh thu mô phỏng theo phim" url="/api/admin/reports/revenue" cols={[['title', 'Phim'], ['bookings', 'Đơn'], ['revenue', 'Doanh thu (VND)']]} /> },
          { path: 'audit', element: <AdminTable title="Nhật ký" url="/api/admin/audit-logs" cols={[['createdAt', 'Lúc'], ['actor', 'Người thực hiện'], ['action', 'Hành động'], ['entity', 'Đối tượng'], ['entityId', 'ID'], ['details', 'Chi tiết']]} /> },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
