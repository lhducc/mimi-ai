import { useSyncExternalStore } from 'react';

/**
 * Map/routing providers. Public OpenStreetMap tiles and the public OSRM demo server are for development/demo only;
 * production must point these at its own or a commercial provider (see docs/CINEMA_LOCATION_API.md).
 */
export const MAP_CONFIG = {
  tileUrl: import.meta.env.VITE_MAP_TILE_URL ?? '/api/geo/tiles/{z}/{x}/{y}.png',
  attribution: import.meta.env.VITE_MAP_ATTRIBUTION
    ?? '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors · tiles <a href="https://www.openstreetmap.de/" target="_blank" rel="noopener">FOSSGIS / openstreetmap.de</a>',
  osrmUrl: (import.meta.env.VITE_OSRM_URL ?? 'https://router.project-osrm.org').replace(/\/$/, ''),
  routingName: import.meta.env.VITE_OSRM_NAME ?? 'OSRM (máy chủ demo)',
};

export interface LatLng { lat: number; lng: number }
export interface UserPosition extends LatLng { accuracy: number }

export const hasCoords = (c: { latitude?: number | null; longitude?: number | null }): c is { latitude: number; longitude: number } =>
  typeof c.latitude === 'number' && typeof c.longitude === 'number';

/** Straight-line (great-circle) distance in km. Not a travel distance. */
export function haversineKm(a: LatLng, b: LatLng) {
  const R = 6371.0088, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export const fmtKm = (km: number) => (km < 1 ? `${Math.round(km * 1000)} m` : `${km < 10 ? km.toFixed(1) : Math.round(km)} km`);
export const fmtDuration = (min: number) => (min < 60 ? `${Math.round(min)} phút` : `${Math.floor(min / 60)} giờ ${Math.round(min % 60)} phút`);

// ---------------------------------------------------------------- user position: memory only
// Never written to storage, URL, analytics or our backend logs; cleared on reload.

export type GeoStatus = 'idle' | 'locating' | 'ok' | 'denied' | 'unavailable' | 'timeout' | 'unsupported' | 'insecure';
interface GeoState { status: GeoStatus; position: UserPosition | null }
let state: GeoState = { status: 'idle', position: null };
const listeners = new Set<() => void>();
const set = (s: GeoState) => { state = s; listeners.forEach((l) => l()); };

export function useUserLocation() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state, () => state);
}

export const GEO_MESSAGE: Record<Exclude<GeoStatus, 'idle' | 'locating' | 'ok'>, string> = {
  denied: 'Bạn đã từ chối quyền truy cập vị trí. Hãy tìm theo tên, địa chỉ hoặc chọn thành phố. Có thể bật lại quyền trong cài đặt trình duyệt.',
  unavailable: 'Không xác định được vị trí (dịch vụ định vị có thể đang tắt). Hãy tìm theo tên hoặc thành phố.',
  timeout: 'Lấy vị trí quá lâu. Hãy thử lại hoặc tìm theo tên, thành phố.',
  unsupported: 'Trình duyệt này không hỗ trợ định vị. Hãy tìm theo tên hoặc thành phố.',
  insecure: 'Định vị chỉ hoạt động trên kết nối bảo mật (HTTPS). Hãy tìm theo tên hoặc thành phố.',
};

/** Asks the browser once (no watchPosition). Only call from a user action. */
export function requestUserLocation(timeoutMs = 10_000): Promise<UserPosition | null> {
  if (!('geolocation' in navigator)) { set({ status: 'unsupported', position: null }); return Promise.resolve(null); }
  if (!window.isSecureContext) { set({ status: 'insecure', position: null }); return Promise.resolve(null); }
  set({ status: 'locating', position: state.position });
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const pos = { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy };
        set({ status: 'ok', position: pos });
        resolve(pos);
      },
      (e) => {
        set({ status: e.code === e.PERMISSION_DENIED ? 'denied' : e.code === e.TIMEOUT ? 'timeout' : 'unavailable', position: null });
        resolve(null);
      },
      { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 60_000 },
    );
  });
}

export function clearUserLocation() { set({ status: 'idle', position: null }); }

// ---------------------------------------------------------------- routing (OSRM)

export interface Route { distanceKm: number; durationMin: number; coords: [number, number][]; provider: string }

/** Real road route (car profile, the only profile the public OSRM server offers). Sends both points to the provider. */
export async function fetchRoute(from: LatLng, to: LatLng, signal?: AbortSignal): Promise<Route> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 12_000);
  signal?.addEventListener('abort', () => ctl.abort());
  try {
    const url = `${MAP_CONFIG.osrmUrl}/route/v1/driving/${from.lng.toFixed(6)},${from.lat.toFixed(6)};${to.lng.toFixed(6)},${to.lat.toFixed(6)}?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!res.ok) throw new Error(`routing ${res.status}`);
    const data = await res.json();
    const r = data.routes?.[0];
    if (data.code !== 'Ok' || !r) throw new Error(data.code ?? 'NoRoute');
    return {
      distanceKm: r.distance / 1000, durationMin: r.duration / 60, provider: MAP_CONFIG.routingName,
      coords: (r.geometry.coordinates as [number, number][]).map(([lng, lat]) => [lat, lng]),
    };
  } finally { clearTimeout(timer); }
}

/** External directions page on openstreetmap.org (opened only when the user clicks). */
export const osmDirectionsUrl = (to: LatLng, from?: LatLng | null) =>
  `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${from ? `${from.lat.toFixed(5)},${from.lng.toFixed(5)}` : ''};${to.lat.toFixed(6)},${to.lng.toFixed(6)}`;

export const osmPlaceUrl = (p: LatLng) => `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=17/${p.lat}/${p.lng}`;
