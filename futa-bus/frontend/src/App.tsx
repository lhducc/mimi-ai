import { Route, Routes } from 'react-router-dom';
import CustomerLayout from './customer/CustomerLayout';
import Home from './pages/Home';
import Search from './pages/Search';
import Trip from './pages/Trip';
import Checkout from './pages/Checkout';
import Pay from './pages/Pay';
import Ticket from './pages/Ticket';
import MyTickets from './pages/MyTickets';
import Track from './pages/Track';
import Lookup from './pages/Lookup';
import Promos from './pages/Promos';
import Loyalty from './pages/Loyalty';
import Account from './pages/Account';
import Login from './pages/Login';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route element={<CustomerLayout />}>
        <Route index element={<Home />} />
        <Route path="tim-chuyen" element={<Search />} />
        <Route path="chuyen/:tripId" element={<Trip />} />
        <Route path="thanh-toan-ve" element={<Checkout />} />
        <Route path="thanh-toan/:paymentId" element={<Pay />} />
        <Route path="ve/:code" element={<Ticket />} />
        <Route path="ve-cua-toi" element={<MyTickets />} />
        <Route path="theo-doi/:code" element={<Track />} />
        <Route path="tra-ve" element={<Lookup />} />
        <Route path="khuyen-mai" element={<Promos />} />
        <Route path="thanh-vien" element={<Loyalty />} />
        <Route path="tai-khoan" element={<Account />} />
        <Route path="dang-nhap" element={<Login mode="login" />} />
        <Route path="dang-ky" element={<Login mode="register" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
