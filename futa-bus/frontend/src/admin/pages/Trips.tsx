import { useState } from 'react';
import { money, hhmm } from '../../api/client';
import { Alert, Spinner } from '../../components/Shared';
import Crud from '../Crud';
import { dt, errMsg, listOf, Modal, raw, routeName, SeatMap, StatusTag, toDecks, useLoad, ymd } from '../lib';

type O = Record<string, any>;

function SeatsModal({ trip, onClose }: { trip: O; onClose: () => void }) {
  const { data, error, loading } = useLoad(() => raw<unknown>(`/admin/trips/${trip.id}/seats`), [trip.id]);
  return (
    <Modal title={`Sơ đồ chỗ · ${routeName(trip)} · ${hhmm(trip.depart_at)}`} onClose={onClose} wide>
      {loading && <Spinner />}
      {error && <Alert>{error}</Alert>}
      {!!data && <SeatMap decks={toDecks(data)} selected={[]} selectable={() => false} />}
    </Modal>
  );
}

function CancelModal({ trip, onClose, onDone }: { trip: O; onClose: () => void; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  return (
    <Modal title="Hủy chuyến" onClose={onClose}>
      <Alert kind="error">
        <b>Cảnh báo:</b> hủy chuyến sẽ <b>hoàn tiền toàn bộ vé</b> đã bán của chuyến này. Không thể hoàn tác.
      </Alert>
      <p>
        {routeName(trip)} · {dt(trip.depart_at)}
      </p>
      {err && <Alert>{err}</Alert>}
      <div className="actions">
        <button className="btn" onClick={onClose}>
          Giữ chuyến
        </button>
        <button
          className="btn danger"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await raw(`/admin/trips/${trip.id}/cancel`, 'POST');
              onDone();
            } catch (e) {
              setErr(errMsg(e));
              setBusy(false);
            }
          }}
        >
          Hủy chuyến và hoàn tiền
        </button>
      </div>
    </Modal>
  );
}

