import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { Empty, JobMap, Sheet, Spinner } from '../components';
import { km, money } from '../format';
import { useSession } from '../session';

const REASONS = [
  'Khách không nghe máy',
  'Khách từ chối nhận hàng',
  'Sai hoặc không tìm thấy địa chỉ',
  'Xe gặp sự cố trên đường',
  'Đồ uống bị đổ, hư hỏng',
  'Lý do khác',
];

export default function ActiveJob() {
  const { id } = useParams();
  const { me, pos, refresh } = useSession();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failOpen, setFailOpen] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [cod, setCod] = useState(false);

  if (!me) return <Spinner />;
  const job = me.active_jobs.find((j) => j.order_id === id);
  if (!job)
    return (
      <div className="stack">
        <Empty icon="✅" title="Đơn này không còn trong danh sách đang giao" />
        <Link className="btn primary" to="/">
          Về trang chủ
        </Link>
      </div>
    );

  const d = job.delivery;
  const picked = d.status === 'PICKED_UP';
  const isCod = job.payment_status !== 'PAID';
  const phone = job.customer?.phone ?? d.dropoff.receiver_phone ?? '';
  const target = picked ? d.dropoff : d.pickup;
  const navUrl = `https://www.google.com/maps/dir/?api=1&destination=${target.latitude},${target.longitude}&travelmode=motorcycle`;

  async function run(fn: () => Promise<unknown>, done?: () => void) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      await refresh();
      done?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Thao tác thất bại');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack">
      <Link to="/" className="back">
        ← Trang chủ
      </Link>
      <JobMap job={job} pos={pos} />

      <div className="card">
        <div className="row">
          <strong>#{job.order_code}</strong>
          <span className={`tag ${d.status}`}>{picked ? 'Đang giao' : 'Đến lấy hàng'}</span>
        </div>
                <div className={`pay ${isCod ? 'cod' : 'paid'}`} data-testid="pay-indicator">
          {isCod ? `THU HỘ (COD): ${money(job.total)}` : 'ĐÃ THANH TOÁN - không thu tiền'}
        </div>
        <p className="muted">{job.items_summary}</p>
        <div className="route">
          <p>
            🏪 <b>{d.pickup.store_name}</b>
          </p>
          <p>
            🏠 <b>{d.dropoff.receiver_name ?? job.customer?.name}</b>
            <br />
            {d.dropoff.address_line}
          </p>
          {d.dropoff.note && <p className="muted">Ghi chú: {d.dropoff.note}</p>}
        </div>
        <div className="chips">
          <span className="chip">{km(d.distance_km)}</span>
          <span className="chip">Phí {money(job.shipper_fee)}</span>
        </div>
      </div>

      <div className="actions">
        {phone && (
          <a className="btn ghost" href={`tel:${phone}`}>
            📞 Gọi khách
          </a>
        )}
        <a className="btn ghost" href={navUrl} target="_blank" rel="noreferrer">
          🧭 Chỉ đường
        </a>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {isCod && picked && (
        <label className="check">
          <input type="checkbox" checked={cod} onChange={(e) => setCod(e.target.checked)} />
          Tôi đã thu đủ {money(job.total)}
        </label>
      )}

      <div className="cta">
      {!picked ? (
        <button className="btn primary big" disabled={busy} onClick={() => void run(() => api.pickup(job.order_id))}>
          Đã lấy hàng
        </button>
      ) : (
        <button
          className="btn primary big"
          disabled={busy || (isCod && !cod)}
          onClick={() => void run(() => api.deliver(job.order_id, isCod ? cod : false), () => nav('/'))}
        >
          Đã giao
        </button>
      )}
      </div>
      <button className="btn danger" disabled={busy} onClick={() => setFailOpen(true)}>
        Giao thất bại
      </button>

      {failOpen && (
        <Sheet title="Lý do giao thất bại" onClose={() => setFailOpen(false)}>
          <div className="reasons">
            {REASONS.map((r) => (
              <label key={r} className="radio">
                <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} />
                {r}
              </label>
            ))}
          </div>
          <button
            className="btn danger big"
            disabled={busy}
            onClick={() =>
              void run(() => api.fail(job.order_id, reason), () => {
                setFailOpen(false);
                nav('/');
              })
            }
          >
            Xác nhận thất bại
          </button>
          <button className="btn ghost" onClick={() => setFailOpen(false)}>
            Đóng
          </button>
        </Sheet>
      )}
    </div>
  );
}
