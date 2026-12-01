import { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, duration } from '../api/client';
import MapView, { type MapMarker } from '../components/MapView';
import { Alert, Spinner } from '../components/Shared';
import PhonePrompt from '../customer/PhonePrompt';
import { useBooking } from '../customer/useBooking';
import { dateTimeVN, useLoad } from '../customer/util';

export default function Track() {
  const { code = '' } = useParams();
  const bk = useBooking(code);
  const b = bk.data;
  const track = useLoad(() => (b ? api.track(b.trip.id) : Promise.resolve(null)), [b?.trip.id]);

  // Cập nhật vị trí xe mỗi 10 giây.
  useEffect(() => {
    if (!b) return;
    const t = setInterval(() => void track.reload(true), 10000);
    return () => clearInterval(t);
  }, [b?.trip.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const tr = track.data;
  const markers = useMemo<MapMarker[]>(() => {
    const m: MapMarker[] = [];
    if (b?.pickup?.latitude) m.push({ id: 'pickup', lat: b.pickup.latitude, lng: b.pickup.longitude, kind: 'pick', label: `Điểm lên: ${b.pickup.name}` });
    if (b?.dropoff?.latitude) m.push({ id: 'dropoff', lat: b.dropoff.latitude, lng: b.dropoff.longitude, kind: 'dropoff', label: `Điểm xuống: ${b.dropoff.name}` });
    if (tr?.bus_position) m.push({ id: 'bus', lat: tr.bus_position.latitude, lng: tr.bus_position.longitude, kind: 'shipper', label: 'Xe của bạn' });
    return m;
  }, [b, tr]);
  const lines = useMemo(() => (tr?.route_polyline?.length ? [{ id: 'route', points: tr.route_polyline, color: '#f58220' }] : []), [tr?.route_polyline]);

  if (bk.loading) return <div className="container c-page"><Spinner /></div>;
  if (bk.error) return <div className="container c-page"><Alert>{bk.error}</Alert></div>;
  if (bk.needPhone) return <div className="container c-page"><PhonePrompt code={code} /></div>;
  if (!b) return null;

  return (
    <div className="container c-page">
      <p><Link to={`/ve/${code}`}>← Về vé {code}</Link></p>
      <h1>{b.trip.route.origin_city} → {b.trip.route.dest_city}</h1>
      {track.loading && !tr && <Spinner />}
      {track.error && <Alert>{track.error}</Alert>}
      {tr && (
        <div className="c-track">
          <section>
            <MapView
              className="map-tracking"
              markers={markers}
              lines={lines}
              fitKey={`${b.trip.id}-${tr.route_polyline.length}`}
              center={[16, 107]}
              zoom={6}
            />
            {!tr.bus_position && <p className="muted small">Xe chưa xuất bến nên chưa có vị trí.</p>}
          </section>
          <aside className="panel">
            <div className="row spread"><b>Trạng thái</b><span className="tag">{statusText(tr.status)}</span></div>
            <div className="c-progress" role="progressbar" aria-valuenow={tr.progress_percent} aria-valuemin={0} aria-valuemax={100}>
              <i style={{ width: `${tr.progress_percent}%` }} />
            </div>
            <p className="small">Đã đi {tr.progress_percent}% quãng đường{tr.eta_minutes > 0 && <> · Dự kiến đến sau <b>{duration(tr.eta_minutes)}</b></>}</p>
            {tr.next_stop && <p className="small">Điểm dừng tiếp theo: <b>{tr.next_stop.name}</b> (khoảng {duration(tr.next_stop.eta_minutes)})</p>}
            <ol className="c-steps">
              {tr.steps.map((s, i) => (
                <li key={i} className={s.done ? 'done' : ''}>
                  <b>{s.label}</b>
                  {s.at && <span className="muted small"> · {dateTimeVN(s.at)}</span>}
                </li>
              ))}
            </ol>
          </aside>
        </div>
      )}
    </div>
  );
}

const statusText = (s: string) =>
  ({ SCHEDULED: 'Chờ xuất bến', BOARDING: 'Đang đón khách', DEPARTED: 'Đang chạy', ARRIVED: 'Đã đến nơi', CANCELLED: 'Đã hủy' })[s] ?? s;
