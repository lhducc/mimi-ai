import { useEffect, useMemo, useRef, useState } from 'react';
import { api, hhmm } from '../api/client';
import type { TripTrack } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import MapView, { type MapLine, type MapMarker } from '../components/MapView';
import { Alert, DemoBanner, Empty, Spinner } from '../components/Shared';
import { errMsg, listOf, pick, raw, routeName, StatusTag, useLoad } from '../admin/lib';

type O = Record<string, any>;

/** Gửi vị trí mỗi 10 giây khi chuyến DEPARTED. GPS thật, bị từ chối thì mô phỏng dọc đường. */
function useGps(tripId: string, active: boolean, polyline: [number, number][]) {
  const [info, setInfo] = useState('');
  const idx = useRef(0);
  const poly = useRef(polyline);
  poly.current = polyline;

  useEffect(() => {
    if (!active || !tripId) {
      setInfo('');
      return;
    }
    const post = async (lat: number, lng: number, sim: boolean) => {
      try {
        await raw(`/driver/trips/${tripId}/location`, 'POST', { latitude: lat, longitude: lng });
        setInfo(`${sim ? 'Giả lập' : 'GPS thật'} · đã gửi lúc ${new Date().toLocaleTimeString('vi-VN')}`);
      } catch (e) {
        setInfo(`Gửi vị trí lỗi: ${errMsg(e)}`);
      }
    };
    const simulate = () => {
      const p = poly.current;
      if (!p.length) return setInfo('Chưa có GPS và chưa có đường đi để giả lập.');
      const step = Math.max(1, Math.floor(p.length / 60));
      idx.current = Math.min(idx.current + step, p.length - 1);
      void post(p[idx.current][0], p[idx.current][1], true);
    };
    const send = () => {
      if (!navigator.geolocation) return simulate();
      navigator.geolocation.getCurrentPosition(
        (pos) => void post(pos.coords.latitude, pos.coords.longitude, false),
        simulate,
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 5000 },
      );
    };
    send();
    const t = setInterval(send, 10000);
    return () => clearInterval(t);
  }, [tripId, active]);

  return info;
}

