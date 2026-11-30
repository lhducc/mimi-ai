import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, ApiError, getToken, setToken, setUnauthorizedHandler } from './api';
import { beep, haversineKm } from './format';
import type { Job, Me, User } from './types';

type LatLng = [number, number];
const DEFAULT_POS: LatLng = [10.7721, 106.6578];
const POLL_MS = 4000;
const LOCATION_MS = 5000;
const SIM_KEY = 'shipper.sim';

interface Ctx {
  user: User | null;
  booting: boolean;
  me: Me | null;
  available: Job[];
  pollError: string | null;
  pos: LatLng | null;
  gpsSource: 'real' | 'sim' | null;
  sim: boolean;
  setSim: (v: boolean) => void;
  /** Đã đăng nhập nhưng không phải SHIPPER: hiện trang 403. */
  wrongRole: User | null;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  toggleOnline: (online: boolean) => Promise<void>;
}

const SessionCtx = createContext<Ctx | null>(null);
export const useSession = () => {
  const c = useContext(SessionCtx);
  if (!c) throw new Error('SessionProvider missing');
  return c;
};

function getRealPosition(): Promise<LatLng | null> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve([p.coords.latitude, p.coords.longitude]),
      () => resolve(null),
      { timeout: 4000, maximumAge: 4000 },
    );
  });
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(!!getToken());
  const [wrongRole, setWrongRole] = useState<User | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [available, setAvailable] = useState<Job[]>([]);
  const [pollError, setPollError] = useState<string | null>(null);
  const [pos, setPos] = useState<LatLng | null>(null);
  const [gpsSource, setGpsSource] = useState<'real' | 'sim' | null>(null);
  const [sim, setSimState] = useState(localStorage.getItem(SIM_KEY) === '1');
  const seen = useRef<Set<string> | null>(null);
  const posRef = useRef<LatLng | null>(null);
  const meRef = useRef<Me | null>(null);
  const simRef = useRef(sim);
  meRef.current = me;
  simRef.current = sim;

  const clear = useCallback(() => {
    setToken(null);
    setUser(null);
    setMe(null);
    setAvailable([]);
    seen.current = null;
    posRef.current = null;
    setPos(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clear);
  }, [clear]);

  // Khôi phục phiên khi mở lại app.
  useEffect(() => {
    if (!getToken()) return;
    api
      .authMe()
      .then((u) => (u.role === 'SHIPPER' ? setUser(u) : setWrongRole(u)))
      .catch((e) => {
        if (!(e instanceof ApiError) || e.status === 401) clear();
      })
      .finally(() => setBooting(false));
  }, [clear]);

  const refresh = useCallback(async () => {
    try {
      const m = await api.me();
      setMe(m);
      setPollError(null);
      if (m.shipper.online) {
        const jobs = await api.jobs('available');
        if (seen.current === null) seen.current = new Set(jobs.map((j) => j.order_id));
        else if (jobs.some((j) => !seen.current!.has(j.order_id))) beep();
        jobs.forEach((j) => seen.current!.add(j.order_id));
        setAvailable(jobs);
      } else {
        setAvailable([]);
        seen.current = null;
      }
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return;
      setPollError(e instanceof Error ? e.message : 'Lỗi không xác định');
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    void refresh();
    const t = setInterval(() => void refresh(), POLL_MS);
    return () => clearInterval(t);
  }, [user, refresh]);

  const online = me?.shipper.online ?? false;

  // Gửi vị trí mỗi 5 giây khi đang online.
  useEffect(() => {
    if (!user || !online) return;
    let stop = false;
    const tick = async () => {
      let p: LatLng | null = null;
      if (!simRef.current) {
        p = await getRealPosition();
        if (p) setGpsSource('real');
      }
      if (!p) {
        const cur =
          posRef.current ??
          (meRef.current?.shipper.latitude != null && meRef.current.shipper.longitude != null
            ? ([meRef.current.shipper.latitude, meRef.current.shipper.longitude] as LatLng)
            : DEFAULT_POS);
        const job = meRef.current?.active_jobs.find((j) => j.delivery.status === 'ASSIGNED' || j.delivery.status === 'PICKED_UP');
        let next: LatLng = [cur[0] + (Math.random() - 0.5) * 0.0004, cur[1] + (Math.random() - 0.5) * 0.0004];
        if (job) {
          const t = job.delivery.status === 'ASSIGNED' ? job.delivery.pickup : job.delivery.dropoff;
          const target: LatLng = [t.latitude, t.longitude];
          const d = haversineKm(cur, target);
          const stepKm = 0.25; // ~50 km/h trong 5s, đủ nhanh để demo
          next = d <= stepKm ? target : [cur[0] + (target[0] - cur[0]) * (stepKm / d), cur[1] + (target[1] - cur[1]) * (stepKm / d)];
        }
        p = next;
        setGpsSource('sim');
      }
      if (stop) return;
      posRef.current = p;
      setPos(p);
      api.sendLocation(p[0], p[1]).catch(() => {});
    };
    void tick();
    const t = setInterval(() => void tick(), LOCATION_MS);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [user, online]);

  const value: Ctx = {
    user,
    booting,
    wrongRole,
    me,
    available,
    pollError,
    pos,
    gpsSource,
    sim,
    setSim: (v) => {
      localStorage.setItem(SIM_KEY, v ? '1' : '0');
      setSimState(v);
    },
    logout: async () => {
      try {
        await api.logout();
      } catch {
        /* token có thể đã hết hạn */
      }
      clear();
      window.location.assign('/dang-nhap');
    },
    refresh,
    toggleOnline: async (o) => {
      const s = await api.setOnline(o);
      setMe((m) => (m ? { ...m, shipper: { ...m.shipper, ...s } } : m));
      if (!o) setAvailable([]);
      await refresh();
    },
  };
  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>;
}
