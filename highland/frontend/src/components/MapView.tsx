import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { addBaseMap } from '../mapBase';
import { MAX_ZOOM, MIN_ZOOM } from '../mapTiles';

export type MarkerKind = 'store' | 'dropoff' | 'shipper' | 'pick' | 'me';

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  kind: MarkerKind;
  label?: string;
  onClick?: () => void;
}

export interface MapLine {
  id: string;
  points: [number, number][];
  dashed?: boolean;
  color?: string;
}

interface Props {
  markers?: MapMarker[];
  lines?: MapLine[];
  center?: [number, number];
  zoom?: number;
  /** Tự canh khung để thấy mọi marker (chỉ khi `fitKey` đổi). */
  fitKey?: string;
  /** Bấm lên bản đồ để chọn vị trí. */
  onPick?: (lat: number, lng: number) => void;
  focus?: [number, number] | null;
  className?: string;
  testId?: string;
}

const ICON: Record<MarkerKind, string> = { store: '☕', dropoff: '🏠', shipper: '🛵', pick: '📍', me: '' };

/** Ghim giọt nước bị quay 45°, nên ruột phải quay ngược lại cho chữ đứng thẳng. */
function makeIcon(kind: MarkerKind) {
  const drop = kind !== 'me' && kind !== 'shipper';
  return L.divIcon({
    className: 'map-pin-wrap',
    html: `<div class="map-pin map-pin-${kind}"><span class="map-pin-glyph">${ICON[kind]}</span></div>`,
    iconSize: [32, 32],
    // Ghim giọt nước chỉ xuống đúng điểm; ghim tròn thì tâm trùng điểm.
    iconAnchor: drop ? [16, 32] : [16, 16],
  });
}

export const HCMC: [number, number] = [10.7769, 106.7009];

/** Bản đồ Leaflet. Nguồn ảnh bản đồ khai báo ở src/mapTiles.ts. */
export default function MapView({ markers = [], lines = [], center = HCMC, zoom = 13, fitKey, onPick, focus, className, testId }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markerLayer = useRef(new Map<string, L.Marker>());
  const lineLayer = useRef(new Map<string, L.Polyline>());
  const pickRef = useRef(onPick);
  pickRef.current = onPick;

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { scrollWheelZoom: false, minZoom: MIN_ZOOM, maxZoom: MAX_ZOOM }).setView(center, zoom);
    addBaseMap(m);
    m.on('click', (e: L.LeafletMouseEvent) => pickRef.current?.(e.latlng.lat, e.latlng.lng));
    map.current = m;
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(el.current);
    const markersRef = markerLayer.current;
    const linesRef = lineLayer.current;
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
      markersRef.clear();
      linesRef.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const seen = new Set<string>();
    for (const mk of markers) {
      seen.add(mk.id);
      const existing = markerLayer.current.get(mk.id);
      if (existing) {
        existing.setLatLng([mk.lat, mk.lng]);
        existing.setIcon(makeIcon(mk.kind));
      } else {
        const created = L.marker([mk.lat, mk.lng], { icon: makeIcon(mk.kind), title: mk.label }).addTo(m);
        markerLayer.current.set(mk.id, created);
      }
      const layer = markerLayer.current.get(mk.id)!;
      layer.off('click');
      if (mk.label) layer.bindPopup(mk.label);
      else layer.unbindPopup();
      if (mk.onClick) layer.on('click', mk.onClick);
    }
    for (const [id, layer] of markerLayer.current) {
      if (!seen.has(id)) {
        layer.remove();
        markerLayer.current.delete(id);
      }
    }
  }, [markers]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const seen = new Set<string>();
    for (const ln of lines) {
      // Vẽ hai lớp cho mỗi đường: viền trắng dày bên dưới, nét màu bên trên.
      // Đây là cách bản đồ chuyên nghiệp làm, nét đường nổi rõ trên nền nhạt.
      const casingId = `${ln.id}::casing`;
      seen.add(ln.id);
      seen.add(casingId);

      const casing = { color: '#ffffff', weight: 9, opacity: 0.9, lineCap: 'round' as const, lineJoin: 'round' as const };
      const stroke = {
        color: ln.color ?? '#be2631',
        weight: 5,
        opacity: 1,
        lineCap: 'round' as const,
        lineJoin: 'round' as const,
        dashArray: ln.dashed ? '2 10' : undefined,
      };

      for (const [id, opts] of [[casingId, casing], [ln.id, stroke]] as const) {
        const existing = lineLayer.current.get(id);
        if (existing) {
          existing.setLatLngs(ln.points);
          existing.setStyle(opts);
        } else {
          lineLayer.current.set(id, L.polyline(ln.points, opts).addTo(m));
        }
      }
    }
    for (const [id, layer] of lineLayer.current) {
      if (!seen.has(id)) {
        layer.remove();
        lineLayer.current.delete(id);
      }
    }
  }, [lines]);

  // Canh khung một lần mỗi `fitKey` để marker shipper di chuyển không làm bản đồ giật.
  useEffect(() => {
    const m = map.current;
    if (!m || fitKey == null) return;
    const pts: [number, number][] = [...markers.map((x) => [x.lat, x.lng] as [number, number]), ...lines.flatMap((l) => l.points)];
    const timer = setTimeout(() => {
      m.invalidateSize();
      if (pts.length > 1) m.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 16 });
      else if (pts.length === 1) m.setView(pts[0], 15);
    }, 150);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  useEffect(() => {
    if (focus && map.current) map.current.flyTo(focus, 15, { duration: 0.6 });
  }, [focus]);

  return <div ref={el} className={'map-view ' + (className ?? '')} data-testid={testId} />;
}

