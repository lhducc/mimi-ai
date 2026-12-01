import { useSyncExternalStore } from 'react';
import { api } from '../api/client';

// ---------------------------------------------------------------- configuration (public, VITE_* only; no secrets)

const env = import.meta.env;
const num = (v: string | undefined, d: number, min: number, max: number) => {
  const n = Number(v);
  return v !== undefined && v !== '' && Number.isFinite(n) && n >= min && n <= max ? n : d;
};
const flag = (v: string | undefined, d: boolean) => (v === undefined || v === '' ? d : v === 'true');
const tileUrl = env.VITE_MAP_TILE_URL || '/api/geo/tiles/{z}/{x}/{y}.png'; // same-origin proxy (backend TileProxyController)

/** Validated map configuration. Problems are reported once in the console and the default is used. */
export const MAP_CONFIG = {
  enabled: flag(env.VITE_MAP_ENABLED, true) && /^(https:\/\/|\/).*\{z\}.+\{x\}.+\{y\}/.test(tileUrl),
  routingEnabled: flag(env.VITE_ROUTING_ENABLED, true),
  geocodingEnabled: (env.VITE_GEOCODING_PROVIDER ?? 'server') !== 'none',
  tileUrl,
  attribution: env.VITE_MAP_ATTRIBUTION
    || '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors · tiles <a href="https://www.openstreetmap.de/" target="_blank" rel="noopener">FOSSGIS / openstreetmap.de</a>',
  minZoom: num(env.VITE_MAP_MIN_ZOOM, 4, 0, 18),
  maxZoom: num(env.VITE_MAP_MAX_ZOOM, 19, 1, 22),
  /** Tile server is the public OSM one: demo only (usage policy), no heavy/production traffic. */
  isPublicDemoTiles: /tile\.openstreetmap\.org|tile.openstreetmap.fr/.test(tileUrl),
};
if (!/^(https:\/\/|\/)/.test(tileUrl) && env.VITE_MAP_ENABLED !== 'false') console.warn('[map] VITE_MAP_TILE_URL must be an https URL with {z}/{x}/{y}; map disabled');

export interface LatLng { lat: number; lng: number }
/** The user's chosen origin. source tells how it was obtained; accuracy only for GPS. */
export interface Origin extends LatLng { source: 'gps' | 'address' | 'map'; accuracy?: number; label?: string }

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
export const fmtDuration = (min: number) => (min < 60 ? `${Math.max(1, Math.round(min))} phút` : `${Math.floor(min / 60)} giờ ${Math.round(min % 60)} phút`);

// ---------------------------------------------------------------- origin store: memory only
// Never written to storage, URL, analytics or logs; cleared on reload.

export type GeoStatus = 'idle' | 'locating' | 'ok' | 'denied' | 'unavailable' | 'timeout' | 'unsupported' | 'insecure';
interface GeoState { status: GeoStatus; origin: Origin | null; picking: boolean }
let state: GeoState = { status: 'idle', origin: null, picking: false };
const listeners = new Set<() => void>();
const set = (s: Partial<GeoState>) => { state = { ...state, ...s }; listeners.forEach((l) => l()); };

export function useUserLocation() {
  const s = useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state, () => state);
  return { ...s, position: s.origin };
}

export const GEO_MESSAGE: Record<Exclude<GeoStatus, 'idle' | 'locating' | 'ok'>, string> = {
  denied: 'Bạn đã từ chối quyền vị trí. Bạn vẫn có thể nhập địa chỉ xuất phát hoặc chọn điểm trên bản đồ. Có thể bật lại quyền trong cài đặt trình duyệt.',
  unavailable: 'Không xác định được vị trí (dịch vụ định vị có thể đang tắt). Hãy nhập địa chỉ hoặc chọn điểm trên bản đồ.',
  timeout: 'Lấy vị trí quá lâu. Hãy thử lại, nhập địa chỉ hoặc chọn điểm trên bản đồ.',
  unsupported: 'Trình duyệt/thiết bị này không hỗ trợ định vị. Hãy nhập địa chỉ hoặc chọn điểm trên bản đồ.',
  insecure: 'Định vị chỉ hoạt động trên kết nối bảo mật (HTTPS). Hãy nhập địa chỉ hoặc chọn điểm trên bản đồ.',
};

