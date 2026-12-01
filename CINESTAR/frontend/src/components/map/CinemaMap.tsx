import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import L from 'leaflet';
import 'leaflet.markercluster';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Circle, MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { hasCoords, MAP_CONFIG, type LatLng, type Origin, type Route } from '../../lib/geo';

export interface MapCinema {
  id: number; name: string; address: string; latitude?: number | null; longitude?: number | null;
  hasShowtimes: boolean; distanceKm?: number | null;
}
type Located = MapCinema & { latitude: number; longitude: number };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const pin = (kind: 'selected' | 'open' | 'empty') => L.divIcon({
  className: 'cinestar-pin-wrap',
  html: `<span class="cinestar-pin cinestar-pin--${kind}"><span></span></span>`,
  iconSize: kind === 'selected' ? [34, 44] : [28, 36],
  iconAnchor: kind === 'selected' ? [17, 42] : [14, 35],
});
const userIcon = (source: Origin['source']) => L.divIcon({
  className: '', html: `<span class="cinestar-user ${source === 'gps' ? '' : 'cinestar-user--manual'}" aria-hidden="true"></span>`, iconSize: [20, 20], iconAnchor: [10, 10],
});

/**
 * Cinemas in a marker-cluster layer: nearby cinemas merge into a numbered bubble; clicking it zooms in, and at
 * max zoom it spiderfies so every cinema stays clickable. Real coordinates are never moved.
 */
function ClusterLayer({ cinemas, selectedId, onSelect }: { cinemas: Located[]; selectedId?: number | null; onSelect?: (id: number) => void }) {
  const map = useMap();
  const group = useRef<L.MarkerClusterGroup | null>(null);
  const markers = useRef(new Map<number, L.Marker>());
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    const g = L.markerClusterGroup({
      showCoverageOnHover: false, spiderfyOnMaxZoom: true, zoomToBoundsOnClick: true, maxClusterRadius: 48,
      spiderfyDistanceMultiplier: 1.6,
      iconCreateFunction: (c) => L.divIcon({
        className: '', iconSize: [44, 44],
        html: `<span class="cinestar-cluster" role="img" aria-label="${c.getChildCount()} rạp, bấm để phóng to">${c.getChildCount()}</span>`,
      }),
    });
    group.current = g;
    map.addLayer(g);
    return () => { map.removeLayer(g); group.current = null; markers.current.clear(); };
  }, [map]);

  // Rebuild markers only when the set of cinemas really changes (a refetch returning equal data must not
  // detach markers the user is about to click).
  const setKey = cinemas.map((c) => `${c.id}:${c.latitude}:${c.longitude}:${c.hasShowtimes ? 1 : 0}`).join('|');
  useEffect(() => {
    const g = group.current;
    if (!g) return;
    g.clearLayers();
    markers.current.clear();
    const list = cinemas.map((c) => {
      const kind = c.id === selectedId ? 'selected' : c.hasShowtimes ? 'open' : 'empty';
      const m = L.marker([c.latitude, c.longitude], { icon: pin(kind), title: c.name, alt: c.name, keyboard: true, riseOnHover: true,
        zIndexOffset: kind === 'selected' ? 500 : 0 });
      m.on('click', () => onSelectRef.current?.(c.id));
      m.on('keypress', (e) => { if ((e as L.LeafletKeyboardEvent).originalEvent.key === 'Enter') onSelectRef.current?.(c.id); });
      markers.current.set(c.id, m);
      return m;
    });
    g.addLayers(list);
    list.forEach((m) => { const el = m.getElement(); if (el) el.setAttribute('aria-label', esc(m.options.title ?? '')); });
  }, [setKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    markers.current.forEach((m, id) => {
      const c = cinemas.find((x) => x.id === id);
      if (!c) return;
      m.setIcon(pin(id === selectedId ? 'selected' : c.hasShowtimes ? 'open' : 'empty'));
      m.setZIndexOffset(id === selectedId ? 500 : 0);
    });
    const sel = selectedId != null ? markers.current.get(selectedId) : undefined;
    if (sel && group.current) group.current.zoomToShowLayer(sel, () => {});   // opens its cluster / spiderfies it
  }, [selectedId, setKey]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** Fits the cinemas (and origin/route) when the set changes; external "fit all" / "my location" requests. */
function Viewport({ points, route, fitKey, command, bottomInset }: { points: LatLng[]; route: Route | null; fitKey: string; command: { kind: 'all' | 'origin'; n: number; to?: LatLng } | null; bottomInset: number }) {
  const pad = { paddingTopLeft: [48, 48] as L.PointTuple, paddingBottomRight: [48, 48 + bottomInset] as L.PointTuple };
  const map = useMap();
  const last = useRef('');
  const fit = () => {
    if (points.length === 1) map.setView([points[0].lat, points[0].lng], 15);
    else if (points.length > 1) map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number])), { ...pad, maxZoom: 14 });
  };
  useEffect(() => {
    // Measure first: the container may have been laid out after the map was created (lazy load, hidden tab).
    const t = setTimeout(() => {
      map.invalidateSize();
      if (route) { map.fitBounds(L.latLngBounds(route.coords), pad); return; }
      if (fitKey !== last.current) { last.current = fitKey; fit(); }
    }, 60);
    return () => clearTimeout(t);
  }, [fitKey, route, map]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!command) return;
    if (command.kind === 'all') fit();
    else if (command.to) map.setView([command.to.lat, command.to.lng], Math.max(map.getZoom(), 14));
  }, [command?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = map.getContainer();
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el);
    return () => ro.disconnect();
  }, [map]);
  return null;
}

