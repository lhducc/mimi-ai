import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, dayLabel, money } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Alert, Empty, Img, Spinner, routeImg } from '../components/Shared';
import { BOOKING_LABEL, useLoad } from '../customer/util';

const FILTERS = [
  { id: '', label: 'Tất cả' },
  { id: 'PENDING_PAYMENT', label: 'Chờ thanh toán' },
  { id: 'CONFIRMED', label: 'Đã xác nhận' },
  { id: 'COMPLETED', label: 'Hoàn thành' },
  { id: 'CANCELLED', label: 'Đã hủy' },
];

export default function MyTickets() {
  const { user, loading } = useAuth();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const res = useLoad(() => (user ? api.myBookings({ status: status || undefined, page, size: 10 }) : Promise.resolve(null)), [user?.id, status, page]);

  if (loading) return <div className="container c-page"><Spinner /></div>;
  if (!user)
    return (
      <div className="container c-page c-narrow">
        <Alert kind="info">Đăng nhập để xem lịch sử vé của bạn.</Alert>
        <Link className="btn primary" to="/dang-nhap?next=/ve-cua-toi">Đăng nhập</Link>{' '}
        <Link className="btn" to="/tra-ve">Tra vé không cần đăng nhập</Link>
      </div>
    );

  const d = res.data;
  const pages = d ? Math.ceil(d.total / d.size) : 0;

  return (
    <div className="container c-page">
      <h1>Vé của tôi</h1>
      <div className="chips">
        {FILTERS.map((f) => (
          <button key={f.id} className={'chip' + (status === f.id ? ' active' : '')} onClick={() => { setStatus(f.id); setPage(0); }}>
            {f.label}
          </button>
        ))}
      </div>
      {res.loading && <Spinner />}
      {res.error && <Alert>{res.error}</Alert>}
      {d && d.items.length === 0 && <Empty>Chưa có vé nào.</Empty>}
      <div className="c-booking-list">
        {d?.items.map((b) => {
          const st = BOOKING_LABEL[b.status];
          return (
            <Link key={b.id} to={`/ve/${b.code}`} className="c-booking panel">
              <div className="c-booking-img"><Img srcs={routeImg(b.trip.route.id, b.trip.route.image_url)} alt={b.trip.route.dest_city} fallbackLabel={b.trip.route.dest_city} /></div>
              <div className="grow">
                <b>{b.trip.route.origin_city} → {b.trip.route.dest_city}</b>
                <div className="small">{b.trip.depart_local} · {dayLabel(b.trip.depart_at)}</div>
                <div className="small muted">Mã {b.code} · Chỗ {b.seats.join(', ')}</div>
              </div>
              <div className="c-booking-side">
                <span className={`tag ${st.cls}`}>{st.text}</span>
                <span className="price">{money(b.total)}</span>
              </div>
            </Link>
          );
        })}
      </div>
      {pages > 1 && (
        <div className="row c-pager">
          <button className="btn small" disabled={page === 0} onClick={() => setPage(page - 1)}>Trước</button>
          <span className="small">Trang {page + 1}/{pages}</span>
          <button className="btn small" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Sau</button>
        </div>
      )}
    </div>
  );
}
