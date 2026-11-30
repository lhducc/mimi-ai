import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { addBaseMap } from '../mapBase';
import { MAX_ZOOM, MIN_ZOOM } from '../mapTiles';

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  kind: 'store' | 'shipper-online' | 'shipper-offline' | 'dropoff' | 'pin';
  label?: string;
  popup?: string;
}
export interface MapLine {
  id: string;
  points: [number, number][];
  color?: string;
  dashed?: boolean;
}

const ICONS: Record<MapMarker['kind'], { emoji: string; bg: string }> = {
  store: { emoji: '☕', bg: '#b3282d' },
  'shipper-online': { emoji: '🛵', bg: '#1f9d55' },
  'shipper-offline': { emoji: '🛵', bg: '#8a8582' },
  dropoff: { emoji: '🏠', bg: '#2563eb' },
  pin: { emoji: '📍', bg: '#b3282d' },
};

function icon(kind: MapMarker['kind']) {
  const i = ICONS[kind];
  return L.divIcon({
    className: 'hl-marker',
    html: `<div style="background:${i.bg}"><span>${i.emoji}</span></div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -14],
  });
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

interface Props {
  markers?: MapMarker[];
  lines?: MapLine[];
  center?: [number, number];
  zoom?: number;
  height?: number | string;
  fit?: boolean;
  /** Bật chế độ chọn vị trí: click hoặc kéo ghim */
  onPick?: (lat: number, lng: number) => void;
  testId?: string;
}

export function MapView({ markers = [], lines = [], center = [10.7769, 106.7009], zoom = 12, height = 420, fit = true, onPick, testId }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const fitted = useRef(false);
  const pickRef = useRef(onPick);
  pickRef.current = onPick;

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { center, zoom, scrollWheelZoom: true, minZoom: MIN_ZOOM, maxZoom: MAX_ZOOM });
    addBaseMap(m);
    layer.current = L.layerGroup().addTo(m);
    m.on('click', (e: L.LeafletMouseEvent) => pickRef.current?.(e.latlng.lat, e.latlng.lng));
    map.current = m;
    setTimeout(() => m.invalidateSize(), 150);
    return () => {
      m.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current, g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    const bounds: [number, number][] = [];
    for (const l of lines) {
      if (l.points.length < 2) continue;
      L.polyline(l.points, { color: l.color ?? '#b3282d', weight: 4, opacity: 0.8, dashArray: l.dashed ? '8 8' : undefined }).addTo(g);
      bounds.push(...l.points);
    }
    for (const mk of markers) {
      if (!Number.isFinite(mk.lat) || !Number.isFinite(mk.lng)) continue;
      const lm = L.marker([mk.lat, mk.lng], { icon: icon(mk.kind), draggable: !!onPick && mk.kind === 'pin', title: mk.label });
      if (mk.popup || mk.label) lm.bindPopup(mk.popup ?? esc(mk.label ?? ''));
      if (onPick && mk.kind === 'pin') lm.on('dragend', () => onPick(lm.getLatLng().lat, lm.getLatLng().lng));
      lm.addTo(g);
      bounds.push([mk.lat, mk.lng]);
    }
    if (bounds.length && (fit || !fitted.current)) {
      if (!fitted.current || fit) {
        if (bounds.length === 1) m.setView(bounds[0], Math.max(m.getZoom(), 15));
        else m.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
        fitted.current = true;
      }
    }
  }, [markers, lines, fit, onPick]);

  return <div ref={el} className="map" style={{ height }} data-testid={testId ?? 'map'} />;
}
