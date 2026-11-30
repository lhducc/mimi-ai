import { useSyncExternalStore } from 'react';
import { PRESET_PLACES } from './geo';

/** Vị trí người dùng: xin `navigator.geolocation` một lần, lưu localStorage kèm thời gian, làm mới sau ~30 phút. */
export interface UserPos {
  lat: number;
  lng: number;
  ts: number;
  source: 'gps' | 'preset';
  label?: string;
}
export type LocStatus = 'idle' | 'asking' | 'ok' | 'denied' | 'unavailable';

const KEY = 'hl_user_pos';
const DENIED_KEY = 'hl_geo_denied';
export const POS_MAX_AGE_MS = 30 * 60 * 1000;

function read(): UserPos | null {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as UserPos | null;
    if (p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && Number.isFinite(p.ts)) return p;
  } catch {
    // dữ liệu hỏng: bỏ qua
  }
  return null;
}

interface State {
  pos: UserPos | null;
  status: LocStatus;
}
let state: State = { pos: read(), status: 'idle' };
const listeners = new Set<() => void>();
function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

export const LOCATION_MESSAGES: Record<LocStatus, string> = {
  idle: '',
  asking: 'Đang lấy vị trí của bạn…',
  ok: '',
  denied: 'Bạn đã từ chối chia sẻ vị trí. Hãy cho phép truy cập vị trí trong cài đặt trình duyệt hoặc chọn một địa điểm mẫu bên dưới.',
  unavailable: 'Không lấy được vị trí của bạn. Hãy chọn một địa điểm mẫu bên dưới.',
};

function save(pos: UserPos) {
  localStorage.setItem(KEY, JSON.stringify(pos));
  set({ pos, status: 'ok' });
}

let inflight = false;
/** Xin vị trí. `force` = người dùng bấm nút (bỏ qua cache và cờ đã từ chối). Không bao giờ chặn UI. */
export function requestLocation(force = false): void {
  if (inflight) return;
  const cur = state.pos;
  if (!force) {
    if (cur && Date.now() - cur.ts < POS_MAX_AGE_MS) return;
    if (sessionStorage.getItem(DENIED_KEY)) return set({ status: 'denied' });
  }
  if (!navigator.geolocation) return set({ status: 'unavailable' });
  inflight = true;
  set({ status: 'asking' });
  navigator.geolocation.getCurrentPosition(
    (p) => {
      inflight = false;
      sessionStorage.removeItem(DENIED_KEY);
      save({ lat: p.coords.latitude, lng: p.coords.longitude, ts: Date.now(), source: 'gps' });
    },
    (err) => {
      inflight = false;
      const denied = err.code === 1;
      if (denied) sessionStorage.setItem(DENIED_KEY, '1');
      set({ status: denied ? 'denied' : 'unavailable' });
    },
    { enableHighAccuracy: false, timeout: 8000, maximumAge: 5 * 60 * 1000 },
  );
}

/** Chọn địa điểm mẫu làm vị trí (dự phòng khi không có GPS). */
export function choosePreset(index: number): void {
  const p = PRESET_PLACES[index];
  if (p) save({ lat: p.latitude, lng: p.longitude, ts: Date.now(), source: 'preset', label: p.label });
}

export function useUserLocation() {
  const s = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
  return { pos: s.pos, status: s.status, message: LOCATION_MESSAGES[s.status] };
}