function Bulk({ routes, buses, onClose, onDone }: { routes: O[]; buses: O[]; onClose: () => void; onDone: () => void }) {
  const [v, setV] = useState({ route_id: '', bus_id: '', times: '06:00, 12:00, 18:00', from_date: ymd(), to_date: ymd(new Date(Date.now() + 6 * 864e5)), price: '' });
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Modal title="Sinh chuyến hàng loạt" onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setErr('');
          try {
            const body: O = {
              route_id: v.route_id,
              times: v.times.split(',').map((t) => t.trim()).filter(Boolean),
              from_date: v.from_date,
              to_date: v.to_date,
            };
            if (v.bus_id) body.bus_id = v.bus_id;
            if (v.price) body.price = Number(v.price);
            const r = await raw<O>('/admin/trips/bulk', 'POST', body);
            setOk(r?.created != null ? `Đã tạo ${r.created} chuyến.` : 'Đã sinh chuyến.');
            onDone();
          } catch (x) {
            setErr(errMsg(x));
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="form-grid">
          <label className="field full">
            <span>Tuyến</span>
            <select required value={v.route_id} onChange={(e) => setV({ ...v, route_id: e.target.value })}>
              <option value="">— Chọn tuyến —</option>
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  {routeName(r)}
                </option>
              ))}
            </select>
          </label>
          <label className="field full">
            <span>Xe (bỏ trống để hệ thống tự chọn)</span>
            <select value={v.bus_id} onChange={(e) => setV({ ...v, bus_id: e.target.value })}>
              <option value="">Tự chọn</option>
              {buses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.plate}
                </option>
              ))}
            </select>
          </label>
          <label className="field full">
            <span>Giờ chạy (cách nhau bằng dấu phẩy, giờ HH:mm)</span>
            <input required value={v.times} onChange={(e) => setV({ ...v, times: e.target.value })} />
          </label>
          <label className="field">
            <span>Từ ngày</span>
            <input type="date" required value={v.from_date} onChange={(e) => setV({ ...v, from_date: e.target.value })} />
          </label>
          <label className="field">
            <span>Đến ngày</span>
            <input type="date" required value={v.to_date} onChange={(e) => setV({ ...v, to_date: e.target.value })} />
          </label>
          <label className="field full">
            <span>Giá vé (bỏ trống để lấy giá gốc của tuyến)</span>
            <input type="number" value={v.price} onChange={(e) => setV({ ...v, price: e.target.value })} />
          </label>
        </div>
        {err && <Alert>{err}</Alert>}
        {ok && <Alert kind="success">{ok}</Alert>}
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>
            Đóng
          </button>
          <button className="btn primary" disabled={busy}>
            {busy ? 'Đang sinh…' : 'Sinh chuyến'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function Trips() {
  const [date, setDate] = useState(ymd());
  const [routeId, setRouteId] = useState('');
  const [seats, setSeats] = useState<O | null>(null);
  const [cancel, setCancel] = useState<O | null>(null);
  const [bulk, setBulk] = useState(false);
  const [key, setKey] = useState(0);
  const meta = useLoad(async () => {
    const [r, b] = await Promise.all([
      raw<unknown>('/admin/routes', 'GET', undefined, { size: 200 }),
      raw<unknown>('/admin/buses', 'GET', undefined, { size: 200 }),
    ]);
    return { routes: listOf<O>(r), buses: listOf<O>(b) };
  });
  if (!meta.data) return meta.error ? <Alert>{meta.error}</Alert> : <Spinner />;
  const { routes, buses } = meta.data;

  return (
    <div>
      <div className="toolbar">
        <label className="field">
          <span>Ngày</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="field">
          <span>Tuyến</span>
          <select value={routeId} onChange={(e) => setRouteId(e.target.value)}>
            <option value="">Tất cả tuyến</option>
            {routes.map((r) => (
              <option key={r.id} value={r.id}>
                {routeName(r)}
              </option>
            ))}
          </select>
        </label>
        <button className="btn navy" onClick={() => setBulk(true)}>
          Sinh chuyến hàng loạt
        </button>
      </div>
      <Crud
        key={key}
        title="Chuyến xe"
        path="/trips"
        params={{ date, route_id: routeId }}
        defaults={{ price: 0 }}
        columns={[
          { key: 'depart_at', label: 'Giờ đi', render: (r) => dt(r.depart_at) },
          { key: 'route', label: 'Tuyến', render: (r) => routeName(r) },
          { key: 'bus', label: 'Xe', render: (r) => r.bus?.plate ?? r.plate ?? r.bus_id },
          { key: 'price', label: 'Giá', render: (r) => money(r.price) },
          { key: 'seats', label: 'Chỗ trống', render: (r) => `${r.seats_available ?? '—'} / ${r.seats_total ?? '—'}` },
          { key: 'status', label: 'Trạng thái', render: (r) => <StatusTag s={r.status} /> },
        ]}
        fields={[
          { key: 'route_id', label: 'Tuyến', type: 'select', required: true, options: routes.map((r) => [r.id, routeName(r)]) },
          { key: 'bus_id', label: 'Xe', type: 'select', required: true, options: buses.map((b) => [b.id, b.plate]) },
          { key: 'depart_at', label: 'Giờ đi', type: 'datetime', required: true },
          { key: 'arrive_at', label: 'Giờ đến', type: 'datetime' },
          { key: 'price', label: 'Giá vé (đ)', type: 'number', required: true },
          { key: 'driver_name', label: 'Tài xế' },
          { key: 'driver_phone', label: 'SĐT tài xế' },
        ]}
        rowActions={(r) => (
          <>
            <button className="btn small" onClick={() => setSeats(r)}>
              Sơ đồ chỗ
            </button>{' '}
            {r.status !== 'CANCELLED' && (
              <button className="btn small" onClick={() => setCancel(r)}>
                Hủy chuyến
              </button>
            )}{' '}
          </>
        )}
      />
      {seats && <SeatsModal trip={seats} onClose={() => setSeats(null)} />}
      {cancel && (
        <CancelModal
          trip={cancel}
          onClose={() => setCancel(null)}
          onDone={() => {
            setCancel(null);
            setKey((k) => k + 1);
          }}
        />
      )}
      {bulk && <Bulk routes={routes} buses={buses} onClose={() => setBulk(false)} onDone={() => setKey((k) => k + 1)} />}
    </div>
  );
}