function Current({ trip, reload }: { trip: O; reload: () => void }) {
  const id = trip.id as string;
  const [track, setTrack] = useState<TripTrack | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const manifest = useLoad(() => raw<unknown>(`/driver/trips/${id}/manifest`), [id]);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    let live = true;
    api
      .track(id)
      .then((t) => live && setTrack(t))
      .catch(() => live && setTrack(null));
    return () => {
      live = false;
    };
  }, [id, trip.status]);

  const poly = track?.route_polyline ?? [];
  const gps = useGps(id, trip.status === 'DEPARTED', poly);

  const lines = useMemo<MapLine[]>(() => (poly.length ? [{ id: 'route', points: poly, color: '#003d7a' }] : []), [poly]);
  const markers = useMemo<MapMarker[]>(() => {
    const m: MapMarker[] = [];
    if (poly.length) {
      m.push({ id: 'a', lat: poly[0][0], lng: poly[0][1], kind: 'pick', label: 'Điểm xuất phát' });
      m.push({ id: 'b', lat: poly[poly.length - 1][0], lng: poly[poly.length - 1][1], kind: 'dropoff', label: 'Điểm đến' });
    }
    const p = track?.bus_position;
    if (p) m.push({ id: 'bus', lat: p.latitude, lng: p.longitude, kind: 'shipper', label: 'Xe của bạn' });
    return m;
  }, [poly, track]);

  const setStatus = async (s: string) => {
    setBusy(true);
    setErr('');
    try {
      await raw(`/driver/trips/${id}/status`, 'POST', { status: s });
      reload();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const board = async (code: string) => {
    setErr('');
    setMsg('');
    try {
      await raw(`/driver/trips/${id}/board`, 'POST', { code });
      setMsg(`Đã điểm danh đơn ${code}.`);
      manifest.reload();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const rows = listOf<O>(manifest.data, 'passengers', 'manifest');
  const boarded = (r: O) => r.boarded ?? (r.boarded_at != null || r.status === 'BOARDED');

  return (
    <div className="d-cur">
      <section className="panel">
        <div className="row spread">
          <h2>{routeName(trip)}</h2>
          <StatusTag s={trip.status} />
        </div>
        <div className="d-time">{trip.depart_local ?? hhmm(trip.depart_at)}</div>
        <div className="muted">
          {trip.bus?.plate ?? trip.plate ?? ''} · Đã bán <b>{pick(trip, 'seats_sold', 'sold') ?? '—'}</b>
          {trip.seats_total != null && <> / {trip.seats_total} chỗ</>}
        </div>
        <div className="d-status">
          {(['BOARDING', 'DEPARTED', 'ARRIVED'] as const).map((s) => (
            <button key={s} className={'btn d-btn ' + (trip.status === s ? 'primary' : 'navy')} disabled={busy || trip.status === s} onClick={() => setStatus(s)}>
              {{ BOARDING: 'Bắt đầu cho khách lên xe', DEPARTED: 'Xuất bến', ARRIVED: 'Đã đến nơi' }[s]}
            </button>
          ))}
        </div>
        {trip.status === 'DEPARTED' && <p className="small ok-text">📡 {gps || 'Đang lấy vị trí…'}</p>}
        {err && <Alert>{err}</Alert>}
        {msg && <Alert kind="success">{msg}</Alert>}
      </section>

      <section className="panel">
        <h3>Đường đi</h3>
        <MapView markers={markers} lines={lines} fitKey={`${id}-${poly.length}`} className="map-tracking" testId="driver-map" />
        {track && (
          <p className="muted small">
            Tiến độ {track.progress_percent}% · còn khoảng {track.eta_minutes} phút
            {track.next_stop ? ` · điểm tới: ${track.next_stop.name}` : ''}
          </p>
        )}
      </section>

      <section className="panel">
        <h3>Danh sách khách</h3>
        {manifest.loading && !manifest.data ? (
          <Spinner />
        ) : rows.length === 0 ? (
          <Empty>{manifest.error || 'Chưa có khách.'}</Empty>
        ) : (
          <ul className="pax">
            {rows.map((r, i) => {
              const code = r.booking_code ?? r.code;
              return (
                <li key={`${r.seat ?? r.seat_code}-${i}`} className={boarded(r) ? 'in' : ''}>
                  <div>
                    <b className="seat-tag">{r.seat ?? r.seat_code}</b> {r.name ?? r.passenger_name}
                    <div className="muted small">{r.phone ?? r.passenger_phone}</div>
                  </div>
                  {boarded(r) ? (
                    <span className="tag ok">Đã lên xe</span>
                  ) : (
                    <button className="btn primary d-btn-sm" disabled={!code} onClick={() => board(code)}>
                      Lên xe
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function TaixeApp() {
  const { user, logout } = useAuth();
  const [sel, setSel] = useState('');
  const trips = useLoad(async () => listOf<O>(await raw<unknown>('/driver/trips/today'), 'trips'));
  const list = trips.data ?? [];

  useEffect(() => {
    if (!sel && list.length) setSel((list.find((t) => t.status !== 'ARRIVED' && t.status !== 'CANCELLED') ?? list[0]).id);
  }, [list, sel]);

  const cur = list.find((t) => t.id === sel);
  return (
    <div className="taixe">
      <DemoBanner />
      <header className="d-head">
        <strong>FUTA · Tài xế</strong>
        <div className="row">
          <span className="small">{user?.name}</span>
          <button
            className="btn small"
            onClick={async () => {
              await logout();
              window.location.href = '/dang-nhap';
            }}
          >
            Thoát
          </button>
        </div>
      </header>
      <main className="d-main">
        <h2>Chuyến hôm nay</h2>
        {trips.error && <Alert>{trips.error}</Alert>}
        {trips.loading && !trips.data ? (
          <Spinner />
        ) : list.length === 0 ? (
          <Empty>Hôm nay bạn không có chuyến nào.</Empty>
        ) : (
          <div className="d-trips">
            {list.map((t) => (
              <button key={t.id} className={'d-trip' + (t.id === sel ? ' on' : '')} onClick={() => setSel(t.id)}>
                <b>{t.depart_local ?? hhmm(t.depart_at)}</b>
                <span>{routeName(t)}</span>
                <StatusTag s={t.status} />
              </button>
            ))}
          </div>
        )}
        {cur && <Current key={cur.id} trip={cur} reload={trips.reload} />}
      </main>
    </div>
  );
}
