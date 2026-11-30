import { useEffect, useState } from 'react';
import { A, api, items, totalOf, type Delivery, type Order, type Shipper } from '../api';
import { MapView, type MapLine, type MapMarker } from '../map';
import {
  DELIVERY_STATUS, Drawer, Empty, ErrorBox, Loading, Modal, ORDER_FLOW, ORDER_STATUS, PAY_STATUS, PageHead, Pager,
  StatusChip, dt, errMsg, useDebounced, useFetch, useUi, vnd, Field,
} from '../ui';

const SIZE = 15;
const NEXT_LABEL: Record<string, string> = {
  PENDING_PAYMENT: 'Xác nhận thanh toán', CONFIRMED: 'Bắt đầu pha chế', PREPARING: 'Sẵn sàng giao/lấy',
  READY_FOR_PICKUP: 'Chuyển sang giao / hoàn tất', DELIVERING: 'Hoàn tất đơn',
};

export default function Orders() {
  const [status, setStatus] = useState('');
  const [ful, setFul] = useState('');
  const [store, setStore] = useState('');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(0);
  const [auto, setAuto] = useState(true);
  const [openId, setOpenId] = useState<string | number | null>(null);
  const dq = useDebounced(q);
  const stores = useFetch(() => api.get(`${A}/stores`).then((r) => items<{ id: string; name: string }>(r)), []);
  const { data, error, loading, reload } = useFetch(
    () => api.get(`${A}/orders`, { status, fulfillment_type: ful, store_id: store, q: dq, from, to, page: page + 1, size: SIZE }),
    [status, ful, store, dq, from, to, page], auto ? 8000 : 0,
  );
  useEffect(() => setPage(0), [status, ful, store, dq, from, to]);
  const rows = items<Order>(data);
  const total = totalOf(data, rows.length);

  return (
    <>
      <PageHead title="Đơn hàng" sub="Theo dõi và xử lý đơn từ mọi cửa hàng" actions={
        <>
          <label className="toggle"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} data-testid="auto-refresh" /><span className="toggle-track"><span className="toggle-thumb" /></span><span>Tự làm mới (8s)</span></label>
          <button className="btn" onClick={reload}>↻ Làm mới</button>
        </>
      } />
      <div className="toolbar">
        <input className="search" placeholder="Tìm mã đơn, tên, SĐT…" value={q} onChange={(e) => setQ(e.target.value)} data-testid="order-search" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Trạng thái" data-testid="order-status-filter">
          <option value="">Mọi trạng thái</option>
          {Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select value={ful} onChange={(e) => setFul(e.target.value)} aria-label="Hình thức">
          <option value="">Mọi hình thức</option><option value="DELIVERY">Giao hàng</option><option value="PICKUP">Tự lấy</option>
        </select>
        <select value={store} onChange={(e) => setStore(e.target.value)} aria-label="Cửa hàng">
          <option value="">Mọi cửa hàng</option>
          {items<{ id: string; name: string }>(stores.data).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Từ ngày" />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Đến ngày" />
      </div>
      <div className="card card-flush">
        {loading && !data ? <Loading /> : error && !data ? <ErrorBox error={error} onRetry={reload} /> : rows.length === 0 ? <Empty text="Không có đơn hàng phù hợp" hint="Thử đổi bộ lọc" /> : (
          <>
            <div className="table-wrap">
              <table className="tbl" data-testid="orders-table">
                <thead><tr><th>Mã đơn</th><th>Thời gian</th><th>Khách hàng</th><th>Cửa hàng</th><th>Hình thức</th><th>Trạng thái</th><th>Thanh toán</th><th>Giao hàng</th><th className="right">Tổng</th></tr></thead>
                <tbody>
                  {rows.map((o) => (
                    <tr key={o.id} className="click" onClick={() => setOpenId(o.id)} data-testid={`order-row-${o.code}`}>
                      <td className="nowrap"><b className="mono">{o.code}</b></td>
                      <td className="nowrap">{dt(o.created_at)}</td>
                      <td>{o.customer?.name ?? '—'}<br /><small className="muted">{o.customer?.phone}</small></td>
                      <td>{o.store?.name ?? '—'}</td>
                      <td>{o.fulfillment_type === 'DELIVERY' ? '🛵 Giao hàng' : '🥡 Tự lấy'}</td>
                      <td><StatusChip map={ORDER_STATUS} value={o.status} /></td>
                      <td><StatusChip map={PAY_STATUS} value={o.payment_status} /></td>
                      <td>{o.delivery ? <>
                        <StatusChip map={DELIVERY_STATUS} value={o.delivery.status} />
                        {o.delivery.shipper && <><br /><small className="muted">{o.delivery.shipper.name}</small></>}
                      </> : <span className="muted">—</span>}</td>
                      <td className="right"><b>{vnd(o.pricing?.total)}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager page={page} size={SIZE} total={total} onPage={setPage} />
          </>
        )}
      </div>
      {openId != null && <OrderDrawer id={openId} onClose={() => setOpenId(null)} onChanged={reload} />}
    </>
  );
}

export function OrderDrawer({ id, onClose, onChanged }: { id: string | number; onClose: () => void; onChanged: () => void }) {
  const { toast, confirm } = useUi();
  const { data: o, error, loading, reload } = useFetch(() => api.get<Order>(`${A}/orders/${id}`), [id], 5000);
  const [busy, setBusy] = useState(false);
  const [assign, setAssign] = useState(false);
  const [cancel, setCancel] = useState(false);

  async function run(label: string, fn: () => Promise<unknown>) {
    setBusy(true);
    try {
      await fn();
      toast(label);
      reload();
      onChanged();
    } catch (e) {
      toast(errMsg(e), 'err');
    } finally {
      setBusy(false);
    }
  }

  const pay = o?.latest_payment ?? o?.payment ?? null;
  const d = o?.delivery;
  const canAdvance = o && !['COMPLETED', 'CANCELLED'].includes(o.status);
  const canCancel = o && !['COMPLETED', 'CANCELLED'].includes(o.status);
  const idx = o ? ORDER_FLOW.indexOf(o.status) : -1;
  const history = o?.status_history ?? [];

  return (
    <Drawer title={o ? <>Đơn <span className="mono">{o.code}</span></> : 'Chi tiết đơn'} onClose={onClose}>
      {loading && !o ? <Loading /> : error && !o ? <ErrorBox error={error} onRetry={reload} /> : o && (
        <div data-testid="order-detail">
          <div className="row" style={{ marginBottom: 12 }}>
            <StatusChip map={ORDER_STATUS} value={o.status} />
            <StatusChip map={PAY_STATUS} value={o.payment_status} />
            <span className="muted">{dt(o.created_at)}</span>
          </div>
          {o.status !== 'CANCELLED' ? (
            <div className="stepper">{ORDER_FLOW.map((s, i) => (
              <div key={s} className={`step ${i < idx ? 'done' : i === idx ? 'now' : ''}`}>{ORDER_STATUS[s].label}</div>
            ))}</div>
          ) : null}
          <div className="btn-bar">
            {canAdvance && (
              <button className="btn btn-primary" disabled={busy} data-testid="advance-order"
                onClick={() => run('Đã chuyển trạng thái', () => api.post(`${A}/orders/${o.id}/advance`))}>
                ▶ {NEXT_LABEL[o.status] ?? 'Chuyển bước tiếp'}
              </button>
            )}
            {o.fulfillment_type === 'DELIVERY' && canCancel && d && d.status !== 'DELIVERED' && (
              <button className="btn" disabled={busy} data-testid="assign-shipper" onClick={() => setAssign(true)}>🛵 {d.shipper ? 'Đổi shipper' : 'Gán shipper'}</button>
            )}
            {canCancel && <button className="btn btn-danger" disabled={busy} data-testid="cancel-order" onClick={() => setCancel(true)}>Hủy đơn</button>}
          </div>

          <div className="section">
            <h4>Khách hàng & cửa hàng</h4>
            <dl className="kv">
              <dt>Khách hàng</dt><dd>{o.customer?.name} · {o.customer?.phone}</dd>
              <dt>Cửa hàng</dt><dd>{o.store?.name}</dd>
              <dt>Hình thức</dt><dd>{o.fulfillment_type === 'DELIVERY' ? 'Giao hàng' : 'Tự lấy tại cửa hàng'}</dd>
              {o.delivery_address && <><dt>Địa chỉ giao</dt><dd>{o.delivery_address.address_line}</dd></>}
              {o.note && <><dt>Ghi chú</dt><dd>{o.note}</dd></>}
            </dl>
          </div>

          <div className="section">
            <h4>Món đã đặt</h4>
            <ul className="items-list">
              {(o.items ?? []).map((it, i) => (
                <li key={i}>
                  <div>
                    <b>{it.quantity}× {it.product_name}</b> {it.size_label && <span className="muted">({it.size_label})</span>}
                    {it.options && it.options.length > 0 && <div><small className="muted">{it.options.map((x) => x.name).join(', ')}</small></div>}
                    {it.note && <div><small className="muted">Ghi chú: {it.note}</small></div>}
                  </div>
                  <b>{vnd(it.line_total)}</b>
                </li>
              ))}
            </ul>
            {o.pricing && (
              <div style={{ marginTop: 8 }}>
                <div className="sum-row"><span>Tạm tính</span><span>{vnd(o.pricing.subtotal)}</span></div>
                <div className="sum-row"><span>Phí giao hàng</span><span>{vnd(o.pricing.delivery_fee)}</span></div>
                {!!o.pricing.delivery_fee_discount && <div className="sum-row"><span>Giảm phí giao (hạng thành viên)</span><span>−{vnd(o.pricing.delivery_fee_discount)}</span></div>}
                <div className="sum-row"><span>Giảm giá {o.promo_code && <span className="chip chip-red">{o.promo_code}</span>}</span><span>−{vnd(o.pricing.discount)}</span></div>
                <div className="sum-row total"><span>Tổng cộng</span><span>{vnd(o.pricing.total)}</span></div>
              </div>
            )}
          </div>

          <div className="section">
            <h4>Thanh toán</h4>
            {pay ? (
              <dl className="kv">
                <dt>Trạng thái</dt><dd><StatusChip map={PAY_STATUS} value={pay.status} /></dd>
                <dt>Số tiền</dt><dd>{vnd(pay.amount)}</dd>
                <dt>Phương thức</dt><dd>{pay.payment_method ?? '—'}</dd>
                {pay.transaction_reference && <><dt>Mã giao dịch</dt><dd className="mono">{pay.transaction_reference}</dd></>}
                {pay.failure_reason && <><dt>Lý do lỗi</dt><dd>{pay.failure_reason}</dd></>}
              </dl>
            ) : <span className="muted">Chưa có giao dịch</span>}
          </div>

          {d && <DeliverySection o={o} d={d} busy={busy} run={run} confirm={confirm} />}

          <div className="section">
            <h4>Lịch sử trạng thái</h4>
            {history.length === 0 ? <span className="muted">Chưa có lịch sử</span> : (
              <ul className="timeline">
                {history.map((h, i) => (
                  <li key={i}><b>{h.status_label ?? ORDER_STATUS[h.status]?.label ?? h.status}</b> <small className="muted">{dt(h.at)}</small>
                    {h.note && <div className="muted">{h.note}</div>}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      {assign && o && <AssignModal order={o} onClose={() => setAssign(false)} onDone={() => { setAssign(false); reload(); onChanged(); }} />}
      {cancel && o && <CancelModal order={o} onClose={() => setCancel(false)} onDone={() => { setCancel(false); reload(); onChanged(); }} />}
    </Drawer>
  );
}

function DeliverySection({ o, d, busy, run, confirm }: {
  o: Order; d: Delivery; busy: boolean;
  run: (l: string, f: () => Promise<unknown>) => void;
  confirm: ReturnType<typeof useUi>['confirm'];
}) {
  const markers: MapMarker[] = [];
  const lines: MapLine[] = [];
  if (d.pickup) markers.push({ id: 's', lat: d.pickup.latitude, lng: d.pickup.longitude, kind: 'store', label: d.pickup.store_name });
  if (d.dropoff) markers.push({ id: 'd', lat: d.dropoff.latitude, lng: d.dropoff.longitude, kind: 'dropoff', label: 'Điểm giao' });
  const sh = d.shipper;
  if (sh?.latitude != null && sh.longitude != null) markers.push({ id: 'sh', lat: sh.latitude, lng: sh.longitude, kind: 'shipper-online', label: sh.name });
  if (d.pickup && d.dropoff) lines.push({ id: 'r', points: [[d.pickup.latitude, d.pickup.longitude], [d.dropoff.latitude, d.dropoff.longitude]], dashed: true });
  return (
    <div className="section" data-testid="delivery-section">
      <h4>Giao hàng</h4>
      <dl className="kv">
        <dt>Trạng thái</dt><dd><StatusChip map={DELIVERY_STATUS} value={d.status} /></dd>
        <dt>Shipper</dt><dd>{sh ? <>{sh.name} · {sh.phone} {sh.plate_number && <span className="muted">({sh.plate_number})</span>}</> : <span className="muted">Chưa có</span>}</dd>
        <dt>Quãng đường</dt><dd>{d.distance_km != null ? `${d.distance_km} km` : '—'}{d.eta_minutes != null && ` · ~${d.eta_minutes} phút`}</dd>
        <dt>Phí giao</dt><dd>{vnd(d.shipping_fee)}</dd>
        <dt>Nhận đơn</dt><dd>{dt(d.assigned_at)}</dd>
        <dt>Lấy hàng</dt><dd>{dt(d.picked_up_at)}</dd>
        <dt>Đã giao</dt><dd>{dt(d.delivered_at)}</dd>
        {d.failure_reason && <><dt>Lý do thất bại</dt><dd>{d.failure_reason}</dd></>}
        {d.dropoff && <><dt>Người nhận</dt><dd>{d.dropoff.receiver_name} {d.dropoff.receiver_phone}</dd></>}
      </dl>
      {markers.length > 0 && <div style={{ marginTop: 10 }}><MapView markers={markers} lines={lines} height={200} testId="order-map" /></div>}
      {sh && !['COMPLETED', 'CANCELLED'].includes(o.status) && (
        <div className="btn-bar">
          <span className="muted" style={{ alignSelf: 'center' }}>Giả lập shipper:</span>
          {d.status === 'ASSIGNED' && <button className="btn btn-sm" disabled={busy} data-testid="sim-pickup" onClick={() => run('Shipper đã lấy hàng', () => api.post(`${A}/orders/${o.id}/simulate-shipper`, { action: 'pickup' }))}>Đã lấy hàng</button>}
          {d.status === 'PICKED_UP' && <button className="btn btn-sm" disabled={busy} data-testid="sim-deliver" onClick={async () => {
            if (await confirm({ title: 'Giả lập đã giao hàng?', message: 'Đơn sẽ chuyển sang Hoàn tất.', confirmLabel: 'Đã giao', danger: false })) run('Đã giao hàng', () => api.post(`${A}/orders/${o.id}/simulate-shipper`, { action: 'deliver' }));
          }}>Đã giao</button>}
        </div>
      )}
    </div>
  );
}

function AssignModal({ order, onClose, onDone }: { order: Order; onClose: () => void; onDone: () => void }) {
  const { toast } = useUi();
  const { data, loading, error, reload } = useFetch(() => api.get(`${A}/shippers`).then((r) => items<Shipper>(r)), []);
  const [sel, setSel] = useState('');
  const [busy, setBusy] = useState(false);
  const list = (data ?? []).filter((s) => s.active !== false);
  async function submit() {
    if (!sel) return;
    setBusy(true);
    try {
      await api.post(`${A}/orders/${order.id}/assign-shipper`, { shipper_id: /^\d+$/.test(sel) ? Number(sel) : sel });
      toast('Đã gán shipper');
      onDone();
    } catch (e) {
      toast(errMsg(e), 'err');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title={`Gán shipper cho đơn ${order.code}`} onClose={onClose} footer={
      <><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" disabled={!sel || busy} data-testid="assign-confirm" onClick={submit}>Gán shipper</button></>
    }>
      {loading ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : list.length === 0 ? <Empty text="Chưa có shipper" /> : (
        <div data-testid="shipper-options" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {list.map((s) => (
            <label key={s.id} className="card" style={{ display: 'flex', gap: 12, alignItems: 'center', cursor: 'pointer', borderColor: sel === String(s.id) ? 'var(--red)' : undefined, padding: 10 }}>
              <input type="radio" name="shipper" checked={sel === String(s.id)} onChange={() => setSel(String(s.id))} />
              <div className="grow"><b>{s.name}</b> <span className="muted">{s.phone}</span><br /><small className="muted">{s.vehicle_type} {s.plate_number} · {s.jobs_today ?? 0} đơn hôm nay</small></div>
              <span className={`chip ${s.online ? 'chip-green' : 'chip-gray'}`}>{s.online ? 'Online' : 'Offline'}</span>
            </label>
          ))}
        </div>
      )}
    </Modal>
  );
}

function CancelModal({ order, onClose, onDone }: { order: Order; onClose: () => void; onDone: () => void }) {
  const { toast } = useUi();
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (reason.trim().length < 3) { setErr('Vui lòng nhập lý do hủy (tối thiểu 3 ký tự)'); return; }
    setBusy(true);
    try {
      await api.post(`${A}/orders/${order.id}/cancel`, { reason: reason.trim() });
      toast('Đã hủy đơn');
      onDone();
    } catch (e) {
      toast(errMsg(e), 'err');
    } finally { setBusy(false); }
  }
  return (
    <Modal title={`Hủy đơn ${order.code}`} onClose={onClose} footer={
      <><button className="btn" onClick={onClose}>Đóng</button><button className="btn btn-danger" disabled={busy} data-testid="cancel-confirm" onClick={submit}>Xác nhận hủy đơn</button></>
    }>
      <p className="muted" style={{ marginTop: 0 }}>Đơn đã thanh toán sẽ chuyển sang chờ hoàn tiền. Thao tác không thể hoàn tác.</p>
      <Field label="Lý do hủy" error={err}><textarea data-testid="cancel-reason" value={reason} onChange={(e) => { setReason(e.target.value); setErr(''); }} /></Field>
    </Modal>
  );
}