function PickPoint({ active, onPick }: { active: boolean; onPick?: (p: LatLng) => void }) {
  const map = useMap();
  useEffect(() => { map.getContainer().classList.toggle('cinestar-picking', active); }, [active, map]);
  useMapEvents({ click: (e) => { if (active) onPick?.({ lat: e.latlng.lat, lng: e.latlng.lng }); } });
  return null;
}

export type MapCommand = { kind: 'all' | 'origin'; n: number; to?: LatLng } | null;

export default function CinemaMap({
  cinemas, selectedId, onSelect, origin, routes, activeRoute = 0, onRouteSelect, renderPopup, className = '', interactive = true,
  onTilesFailed, label = 'Bản đồ rạp chiếu phim', picking = false, onPick, command = null, overlay, cluster = true, bottomInset = 0,
}: {
  cinemas: MapCinema[]; selectedId?: number | null; onSelect?: (id: number) => void; origin?: Origin | null;
  routes?: Route[] | null; activeRoute?: number; onRouteSelect?: (i: number) => void;
  renderPopup?: (c: MapCinema) => ReactNode; className?: string; interactive?: boolean; onTilesFailed?: () => void; label?: string;
  picking?: boolean; onPick?: (p: LatLng) => void; command?: MapCommand; overlay?: ReactNode; cluster?: boolean;
  /** Pixels covered at the bottom (mobile bottom sheet): fitted content stays above it. */
  bottomInset?: number;
}) {
  const located = useMemo(() => cinemas.filter(hasCoords) as Located[], [cinemas]);
  const points = useMemo(() => [...located.map((c) => ({ lat: c.latitude, lng: c.longitude })), ...(origin ? [origin] : [])], [located, origin]);
  const sel = located.find((c) => c.id === selectedId);
  const [tilesDown, setTilesDown] = useState(false);
  const tileFails = useRef(0);
  const center: [number, number] = points[0] ? [points[0].lat, points[0].lng] : [16.0, 106.5]; // Viet Nam overview
  const route = routes?.[activeRoute] ?? null;

  if (!MAP_CONFIG.enabled) {
    return <div className={`grid place-items-center bg-ink-900 p-4 text-center text-sm text-white/60 ${className}`} role="status">Bản đồ đang tắt. Bạn vẫn có thể chọn rạp từ danh sách.</div>;
  }

  return (
    <div className={`relative isolate overflow-hidden ${className}`} role="region" aria-label={label} data-testid="cinema-map">
      <MapContainer center={center} zoom={points.length ? 12 : 5} minZoom={MAP_CONFIG.minZoom} maxZoom={MAP_CONFIG.maxZoom}
        scrollWheelZoom={interactive} dragging={interactive} zoomControl={interactive} doubleClickZoom={interactive} touchZoom={interactive}
        keyboard={interactive} attributionControl className="h-full w-full bg-ink-900">
        <TileLayer url={MAP_CONFIG.tileUrl} attribution={MAP_CONFIG.attribution} maxZoom={MAP_CONFIG.maxZoom} detectRetina
          eventHandlers={{
            tileerror: () => { if (++tileFails.current === 4) { setTilesDown(true); onTilesFailed?.(); } },
            tileload: () => { tileFails.current = 0; if (tilesDown) setTilesDown(false); },
          }} />
        <Viewport points={points} route={route} command={command} bottomInset={bottomInset}
          fitKey={located.map((c) => c.id).join(',') + (origin ? `|o${origin.lat.toFixed(3)},${origin.lng.toFixed(3)}` : '')} />
        <PickPoint active={picking} onPick={onPick} />
        {origin && <>
          {origin.source === 'gps' && origin.accuracy != null && (
            <Circle center={[origin.lat, origin.lng]} radius={Math.min(origin.accuracy, 20_000)} interactive={false}
              pathOptions={{ color: '#5b8cff', weight: 1, fillOpacity: 0.12 }} />
          )}
          <Marker position={[origin.lat, origin.lng]} icon={userIcon(origin.source)} zIndexOffset={1000} keyboard={false} interactive={false} />
        </>}
        {routes?.map((r, i) => i !== activeRoute && (
          <Polyline key={`alt-${i}`} positions={r.coords} pathOptions={{ color: '#9aa0c6', weight: 5, opacity: 0.7, dashArray: '6 8' }}
            eventHandlers={{ click: () => onRouteSelect?.(i) }} />
        ))}
        {route && <Polyline positions={route.coords} pathOptions={{ color: '#f6e04b', weight: 6, opacity: 0.95 }} interactive={false} />}
        {cluster ? <ClusterLayer cinemas={located} selectedId={selectedId} onSelect={onSelect} />
          : located.map((c) => <Marker key={c.id} position={[c.latitude, c.longitude]} icon={pin(c.id === selectedId ? 'selected' : 'open')} title={c.name} keyboard={false} />)}
        {sel && renderPopup && !picking && (
          <Popup position={[sel.latitude, sel.longitude]} offset={[0, -36]} autoPan closeButton={false} key={sel.id}>{renderPopup(sel)}</Popup>
        )}
      </MapContainer>
      {overlay}
      {tilesDown && (
        <p className="absolute inset-x-3 top-3 z-[500] rounded-md border border-warn/40 bg-ink-950/90 px-3 py-2 text-xs text-warn" role="status">
          Không tải được nền bản đồ. Danh sách rạp và đặt vé vẫn hoạt động bình thường.
        </p>
      )}
      {picking && (
        <p className="pointer-events-none absolute inset-x-3 top-3 z-[500] mx-auto max-w-sm rounded-md bg-signal px-3 py-2 text-center text-sm font-semibold text-signal-ink" role="status">
          Bấm lên bản đồ để chọn điểm xuất phát
        </p>
      )}
    </div>
  );
}
