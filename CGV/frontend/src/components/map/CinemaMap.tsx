import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Circle, MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import { hasCoords, MAP_CONFIG, type LatLng, type Route, type UserPosition } from '../../lib/geo';

export interface MapCinema {
  id: number; name: string; address: string; latitude?: number | null; longitude?: number | null;
  hasShowtimes: boolean; distanceKm?: number | null;
}

const pin = (kind: 'selected' | 'open' | 'empty', label: string) => L.divIcon({
  className: '',
  html: `<span class="cgv-pin cgv-pin--${kind}" role="img" aria-label="${label.replace(/"/g, '')}"><span></span></span>`,
  iconSize: kind === 'selected' ? [34, 44] : [26, 34],
  iconAnchor: kind === 'selected' ? [17, 42] : [13, 33],
  popupAnchor: [0, kind === 'selected' ? -38 : -30],
});
const userIcon = L.divIcon({ className: '', html: '<span class="cgv-user" aria-label="Vị trí của bạn"></span>', iconSize: [20, 20], iconAnchor: [10, 10] });

/** Fits all markers (and user/route) when the set changes; focuses the selected cinema. */
function Viewport({ points, focus, route, fitKey }: { points: LatLng[]; focus: LatLng | null; route: Route | null; fitKey: string }) {
  const map = useMap();
  const last = useRef('');
  useEffect(() => {
    // Measure first: the container may have been laid out after the map was created (lazy load, hidden tab).
    const t = setTimeout(() => {
      map.invalidateSize();
      if (route) { map.fitBounds(L.latLngBounds(route.coords), { padding: [40, 40] }); return; }
      if (fitKey !== last.current) {
        last.current = fitKey;
        if (points.length === 1) map.setView([points[0].lat, points[0].lng], 15);
        else if (points.length > 1) map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number])), { padding: [40, 40], maxZoom: 14 });
      }
    }, 60);
    return () => clearTimeout(t);
  }, [fitKey, route, map]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (focus && !route) map.flyTo([focus.lat, focus.lng], Math.max(map.getZoom(), 14), { duration: 0.5 });
  }, [focus?.lat, focus?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = setTimeout(() => map.invalidateSize(), 50); return () => clearTimeout(t); });
  return null;
}


export default function CinemaMap({
  cinemas, selectedId, onSelect, user, route, renderPopup, className = '', interactive = true, onTilesFailed, label = 'Bản đồ rạp chiếu phim',
}: {
  cinemas: MapCinema[]; selectedId?: number | null; onSelect?: (id: number) => void; user?: UserPosition | null; route?: Route | null;
  renderPopup?: (c: MapCinema) => ReactNode; className?: string; interactive?: boolean; onTilesFailed?: () => void; label?: string;
}) {
  const located = useMemo(() => cinemas.filter(hasCoords) as (MapCinema & { latitude: number; longitude: number })[], [cinemas]);
  const points = useMemo(() => [...located.map((c) => ({ lat: c.latitude, lng: c.longitude })), ...(user ? [user] : [])], [located, user]);
  const sel = located.find((c) => c.id === selectedId);
  const [tilesDown, setTilesDown] = useState(false);
  const tileFails = useRef(0);
  const center: [number, number] = points[0] ? [points[0].lat, points[0].lng] : [16.0, 106.5]; // Viet Nam overview

  return (
    <div className={`relative isolate overflow-hidden ${className}`} role="region" aria-label={label} data-testid="cinema-map">
      <MapContainer center={center} zoom={points.length ? 12 : 5} scrollWheelZoom={interactive} dragging={interactive}
        zoomControl={interactive} attributionControl className="h-full w-full bg-ink-900" keyboard={interactive}>
        <TileLayer url={MAP_CONFIG.tileUrl} attribution={MAP_CONFIG.attribution} maxZoom={19}
          eventHandlers={{
            tileerror: () => { if (++tileFails.current === 4) { setTilesDown(true); onTilesFailed?.(); } },
            tileload: () => { tileFails.current = 0; },
          }} />
        <Viewport points={points} focus={sel ? { lat: sel.latitude, lng: sel.longitude } : null} route={route ?? null}
          fitKey={located.map((c) => c.id).join(',') + (user ? `|u${user.lat.toFixed(3)}` : '')} />
        {user && <>
          <Circle center={[user.lat, user.lng]} radius={Math.min(user.accuracy, 5000)} pathOptions={{ color: '#5b8cff', weight: 1, fillOpacity: 0.12 }} />
          <Marker position={[user.lat, user.lng]} icon={userIcon} zIndexOffset={1000} keyboard={false} />
        </>}
        {route && <Polyline positions={route.coords} pathOptions={{ color: '#f6e04b', weight: 5, opacity: 0.9 }} />}
        {located.map((c) => {
          const kind = c.id === selectedId ? 'selected' : c.hasShowtimes ? 'open' : 'empty';
          return (
            <Marker key={c.id} position={[c.latitude, c.longitude]} icon={pin(kind, c.name)} zIndexOffset={kind === 'selected' ? 500 : 0}
              title={c.name} alt={c.name} eventHandlers={{ click: () => onSelect?.(c.id) }}>
              {renderPopup && <Popup>{renderPopup(c)}</Popup>}
            </Marker>
          );
        })}
      </MapContainer>
      {tilesDown && (
        <p className="absolute inset-x-3 top-3 z-[500] rounded-md border border-warn/40 bg-ink-950/90 px-3 py-2 text-xs text-warn" role="status">
          Không tải được nền bản đồ. Danh sách rạp và đặt vé vẫn hoạt động bình thường.
        </p>
      )}
    </div>
  );
}
