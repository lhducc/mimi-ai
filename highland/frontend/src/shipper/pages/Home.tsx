import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Empty, ErrorBox, Spinner } from '../components';
import { dropArea, haversineKm, km, money } from '../format';
import { useSession } from '../session';
import type { Job } from '../types';

export default function Home() {
  const { me, available, pollError, pos, toggleOnline, refresh } = useSession();
  const nav = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!me) return pollError ? <ErrorBox message={pollError} onRetry={() => void refresh()} /> : <Spinner />;

  const online = me.shipper.online;
  const from: [number, number] | null = pos ?? (me.shipper.latitude != null && me.shipper.longitude != null ? [me.shipper.latitude, me.shipper.longitude] : null);

  async function toggle() {
    setBusy('toggle');
    setError(null);
    try {
      await toggleOnline(!online);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không đổi được trạng thái');
    } finally {
      setBusy(null);
    }
  }

  async function accept(j: Job) {
    setBusy(j.order_id);
    setError(null);
    try {
      await api.accept(j.order_id);
      await refresh();
      nav(`/job/${j.order_id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không nhận được đơn');
      void refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="stack">
      <button className={`power ${online ? 'on' : 'off'}`} onClick={() => void toggle()} disabled={busy === 'toggle'} data-testid="online-toggle" aria-pressed={online}>
        <span className="power-dot" />
        <span>
          <strong>{online ? 'ĐANG BẬT NHẬN ĐƠN' : 'ĐANG NGHỈ'}</strong>
          <small>{!online ? 'Chạm để bắt đầu nhận đơn' : me.active_jobs.length > 0 ? 'Giao xong đơn đang nhận mới tắt được' : 'Chạm để tắt'}</small>
        </span>
      </button>

      <div className="stats" data-testid="today-stats">
        <div className="stat">
          <b>{me.today.delivered}</b>
          <span>Đã giao</span>
        </div>
        <div className="stat">
          <b>{money(me.today.earnings)}</b>
          <span>Thu nhập</span>
        </div>
        <div className="stat">
          <b>{km(me.today.distance_km)}</b>
          <span>Quãng đường</span>
        </div>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {pollError && <p className="banner">Mất kết nối, đang thử lại... ({pollError})</p>}

      {me.active_jobs.length > 0 && (
        <section>
          <h2>Đang giao ({me.active_jobs.length}/2)</h2>
          {me.active_jobs.map((j) => (
            <Link key={j.order_id} to={`/job/${j.order_id}`} className="card job active" data-testid="active-job">
              <div className="row">
                <strong>#{j.order_code}</strong>
                <span className={`tag ${j.delivery.status}`}>{j.delivery.status === 'ASSIGNED' ? 'Đến lấy hàng' : 'Đang giao'}</span>
              </div>
              <p className="muted">{j.delivery.dropoff.address_line}</p>
              <div className="row">
                <span>{money(j.shipper_fee)}</span>
                <span className="link">Mở →</span>
              </div>
            </Link>
          ))}
        </section>
      )}

      <section>
        <h2>Việc đang chờ nhận</h2>
        {!online ? (
          <Empty icon="😴" title="Bạn đang nghỉ" hint="Bật nhận đơn để xem việc mới." />
        ) : available.length === 0 ? (
          <Empty icon="🔎" title="Chưa có đơn mới" hint="Danh sách tự cập nhật mỗi 4 giây." />
        ) : (
          available.map((j) => {
            const store: [number, number] = [j.delivery.pickup.latitude, j.delivery.pickup.longitude];
            const toStore = from ? haversineKm(from, store) : null;
            return (
              <div key={j.order_id} className="card job" data-testid="available-job">
                <div className="row">
                  <strong>#{j.order_code}</strong>
                  <b className="fee">{money(j.shipper_fee)}</b>
                </div>
                <p>🏪 {j.delivery.pickup.store_name}</p>
                <p className="muted">📍 {dropArea(j.delivery.dropoff.address_line)}</p>
                <div className="chips">
                  {toStore != null && <span className="chip">Đến quán {km(toStore)}</span>}
                  <span className="chip">Giao {km(j.delivery.distance_km)}</span>
                  <span className="chip">{j.payment_status === 'PAID' ? 'Đã thanh toán' : `COD ${money(j.total)}`}</span>
                </div>
                <button className="btn primary" disabled={busy === j.order_id} onClick={() => void accept(j)}>
                  {busy === j.order_id ? 'Đang nhận...' : 'Nhận đơn'}
                </button>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
