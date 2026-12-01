import EmptyState from '../components/EmptyState';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../api/client';
import type { Order } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { useOrderAgain } from '../cart/useOrderAgain';
import { formatTime, formatVnd, paymentStatusLabel } from '../format';

export default function OrdersPage() {
  const { user, loading } = useAuth();
  const { orderAgain, message, busy } = useOrderAgain();
  const [orders, setOrders] = useState<Order[]>([]);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    (user ? api.myOrders() : api.ordersBySession()).then(setOrders).catch((e) => setError(errorMessage(e)));
  }, [user, loading]);

  async function lookup(e: FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setError(null);
    try {
      setOrders(await api.orderByCode(code.trim()));
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <section className="panel">
      <h1>{user ? 'Lịch sử đơn hàng' : 'Đơn hàng của bạn'}</h1>
      {!user && (
        <p className="muted small">
          Bạn đang đặt hàng với tư cách khách. <Link to="/dang-nhap?next=/don-hang">Đăng nhập</Link> để lưu lịch sử đơn trên mọi thiết bị.
        </p>
      )}
      <form className="row" onSubmit={lookup}>
        <input className="search" placeholder="Tra cứu mã đơn (VD: 291126-UAS1239)" value={code} onChange={(e) => setCode(e.target.value)} />
        <button className="btn">Tra cứu</button>
      </form>
      {error && <div className="alert error">{error}</div>}
      {message && <div className="alert error">{message}</div>}
      {orders.length === 0 ? (
        <EmptyState icon="receipt" title="Chưa có đơn hàng nào" hint="Đơn bạn đặt sẽ hiện ở đây để theo dõi và đặt lại." action={<Link className="btn primary" to="/">Đặt món ngay</Link>} />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Mã đơn</th><th>Thời gian</th><th>Cửa hàng</th><th>Tổng</th><th>Trạng thái</th><th>Thanh toán</th><th />
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} data-testid="order-row">
                  <td><Link to={`/don-hang/${o.id}`}>{o.code}</Link></td>
                  <td>
                    {formatTime(o.created_at)}
                    {o.scheduled_at && <div className="small scheduled-line" data-testid="row-scheduled">Hẹn nhận: {formatTime(o.scheduled_at)}</div>}
                  </td>
                  <td>{o.store.name.replace('Bamboo Bean ', '')}</td>
                  <td>{formatVnd(o.pricing.total)}</td>
                  <td>{o.status_label}</td>
                  <td>{paymentStatusLabel[o.payment_status]}</td>
                  <td>
                    <button className="btn small" disabled={busy} onClick={() => orderAgain(o)}>Đặt lại</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
