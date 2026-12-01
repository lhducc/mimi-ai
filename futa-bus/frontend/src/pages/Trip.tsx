import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, money } from '../api/client';
import type { Quote, SeatHold } from '../api/types';
import { ApiError } from '../api/client';
import Icon from '../components/CustomerIcons';
import { Alert, Spinner, useCountdown } from '../components/Shared';
import BusInfoSheet, { OperatorLogo, Stars } from '../customer/BusInfoSheet';
import { dateMomo, durationMomo, isoDay, type DetailTrip, type Stop } from '../customer/extra';
import StopSheet from '../customer/StopSheet';
import SeatMap, { MAX_SEATS } from '../customer/SeatMap';
import { getCheckout, getHold, setCheckout, setHold } from '../customer/store';
import { apiMsg, issueMsg, useLoad } from '../customer/util';

export default function Trip() {
  const { tripId = '' } = useParams();
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const retId = sp.get('ret') ?? undefined;
  const isReturnLeg = sp.get('leg') === 'return';

  const trip = useLoad<DetailTrip>(() => api.trip(tripId) as Promise<DetailTrip>, [tripId]);
  const t = trip.data;
  const [sheet, setSheet] = useState<null | 'info' | 'pick' | 'drop'>(null);

  const [selected, setSelected] = useState<string[]>([]);
  const [hold, setHoldState] = useState<SeatHold | null>(null);
  const [msg, setMsg] = useState<{ kind: 'error' | 'info'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [pickup, setPickup] = useState<string>();
  const [dropoff, setDropoff] = useState<string>();
  const [quote, setQuote] = useState<Quote | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const holdRef = useRef<SeatHold | null>(null);
  holdRef.current = hold;

  const cd = useCountdown(hold?.expires_at);

  // Khôi phục chỗ đang giữ khi quay lại trang, và chọn sẵn điểm lên/xuống đầu tiên.
  useEffect(() => {
    if (!t) return;
    const stored = getHold(tripId);
    if (stored && !holdRef.current) {
      const h: SeatHold = { ...stored, ttl_seconds: 0 };
      setHoldState(h);
      setSelected(stored.seats);
    }
    const saved = getCheckout();
    setPickup((p) => p ?? (saved?.trip_id === tripId ? saved.pickup_id : undefined) ?? t.pickup_points[0]?.station_id);
    setDropoff((d) => d ?? (saved?.trip_id === tripId ? saved.dropoff_id : undefined) ?? t.dropoff_points[0]?.station_id);
  }, [t, tripId]);

  const clearAll = useCallback(
    (text?: string) => {
      setSelected([]);
      setHoldState(null);
      setQuote(null);
      setHold(tripId, null);
      if (text) setMsg({ kind: 'error', text });
      void trip.reload(true);
    },
    [tripId, trip],
  );

  // Hết giờ giữ chỗ: nhả chỗ, xóa lựa chọn, báo khách.
  useEffect(() => {
    if (hold && cd.expired) {
      void api.releaseHold(tripId, hold.hold_token).catch(() => undefined);
      clearAll('Hết thời gian giữ chỗ (HOLD_EXPIRED). Chỗ đã được nhả, chọn lại giúp mình.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cd.expired, hold?.hold_token]);

  // Giá lấy từ báo giá của server, không cộng trên trình duyệt.
  useEffect(() => {
    if (!hold || selected.length === 0) {
      setQuote(null);
      return;
    }
    let live = true;
    api
      .quote({ trip_id: tripId, seats: selected, pickup_station_id: pickup, dropoff_station_id: dropoff })
      .then((q) => live && setQuote(q))
      .catch(() => live && setQuote(null));
    return () => {
      live = false;
    };
  }, [hold?.hold_token, selected.join(','), pickup, dropoff, tripId]); // eslint-disable-line react-hooks/exhaustive-deps

  function toggle(code: string) {
    setMsg(null);
    const prev = selected;
    const next = prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code];
    if (next.length > MAX_SEATS) return setMsg({ kind: 'error', text: apiMsg(new ApiError(400, 'TOO_MANY_SEATS', '')) });
    setSelected(next);
    setBusy(true);
    queue.current = queue.current.then(async () => {
      try {
        const cur = holdRef.current;
        if (next.length === 0) {
          if (cur) await api.releaseHold(tripId, cur.hold_token).catch(() => undefined);
          setHoldState(null);
          setHold(tripId, null);
          return;
        }
        let h: SeatHold;
        try {
          h = await api.holdSeats(tripId, next, cur?.hold_token);
        } catch (e) {
          if (e instanceof ApiError && e.code === 'HOLD_EXPIRED' && cur) h = await api.holdSeats(tripId, next);
          else throw e;
        }
        holdRef.current = h;
        setHoldState(h);
        setHold(tripId, h);
        setSelected(h.seats);
      } catch (e) {
        setSelected(prev);
        setMsg({ kind: 'error', text: apiMsg(e) });
        void trip.reload(true);
      } finally {
        setBusy(false);
      }
    });
  }

  function release() {
    if (hold) void api.releaseHold(tripId, hold.hold_token).catch(() => undefined);
    clearAll();
  }

  function next() {
    if (!hold || !t) return;
    const prev = getCheckout();
    if (isReturnLeg && prev) {
      setCheckout({ ...prev, ret_trip_id: tripId });
      nav('/thanh-toan-ve');
      return;
    }
    setCheckout({ trip_id: tripId, pickup_id: pickup, dropoff_id: dropoff, ret_trip_id: retId });
    nav(retId ? `/chuyen/${retId}?leg=return` : '/thanh-toan-ve');
  }

  if (trip.loading && !t) return <div className="container c-page"><Spinner label="Đang tải chuyến…" /></div>;
  if (trip.error && !t) return <div className="container c-page"><Alert>{trip.error}</Alert><Link to="/tim-chuyen">Quay lại tìm chuyến</Link></div>;
  if (!t) return null;

  const closed = t.status === 'DEPARTED' || t.status === 'ARRIVED' || t.status === 'CANCELLED';
  const errors = quote?.issues.filter((i) => i.severity === 'ERROR') ?? [];
  const pickups = t.pickup_points as Stop[];
  const dropoffs = t.dropoff_points as Stop[];
  const pk = pickups.find((p) => p.station_id === pickup);
  const dr = dropoffs.find((p) => p.station_id === dropoff);
  const opName = t.operator?.name ?? 'Phương Trang';
  const rating = t.operator?.rating ?? t.rating;
  const typeName = t.bus_type.name.toLowerCase();
  const kindLabel = typeName.includes('giường') ? 'Giường nằm' : typeName.includes('limousine') ? 'Limousine' : 'Ghế ngồi';

  return (
    <div className="container c-page c-trip-page">
      <div className="c-trip-head panel">
        <div className="grow">
          {isReturnLeg && <span className="tag warn">Chuyến về</span>}
          <h1>
            {t.route.origin_city} → {t.route.dest_city}
          </h1>
          <p>
            <b>{t.depart_local}</b> → <b>{t.arrive_local}</b> · {dateMomo(isoDay(t.depart_at))} · {durationMomo(t.duration_minutes)}
          </p>
          <p className="small muted">{t.bus_type.name} · Biển số {t.bus?.plate}</p>
        </div>
      </div>

      <div className="c-op-bar panel">
        <OperatorLogo op={t.operator} />
        <div className="grow">
          <b>{opName}</b>
          <div className="small">{rating ? <Stars n={rating} /> : null}</div>
        </div>
        <button type="button" className="c-linkbtn strong" onClick={() => setSheet('info')} data-testid="open-businfo">
          <Icon name="info" size={16} /> Thông tin xe
        </button>
      </div>

      <div className="c-pickers">
        <button type="button" className="c-picker" onClick={() => setSheet('pick')} data-testid="pick-btn">
          <span className="c-loc-label">Chọn điểm đón</span>
          <b>{pk ? `${pk.time_local} · ${pk.name}` : '--'}</b>
          <Icon name="chevron" size={18} />
        </button>
        <button type="button" className="c-picker" onClick={() => setSheet('drop')} data-testid="drop-btn">
          <span className="c-loc-label">Chọn điểm trả</span>
          <b>{dr ? `${dr.time_local} · ${dr.name}` : '--'}</b>
          <Icon name="chevron" size={18} />
        </button>
      </div>

      {closed && <Alert>{t.status === 'CANCELLED' ? 'Chuyến này đã bị hủy.' : 'Chuyến này đã xuất bến.'}</Alert>}

      <section className="panel c-seat-panel">
        <div className="row spread wrap-row">
          <h2>Chọn chỗ</h2>
          {hold && (
            <div className={'c-hold' + (cd.seconds <= 60 ? ' urgent' : '')} role="timer" aria-live="off" data-testid="hold-countdown">
              ⏱ Giữ chỗ còn <b>{cd.label}</b>
            </div>
          )}
        </div>
        <p className="muted small">Chọn tối đa {MAX_SEATS} chỗ. Chỗ được giữ cho bạn 10 phút.</p>
        {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
        {!closed && <SeatMap decks={t.decks} selected={selected} onToggle={toggle} busy={busy} kindLabel={kindLabel} />}
      </section>

      <section className="panel c-section-sm">
        <h3>Chính sách</h3>
        <ul className="c-policy">
          <li><b>Hủy vé:</b> {t.policy.cancel}</li>
          <li><b>Hành lý:</b> {t.policy.baggage}</li>
          <li><b>Trẻ em:</b> {t.policy.child}</li>
        </ul>
      </section>

      {errors.map((i) => (
        <Alert key={i.code}>{issueMsg(i.code, i.message)}</Alert>
      ))}

      {/* Thanh cố định dưới cùng */}
      <div className="c-bottom-bar" data-testid="trip-bar">
        <div className="c-bar-info">
          {selected.length === 0 ? (
            <b className="muted">Chưa chọn ghế</b>
          ) : (
            <>
              <b className="c-bar-seats">{selected.join(', ')}</b>
              <span className="small">
                {hold && <>⏱ {cd.label}</>}
              </span>
            </>
          )}
        </div>
        <div className="c-bar-total">
          <span className="small muted">Tổng cộng</span>
          <span className="price" data-testid="trip-total">{selected.length === 0 ? money(0) : quote ? money(quote.total) : '…'}</span>
        </div>
        <button className="btn primary" disabled={!hold || busy || errors.length > 0 || cd.expired || selected.length === 0} onClick={next} data-testid="trip-next">
          {retId ? 'Tiếp tục: chọn chuyến về' : 'Tiếp tục'}
        </button>
        {selected.length > 0 && (
          <button className="btn ghost small" onClick={release}>
            Bỏ chọn
          </button>
        )}
      </div>

      {sheet === 'info' && (
        <BusInfoSheet
          operator={t.operator}
          routeId={t.route.id}
          amenityCodes={t.bus_type.amenities ?? t.bus?.amenities ?? []}
          cancelText={t.policy.cancel}
          pickups={pickups}
          dropoffs={dropoffs}
          onClose={() => setSheet(null)}
        />
      )}
      {(sheet === 'pick' || sheet === 'drop') && (
        <StopSheet
          pickups={pickups}
          dropoffs={dropoffs}
          pickup={pickup}
          dropoff={dropoff}
          initialTab={sheet}
          onClose={() => setSheet(null)}
          onConfirm={(p, d) => {
            setPickup(p);
            setDropoff(d);
            setSheet(null);
          }}
        />
      )}
    </div>
  );
}