/** Accuracy guidance: Wi-Fi / network positioning is often hundreds of metres to kilometres off. */
export function accuracyNote(o: Origin | null) {
  if (!o || o.source !== 'gps' || o.accuracy == null) return null;
  if (o.accuracy <= 100) return { level: 'high' as const, text: `Vị trí chính xác khoảng ±${Math.round(o.accuracy)} m.` };
  if (o.accuracy <= 1000) return { level: 'medium' as const, text: `Vị trí gần đúng (±${Math.round(o.accuracy)} m).` };
  return { level: 'low' as const, text: `Độ chính xác thấp (±${fmtKm(o.accuracy / 1000)}), có thể do định vị qua Wi-Fi/mạng. Nếu sai, hãy nhập địa chỉ hoặc chọn điểm trên bản đồ.` };
}

/** Asks the browser once (no watchPosition). Only call from a user action. */
export function requestUserLocation(timeoutMs = 10_000): Promise<Origin | null> {
  if (!('geolocation' in navigator)) { set({ status: 'unsupported' }); return Promise.resolve(null); }
  if (!window.isSecureContext) { set({ status: 'insecure' }); return Promise.resolve(null); }
  set({ status: 'locating' });
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const o: Origin = { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy, source: 'gps' };
        set({ status: 'ok', origin: o, picking: false });
        resolve(o);
      },
      (e) => { set({ status: e.code === e.PERMISSION_DENIED ? 'denied' : e.code === e.TIMEOUT ? 'timeout' : 'unavailable' }); resolve(null); },
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60_000 },
    );
  });
}

export function setOrigin(o: Origin) { set({ origin: o, status: 'ok', picking: false }); }
export function clearUserLocation() { set({ status: 'idle', origin: null, picking: false }); }
export function setPicking(p: boolean) { set({ picking: p }); }

// ---------------------------------------------------------------- geocoding / routing via our backend proxy
// The browser never calls third-party geo providers directly; coordinates travel in POST bodies.

export interface Place { label: string; name: string; detail: string; kind: string | null; lat: number; lng: number; osmRef: string | null }
export interface RouteStep { instruction: string; distanceM: number; durationS: number }
export interface Route { distanceKm: number; durationMin: number; coords: [number, number][]; steps: RouteStep[] }
export interface RouteResult { provider: string; profile: string; routes: Route[]; straightLineKm: number }
export interface Profile { id: 'car' | 'motorbike' | 'bike' | 'foot'; label: string; supported: boolean; reason: string | null }
export interface GeoConfig { geocodingEnabled: boolean; routingEnabled: boolean; geocodingProvider: string | null; routingProvider: string | null; profiles: Profile[]; routingNotice: string }

export const geoConfigQuery = { queryKey: ['geo-config'] as const, queryFn: ({ signal }: { signal: AbortSignal }) => api<GeoConfig>('/api/geo/config', { signal }), staleTime: 3_600_000 };

export const searchPlaces = (q: string, near: LatLng | null, signal?: AbortSignal) =>
  api<Place[]>('/api/geo/search', { method: 'POST', json: { q, limit: 6, near: near ? { lat: near.lat, lng: near.lng } : null }, signal });

export const reversePlace = (p: LatLng, signal?: AbortSignal) =>
  api<{ place: Place | null; approximate: boolean }>('/api/geo/reverse', { method: 'POST', json: { lat: p.lat, lng: p.lng }, signal });

export const fetchRoute = (from: LatLng, cinemaId: number, profile: string, signal?: AbortSignal) =>
  api<RouteResult>('/api/geo/route', { method: 'POST', json: { from: { lat: from.lat, lng: from.lng }, cinemaId, profile, alternatives: true }, signal });

/** External directions page on openstreetmap.org (opened only when the user clicks). */
export const osmDirectionsUrl = (to: LatLng, from?: LatLng | null, profile = 'car') =>
  `https://www.openstreetmap.org/directions?engine=fossgis_osrm_${profile === 'foot' ? 'foot' : profile === 'bike' ? 'bike' : 'car'}&route=${from ? `${from.lat.toFixed(5)},${from.lng.toFixed(5)}` : ''};${to.lat.toFixed(6)},${to.lng.toFixed(6)}`;

export const osmPlaceUrl = (p: LatLng) => `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=17/${p.lat}/${p.lng}`;
