import { HomePage } from './pages/HomePage';
import { ShowtimesPage } from './pages/ShowtimesPage';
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
import { StaffTicketsPage } from './pages/staff/StaffPage';
import { AdminVouchers, MembershipPage, PromotionsPage } from './pages/MemberPages';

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
      { path: '/showtimes', element: <ShowtimesPage /> },
      { path: '/cinemas', element: <CinemaFinderPage /> },
      { path: '/cinemas/:cinemaId', element: <CinemaPage /> },
      { path: '/movies', element: <MoviesPage /> },
      { path: '/movies/:movieId', element: <MovieDetailPage /> },
      { path: '/concessions', element: <ConcessionsPage /> },
      { path: '/showtimes/:showtimeId/seats', element: <SeatSelectionPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/checkout', element: <RequireAuth><CheckoutPage /></RequireAuth> },
      { path: '/booking/success/:bookingId', element: <RequireAuth><BookingSuccessPage /></RequireAuth> },
      { path: '/my-tickets', element: <RequireAuth><MyTicketsPage /></RequireAuth> },
      { path: '/membership', element: <MembershipPage /> },
      { path: '/promotions', element: <PromotionsPage /> },
      { path: '/profile', element: <RequireAuth><ProfilePage /></RequireAuth> },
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
          { path: 'vouchers', element: <AdminVouchers /> },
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
