import { useState } from 'react';
import { money } from '../../api/client';
import { Alert, Empty, Spinner } from '../../components/Shared';
import Crud from '../Crud';
import { errMsg, listOf, Modal, raw, useLoad } from '../lib';

type O = Record<string, any>;

function Stops({ route, onClose }: { route: O; onClose: () => void }) {
  const { data, error, loading, reload } = useLoad(async () => {
    const [s, st] = await Promise.all([
      raw<unknown>('/admin/route-stops', 'GET', undefined, { route_id: route.id, size: 200 }),
      raw<unknown>('/admin/stations', 'GET', undefined, { size: 500 }),
    ]);
    return { stops: listOf<O>(s).filter((x) => !x.route_id || x.route_id === route.id), stations: listOf<O>(st) };
  }, [route.id]);
  const [draft, setDraft] = useState<O>({ kind: 'PICKUP', sort_order: 1, offset_minutes: 0, station_id: '' });
  const [err, setErr] = useState('');

  const run = async (fn: () => Promise<unknown>) => {
    setErr('');
    try {
      await fn();
      reload();
    } catch (e) {
      setErr(errMsg(e));
    }
  };
  const stationName = (id: string) => data?.stations.find((s) => s.id === id)?.name ?? id;

  const sorted = [...(data?.stops ?? [])].sort((a, b) => (a.kind === b.kind ? a.sort_order - b.sort_order : a.kind < b.kind ? 1 : -1));
  return (
    <Modal title={`Điểm đón / trả · ${route.origin_city} → ${route.dest_city}`} onClose={onClose} wide>
      {loading && !data && <Spinner />}
      {error && <Alert>{error}</Alert>}
      {err && <Alert>{err}</Alert>}
      {data && (
        <>
          {sorted.length === 0 ? (
            <Empty>Tuyến chưa có điểm đón / trả.</Empty>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Loại</th>
                  <th>Thứ tự</th>
                  <th>Bến</th>
                  <th>Lệch (phút)</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {sorted.map((s) => (
                  <tr key={s.id ?? `${s.kind}-${s.station_id}`}>
                    <td>{s.kind === 'PICKUP' ? 'Điểm lên' : 'Điểm xuống'}</td>
                    <td>
                      <input
                        type="number"
                        style={{ width: 80 }}
                        defaultValue={s.sort_order}
                        onBlur={(e) => Number(e.target.value) !== s.sort_order && run(() => raw(`/admin/route-stops/${s.id}`, 'PUT', { ...s, sort_order: Number(e.target.value) }))}
                      />
                    </td>
                    <td>{stationName(s.station_id)}</td>
                    <td>
                      <input
                        type="number"
                        style={{ width: 90 }}
                        defaultValue={s.offset_minutes}
                        onBlur={(e) => Number(e.target.value) !== s.offset_minutes && run(() => raw(`/admin/route-stops/${s.id}`, 'PUT', { ...s, offset_minutes: Number(e.target.value) }))}
                      />
                    </td>
                    <td>
                      <button className="btn small danger" onClick={() => run(() => raw(`/admin/route-stops/${s.id}`, 'DELETE'))}>
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <h3 style={{ marginTop: '1rem' }}>Thêm điểm</h3>
          <div className="form-grid">
            <label className="field">
              <span>Loại</span>
              <select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })}>
                <option value="PICKUP">Điểm lên</option>
                <option value="DROPOFF">Điểm xuống</option>
              </select>
            </label>
            <label className="field">
              <span>Bến</span>
              <select value={draft.station_id} onChange={(e) => setDraft({ ...draft, station_id: e.target.value })}>
                <option value="">— Chọn bến —</option>
                {data.stations.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.city})
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Thứ tự</span>
              <input type="number" value={draft.sort_order} onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) })} />
            </label>
            <label className="field">
              <span>Lệch so với giờ xuất bến (phút)</span>
              <input type="number" value={draft.offset_minutes} onChange={(e) => setDraft({ ...draft, offset_minutes: Number(e.target.value) })} />
            </label>
          </div>
          <div className="actions">
            <button className="btn primary" disabled={!draft.station_id} onClick={() => run(() => raw('/admin/route-stops', 'POST', { ...draft, route_id: route.id }))}>
              + Thêm điểm
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}

export default function RoutesPage() {
  const [stops, setStops] = useState<O | null>(null);
  return (
    <>
      <Crud
        title="Tuyến xe"
        path="/routes"
        searchable
        defaults={{ is_active: true, supports_transfer: false }}
        columns={[
          { key: 'id', label: 'Mã' },
          { key: 'route', label: 'Tuyến', render: (r) => `${r.origin_city} → ${r.dest_city}` },
          { key: 'distance_km', label: 'Km' },
          { key: 'duration_minutes', label: 'Phút' },
          { key: 'base_price', label: 'Giá gốc', render: (r) => money(r.base_price) },
          { key: 'is_active', label: 'Hoạt động', render: (r) => (r.is_active ? 'Có' : 'Không') },
        ]}
        fields={[
          { key: 'id', label: 'Mã tuyến (vd rt-sg-dalat)', createOnly: true, required: true },
          { key: 'origin_city', label: 'Thành phố đi', required: true },
          { key: 'dest_city', label: 'Thành phố đến', required: true },
          { key: 'distance_km', label: 'Quãng đường (km)', type: 'number', required: true },
          { key: 'duration_minutes', label: 'Thời gian (phút)', type: 'number', required: true },
          { key: 'base_price', label: 'Giá gốc (đ)', type: 'number', required: true },
          { key: 'supports_transfer', label: 'Có xe trung chuyển', type: 'bool' },
          { key: 'is_active', label: 'Đang hoạt động', type: 'bool' },
        ]}
        rowActions={(r) => (
          <>
            <button className="btn small navy" onClick={() => setStops(r)}>
              Điểm đón/trả
            </button>{' '}
          </>
        )}
      />
      {stops && <Stops route={stops} onClose={() => setStops(null)} />}
    </>
  );
}
