import { useEffect, useMemo, useState } from 'react';
import { A, api, items, type Order, type Shipper } from '../api';
import { MapView, type MapLine, type MapMarker } from '../map';
import { Chip, DELIVERY_STATUS, ErrorBox, Loading, PageHead, StatusChip, useFetch } from '../ui';
import { OrderDrawer } from './Orders';

interface TrackInfo {
  route?: [number, number][] | null;
  eta_minutes?: number | null;
  shipper_location?: { latitude: number; longitude: number } | null;
}
interface StoreRow { id: string; name: string; address_line?: string; address?: string; latitude: number; longitude: number; status?: string }

export default function LiveMap() {
  const stores = useFetch(() => api.get(`${A}/stores`).then((r) => items<StoreRow>(r)), []);
  const shippers = useFetch(() => api.get(`${A}/shippers`).then((r) => items<Shipper>(r)), [], 5000);
  const orders = useFetch(() => api.get(`${A}/orders`, { fulfillment_type: 'DELIVERY', size: 60 }).then((r) => items<Order>(r)), [], 5000);
  const [openId, setOpenId] = useState<string | number | null>(null);
  const [showOffline, setShowOffline] = useState(false);

  const active = useMemo(
    () => (orders.data ?? []).filter((o) => o.delivery && ['UNASSIGNED', 'ASSIGNED', 'PICKED_UP'].includes(o.delivery.status) && !['COMPLETED', 'CANCELLED'].includes(o.status)),
    [orders.data],
  );

  // Đường đi thật + ETA của từng đơn đang giao (API tracking công khai theo id). Chưa có route thì vẽ đường thẳng dự phòng.
  const [tracks, setTracks] = useState<Record<string, TrackInfo>>({});
  const activeKey = active.map((o) => o.id).join(',');
  useEffect(() => {
    let live = true;
    const ids = active.slice(0, 30).map((o) => String(o.id));
    Promise.all(
      ids.map((id) =>
        api
          .get<TrackInfo>(`/api/v1/beverage/orders/${id}/tracking`)
          .then((t) => [id, { route: t.route, eta_minutes: t.eta_minutes, shipper_location: t.shipper_location }] as const)
          .catch(() => null),
      ),
    ).then((rows) => live && setTracks(Object.fromEntries(rows.filter((r): r is NonNullable<typeof r> => !!r))));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey, orders.data]);

  const { markers, lines } = useMemo(() => {
    const m: MapMarker[] = [];
    const l: MapLine[] = [];
    for (const s of stores.data ?? []) {
      m.push({ id: `st-${s.id}`, lat: s.latitude, lng: s.longitude, kind: 'store', label: s.name, popup: `<b>${esc(s.name)}</b><br>${esc(s.address_line ?? s.address ?? '')}` });
    }
    for (const s of shippers.data ?? []) {
      if (s.latitude == null || s.longitude == null) continue;
      if (!s.online && !showOffline) continue;
      m.push({ id: `sh-${s.id}`, lat: s.latitude, lng: s.longitude, kind: s.online ? 'shipper-online' : 'shipper-offline', label: s.name, popup: `<b>${esc(s.name)}</b><br>${esc(s.phone)}<br>${s.online ? 'Online' : 'Offline'}` });
    }
    for (const o of active) {
      const d = o.delivery!;
      if (d.dropoff) m.push({ id: `dr-${o.id}`, lat: d.dropoff.latitude, lng: d.dropoff.longitude, kind: 'dropoff', label: o.code, popup: `<b>${esc(o.code)}</b><br>${esc(d.dropoff.address_line)}` });
      const sh = d.shipper;
      const sp: [number, number] | null = sh?.latitude != null && sh.longitude != null ? [sh.latitude, sh.longitude] : null;
      const pk: [number, number] | null = d.pickup ? [d.pickup.latitude, d.pickup.longitude] : null;
      const dp: [number, number] | null = d.dropoff ? [d.dropoff.latitude, d.dropoff.longitude] : null;
      const tr = tracks[String(o.id)];
      const route = tr?.route && tr.route.length > 1 ? tr.route : null;
      if (route) {
        // Đường đi thật quán → khách; đang giao thì nét liền xanh, còn lại nét đứt.
        l.push({ id: `r-${o.id}`, points: route, color: d.status === 'PICKED_UP' ? '#2563eb' : '#b3282d', dashed: d.status !== 'PICKED_UP' });
        if (d.status === 'ASSIGNED' && sp && pk) l.push({ id: `a-${o.id}`, points: [sp, pk], color: '#1f9d55', dashed: true });
      } else if (d.status === 'PICKED_UP' && dp) {
        l.push({ id: `l-${o.id}`, points: sp ? [sp, dp] : pk ? [pk, dp] : [], color: '#2563eb' });
      } else if (d.status === 'ASSIGNED') {
        if (sp && pk) l.push({ id: `a-${o.id}`, points: [sp, pk], color: '#1f9d55', dashed: true });
        if (pk && dp) l.push({ id: `b-${o.id}`, points: [pk, dp], color: '#b3282d', dashed: true });
      } else if (pk && dp) {
        l.push({ id: `u-${o.id}`, points: [pk, dp], color: '#e9a82b', dashed: true });
      }
    }
    return { markers: m, lines: l };
  }, [stores.data, shippers.data, active, showOffline, tracks]);

  const online = (shippers.data ?? []).filter((s) => s.online).length;

  return (
    <>
      <PageHead title="Bản đồ giao hàng" sub="Vị trí shipper và các đơn đang giao, tự cập nhật mỗi 5 giây" actions={
        <label className="toggle"><input type="checkbox" checked={showOffline} onChange={(e) => setShowOffline(e.target.checked)} /><span className="toggle-track"><span className="toggle-thumb" /></span><span>Hiện shipper offline</span></label>
      } />
      {stores.error && !stores.data ? <ErrorBox error={stores.error} onRetry={stores.reload} /> : stores.loading && !stores.data ? <Loading /> : (
        <div className="map-layout">
          <div className="card" style={{ padding: 8 }}>
            <MapView markers={markers} lines={lines} height={600} fit={false} testId="live-map" />
            <div className="row" style={{ padding: '8px 4px 0' }}>
              <Chip tone="red">☕ Cửa hàng {(stores.data ?? []).length}</Chip>
              <Chip tone="green">🛵 Online {online}</Chip>
              <Chip tone="blue">🏠 Điểm giao {active.length}</Chip>
              <small className="muted">Đường nét liền: đang giao · nét đứt: đang đến lấy / chờ shipper</small>
            </div>
          </div>
          <div className="card map-side">
            <div className="card-title"><h2>Đơn đang giao ({active.length})</h2></div>
            {orders.error && !orders.data ? <ErrorBox error={orders.error} onRetry={orders.reload} /> : active.length === 0 ? (
              <div className="state muted">Hiện không có đơn giao nào đang hoạt động</div>
            ) : active.map((o) => (
              <div key={o.id} className="side-item" style={{ cursor: 'pointer' }} onClick={() => setOpenId(o.id)} data-testid="active-delivery">
                <div className="row" style={{ justifyContent: 'space-between' }}><b className="mono">{o.code}</b><StatusChip map={DELIVERY_STATUS} value={o.delivery!.status} /></div>
                <small className="muted">{o.delivery!.shipper ? `🛵 ${o.delivery!.shipper.name}` : 'Chưa có shipper'} · {o.delivery!.distance_km ?? '—'} km{tracks[String(o.id)]?.eta_minutes != null ? ` · còn ${tracks[String(o.id)]!.eta_minutes} phút` : ''}</small>
                <div><small>{o.delivery!.dropoff?.address_line}</small></div>
              </div>
            ))}
          </div>
        </div>
      )}
      {openId != null && <OrderDrawer id={openId} onClose={() => setOpenId(null)} onChanged={orders.reload} />}
    </>
  );
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
