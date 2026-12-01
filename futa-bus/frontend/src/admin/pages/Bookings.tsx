import { useState } from 'react';
import { money } from '../../api/client';
import type { Booking } from '../../api/types';
import { Alert, Empty, Spinner } from '../../components/Shared';
import { dt, errMsg, listOf, Modal, Pager, raw, routeName, StatusTag, STATUS_VI, useLoad } from '../lib';

const STATUSES = ['PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN', 'BOARDED', 'COMPLETED', 'CANCELLED', 'EXPIRED'];

function Detail({ code, onClose, onChanged }: { code: string; onClose: () => void; onChanged: () => void }) {
  const { data: b, error, loading, reload } = useLoad(() => raw<Booking>(`/admin/bookings/${code}`), [code]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const refund = async () => {
    if (!window.confirm(`Hoàn tiền đơn ${code}? Số tiền hoàn do hệ thống tính theo chính sách hủy.`)) return;
    setBusy(true);
    setErr('');
    try {
      const r = await raw<{ refund_amount?: number; refund_rate?: number }>(`/admin/bookings/${code}/refund`, 'POST');
      setMsg(r?.refund_amount != null ? `Đã hoàn ${money(r.refund_amount)}.` : 'Đã hoàn tiền.');
      reload();
      onChanged();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={`Đơn ${code}`} onClose={onClose} wide>
      {loading && !b ? <Spinner /> : null}
      {error && <Alert>{error}</Alert>}
      {msg && <Alert kind="success">{msg}</Alert>}
      {err && <Alert>{err}</Alert>}
      {b && (
        <>
          <dl className="kv">
            <dt>Trạng thái</dt>
            <dd>
              <StatusTag s={b.status} /> <StatusTag s={b.payment_status} />
            </dd>
            <dt>Chuyến</dt>
            <dd>
              {routeName(b.trip)} · {dt(b.trip?.depart_at)}
            </dd>
            <dt>Chỗ</dt>
            <dd>{b.seats?.join(', ')}</dd>
            <dt>Liên hệ</dt>
            <dd>
              {b.contact?.name} {b.contact?.phone}
            </dd>
            <dt>Điểm lên / xuống</dt>
            <dd>
              {b.pickup?.name} → {b.dropoff?.name}
            </dd>
            <dt>Tạm tính</dt>
            <dd>{money(b.subtotal)}</dd>
            <dt>Phí trung chuyển</dt>
            <dd>{money(b.transfer_fee)}</dd>
            <dt>Giảm giá</dt>
            <dd>{money(b.discount)}</dd>
            <dt>Tổng</dt>
            <dd>
              <b className="price">{money(b.total)}</b>
            </dd>
            {b.refund_amount != null && (
              <>
                <dt>Đã hoàn</dt>
                <dd>{money(b.refund_amount)}</dd>
              </>
            )}
            <dt>Tạo lúc</dt>
            <dd>{dt(b.created_at)}</dd>
          </dl>
          <h3 style={{ marginTop: '1rem' }}>Hành khách</h3>
          <table>
            <thead>
              <tr>
                <th>Chỗ</th>
                <th>Tên</th>
                <th>SĐT</th>
              </tr>
            </thead>
            <tbody>
              {(b.passengers ?? []).map((p) => (
                <tr key={p.seat}>
                  <td>{p.seat}</td>
                  <td>{p.name}</td>
                  <td>{p.phone}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="actions">
            <button className="btn danger" disabled={busy || ['REFUNDED', 'REFUND_PENDING'].includes(b.payment_status)} onClick={refund}>
              Hoàn tiền
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}

export default function Bookings() {
  const [f, setF] = useState({ q: '', status: '', payment_status: '', from: '', to: '' });
  const [applied, setApplied] = useState(f);
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState('');
  const size = 20;
  const { data, error, loading, reload } = useLoad(() => raw<unknown>('/admin/bookings', 'GET', undefined, { ...applied, page, size }), [applied, page]);
  const rows = listOf<Booking & Record<string, any>>(data);
  const total = (data as { total?: number } | null)?.total ?? 0;

  return (
    <div>
      <h1>Đơn đặt vé</h1>
      <form
        className="toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(0);
          setApplied(f);
        }}
      >
        <label className="field">
          <span>Mã đơn / tên / SĐT</span>
          <input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        </label>
        <label className="field">
          <span>Trạng thái</span>
          <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
            <option value="">Tất cả</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_VI[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Thanh toán</span>
          <select value={f.payment_status} onChange={(e) => setF({ ...f, payment_status: e.target.value })}>
            <option value="">Tất cả</option>
            {['PENDING', 'SUCCESS', 'FAILED', 'CANCELLED', 'EXPIRED', 'REFUND_PENDING', 'REFUNDED'].map((s) => (
              <option key={s} value={s}>
                {STATUS_VI[s] ?? s}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Từ ngày</span>
          <input type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} />
        </label>
        <label className="field">
          <span>Đến ngày</span>
          <input type="date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} />
        </label>
        <button className="btn navy">Lọc</button>
      </form>
      {error && <Alert>{error}</Alert>}
      {loading && !data ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <Empty>Không có đơn nào.</Empty>
      ) : (
        <div className="panel table-wrap">
          <table>
            <thead>
              <tr>
                <th>Mã</th>
                <th>Chuyến</th>
                <th>Chỗ</th>
                <th>Trạng thái</th>
                <th>Tổng</th>
                <th>Tạo lúc</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.code}>
                  <td className="mono">{b.code}</td>
                  <td>
                    {routeName(b.trip)}
                    <div className="muted small">{dt(b.trip?.depart_at)}</div>
                  </td>
                  <td>{b.seats?.join(', ')}</td>
                  <td>
                    <StatusTag s={b.status} /> <StatusTag s={b.payment_status} />
                  </td>
                  <td>{money(b.total)}</td>
                  <td>{dt(b.created_at)}</td>
                  <td>
                    <button className="btn small" onClick={() => setOpen(b.code)}>
                      Chi tiết
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} size={size} total={total} onPage={setPage} />
      {open && <Detail code={open} onClose={() => setOpen('')} onChanged={reload} />}
    </div>
  );
}
