import { useEffect, useRef, useState, type ReactNode } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { addBaseMap } from '../mapBase';
import { MAX_ZOOM, MIN_ZOOM } from '../mapTiles';
import type { Job } from './types';

export const Spinner = ({ label = 'Đang tải...' }: { label?: string }) => (
  <div className="state" role="status">
    <div className="spinner" />
    <p>{label}</p>
  </div>
);

export const Empty = ({ icon = '📭', title, hint }: { icon?: string; title: string; hint?: string }) => (
  <div className="state empty">
    <div className="state-icon">{icon}</div>
    <strong>{title}</strong>
    {hint && <p>{hint}</p>}
  </div>
);

export const ErrorBox = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
  <div className="state error" role="alert">
    <div className="state-icon">⚠️</div>
    <p>{message}</p>
    {onRetry && (
      <button className="btn ghost" onClick={onRetry}>
        Thử lại
      </button>
    )}
  </div>
);

export function Avatar({ url, name, size = 56 }: { url?: string | null; name: string; size?: number }) {
  const [bad, setBad] = useState(false);
  if (url && !bad)
    return <img className="avatar" style={{ width: size, height: size }} src={url} alt={name} onError={() => setBad(true)} />;
  return (
    <div className="avatar initial" style={{ width: size, height: size, fontSize: size * 0.42 }} aria-label={name}>
      {name.trim().charAt(0).toUpperCase()}
    </div>
  );
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        {children}
      </div>
    </div>
  );
}

const pin = (cls: string, text: string) =>
  L.divIcon({ className: '', html: `<div class="pin ${cls}">${text}</div>`, iconSize: [34, 34], iconAnchor: [17, 17] });

/** Bản đồ OSM: ghim cửa hàng, ghim khách, vị trí shipper và đường nối. shortcut: đường thẳng, chưa gọi dịch vụ chỉ đường. */
export function JobMap({ job, pos }: { job: Job; pos: [number, number] | null }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const fitted = useRef<'none' | 'route' | 'all'>('none');

  useEffect(() => {
    if (!el.current) return;
    const m = L.map(el.current, { zoomControl: false, attributionControl: true, minZoom: MIN_ZOOM, maxZoom: MAX_ZOOM }).setView([10.77, 106.66], 14);
    addBaseMap(m);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    fitted.current = 'none';
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);

  const { pickup, dropoff, status } = job.delivery;
  useEffect(() => {
    const m = map.current;
    const g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    const store: [number, number] = [pickup.latitude, pickup.longitude];
    const cust: [number, number] = [dropoff.latitude, dropoff.longitude];
    L.polyline([store, cust], { color: '#b3282d', weight: 5, opacity: 0.85 }).addTo(g);
    L.marker(store, { icon: pin('store', '🏪'), title: 'Cửa hàng' }).addTo(g);
    L.marker(cust, { icon: pin('cust', '🏠'), title: 'Khách' }).addTo(g);
    const pts = [store, cust];
    if (pos) {
      const target = status === 'PICKED_UP' ? cust : store;
      L.polyline([pos, target], { color: '#2563eb', weight: 3, dashArray: '6 8' }).addTo(g);
      L.marker(pos, { icon: pin('me', '🛵'), title: 'Bạn' }).addTo(g);
      pts.push(pos);
    }
    // Khung lại một lần khi có tuyến, và một lần nữa khi biết vị trí của mình.
    const want = pos ? 'all' : 'route';
    if (fitted.current !== want && fitted.current !== 'all') {
      m.invalidateSize();
      m.fitBounds(L.latLngBounds(pts), { padding: [36, 36], maxZoom: 16 });
      fitted.current = want;
    }
  }, [pickup.latitude, pickup.longitude, dropoff.latitude, dropoff.longitude, status, pos]);

  return <div ref={el} className="map" data-testid="job-map" />;
}
