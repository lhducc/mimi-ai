import { useEffect, useRef, useState } from 'react';
import { api, hhmm, money } from '../api/client';
import type { Quote, TripDetail } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { Alert, DemoBanner, Empty, ERROR_LABELS, Spinner } from '../components/Shared';
import { errCode, errMsg, listOf, pick, raw, routeName, SeatMap, StatusTag, toDecks, useLoad, ymd } from '../admin/lib';

type O = Record<string, any>;
type Tab = 'checkin' | 'trips' | 'manifest' | 'sale' | 'block';

const TABS: [Tab, string][] = [
  ['checkin', 'Soát vé'],
  ['trips', 'Chuyến hôm nay'],
  ['manifest', 'Danh sách khách'],
  ['sale', 'Bán vé tại quầy'],
  ['block', 'Chặn chỗ'],
];

const BOOKING_CODE = /^\d{6}-[A-Za-z]{3}\d{4}$/;

/** "Đã bán / còn lại" lấy nguyên từ API. */
function seatsText(t: O) {
  const sold = pick<number>(t, 'seats_sold', 'sold');
  const left = pick<number>(t, 'seats_available', 'seats_left', 'available');
  return (
    <>
      {sold != null && (
        <>
          Đã bán <b>{sold}</b> ·{' '}
        </>
      )}
      Còn <b>{left ?? '—'}</b>
      {t.seats_total != null && <> / {t.seats_total} chỗ</>}
    </>
  );
}

// ---------- Soát vé ----------

function CheckIn({ trip }: { trip: string }) {
  const [v, setV] = useState('');
  const [res, setRes] = useState<{ ok: boolean; title: string; lines: string[] } | null>(null);
  // Mã vé của lần soát vừa rồi, giữ lại để soát lại khi vé thuộc chuyến khác.
  const [retry, setRetry] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), [res]);

  /** anyTrip = true: soát không gắn chuyến, dùng khi vé thuộc chuyến khác ngày. */
  const run = async (raw0: string, anyTrip: boolean) => {
    const s = raw0.trim();
    if (!s || busy) return;
    setBusy(true);
    try {
      const body: O = BOOKING_CODE.test(s) ? { code: s.toUpperCase() } : { qr_token: s };
      if (trip && !anyTrip) body.trip_id = trip;
      const r = await raw<O>('/staff/checkin', 'POST', body);
      const names: string[] = r.passenger_names ?? (r.booking?.passengers ?? []).map((p: O) => p.name) ?? [];
      const seats: string[] = r.seats ?? r.booking?.seats ?? [];
      const route = r.booking?.trip?.route;
      setRetry('');
      setRes({
        ok: true,
        title: 'SOÁT VÉ THÀNH CÔNG',
        lines: [
          names.join(', '),
          seats.length ? `Chỗ: ${seats.join(', ')}` : '',
          route ? `${route.origin_city} → ${route.dest_city}` : '',
        ].filter(Boolean),
      });
    } catch (e) {
      const code = errCode(e);
      // Vé thuộc chuyến khác: giữ mã lại để bấm soát lại không gắn chuyến.
      setRetry(code === 'WRONG_TRIP' ? s : '');
      setRes({
        ok: false,
        title: code || 'LỖI',
        lines:
          code === 'WRONG_TRIP'
            ? [errMsg(e), 'Vé có thể là của ngày khác. Bấm nút dưới để soát không gắn chuyến.']
            : [errMsg(e)],
      });
    } finally {
      setBusy(false);
      setV('');
    }
  };

  return (
    <div>
      <input
        ref={input}
        className="big-input"
        autoFocus
        placeholder="Nhập mã đặt vé hoặc quét mã QR rồi nhấn Enter"
        value={v}
        disabled={busy}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && run(v, false)}
      />
      <button className="btn primary huge" onClick={() => run(v, false)} disabled={busy || !v.trim()}>
        {busy ? 'Đang soát…' : 'Soát vé'}
      </button>
      {res && (
        <div className={'result ' + (res.ok ? 'good' : 'bad')} role="alert" data-testid={res.ok ? 'checkin-ok' : 'checkin-fail'}>
          <div className="result-title">{res.ok ? '✔ ' : '✖ '}{res.title}</div>
          {res.lines.map((l) => (
            <div key={l} className="result-line">
              {l}
            </div>
          ))}
        </div>
      )}
      {retry && (
        <button className="btn huge" onClick={() => run(retry, true)} disabled={busy} data-testid="checkin-any-trip">
          Soát vé {retry} dù khác chuyến
        </button>
      )}
    </div>
  );
}

// ---------- Chuyến + trạng thái ----------

function StatusButtons({ id, status, onDone }: { id: string; status: string; onDone: () => void }) {
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = async (s: string) => {
    setBusy(true);
    setErr('');
    try {
      await raw(`/staff/trips/${id}/status`, 'POST', { status: s });
      onDone();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <div className="row wrap-row">
        {(['BOARDING', 'DEPARTED', 'ARRIVED'] as const).map((s) => (
          <button key={s} className={'btn big' + (status === s ? ' primary' : ' navy')} disabled={busy || status === s} onClick={() => set(s)}>
            {{ BOARDING: 'Bắt đầu lên xe', DEPARTED: 'Xe xuất bến', ARRIVED: 'Xe đã đến' }[s]}
          </button>
        ))}
      </div>
      {err && <Alert>{err}</Alert>}
    </div>
  );
}

function TripsTab({ trips, sel, onSel, reload }: { trips: O[]; sel: string; onSel: (id: string) => void; reload: () => void }) {
  if (!trips.length) return <Empty>Hôm nay không có chuyến nào tại bến của bạn.</Empty>;
  return (
    <div className="trip-cards">
      {trips.map((t) => (
        <div key={t.id} className={'panel trip-card' + (sel === t.id ? ' sel' : '')}>
          <div className="row spread">
            <strong className="time">{t.depart_local ?? hhmm(t.depart_at)}</strong>
            <StatusTag s={t.status} />
          </div>
          <div className="route">{routeName(t)}</div>
          <div className="muted">{t.bus?.plate ?? t.plate ?? ''}</div>
          <div className="seats">{seatsText(t)}</div>
          <button className={'btn big block' + (sel === t.id ? ' primary' : '')} onClick={() => onSel(t.id)}>
            {sel === t.id ? 'Đang chọn' : 'Chọn chuyến này'}
          </button>
          <StatusButtons id={t.id} status={t.status} onDone={reload} />
        </div>
      ))}
    </div>
  );
}

// ---------- Danh sách khách ----------

function Manifest({ trip }: { trip: string }) {
  const { data, error, loading, reload } = useLoad(() => raw<unknown>(`/staff/trips/${trip}/manifest`), [trip]);
  if (!trip) return <Empty>Chọn một chuyến ở mục "Chuyến hôm nay" trước.</Empty>;
  if (loading && !data) return <Spinner />;
  const rows = listOf<O>(data, 'passengers', 'manifest');
  const checked = (r: O) => r.checked_in ?? (r.checked_in_at != null || ['CHECKED_IN', 'BOARDED'].includes(r.status));
  return (
    <div>
      <button className="btn" onClick={reload}>
        ↻ Tải lại
      </button>
      {error && <Alert>{error}</Alert>}
      {rows.length === 0 ? (
        <Empty>Chưa có khách trên chuyến này.</Empty>
      ) : (
        <div className="panel table-wrap">
          <table className="big-table">
            <thead>
              <tr>
                <th>Chỗ</th>
                <th>Họ tên</th>
                <th>Điện thoại</th>
                <th>Mã đơn</th>
                <th>Đã soát</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={`${r.seat ?? r.seat_code}-${i}`}>
                  <td>
                    <b>{r.seat ?? r.seat_code}</b>
                  </td>
                  <td>{r.name ?? r.passenger_name}</td>
                  <td>{r.phone ?? r.passenger_phone}</td>
                  <td className="mono">{r.booking_code ?? r.code}</td>
                  <td>{checked(r) ? <span className="tag ok">Đã soát</span> : <span className="tag">Chưa</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ---------- Bán vé ----------

function Sale({ trip, onDone }: { trip: string; onDone: () => void }) {
  const detail = useLoad(() => (trip ? api.trip(trip) : Promise.resolve(null as TripDetail | null)), [trip]);
  const [seats, setSeats] = useState<string[]>([]);
  const [pax, setPax] = useState<Record<string, { name: string; phone: string }>>({});
  const [quote, setQuote] = useState<Quote | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<O | null>(null);

  useEffect(() => {
    setSeats([]);
    setQuote(null);
    setDone(null);
  }, [trip]);

  // Giá do backend báo, không cộng ở trình duyệt.
  useEffect(() => {
    if (!trip || seats.length === 0) {
      setQuote(null);
      return;
    }
    let live = true;
    api
      .quote({ trip_id: trip, seats })
      .then((q) => live && (setQuote(q), setErr('')))
      .catch((e) => live && (setQuote(null), setErr(errMsg(e))));
    return () => {
      live = false;
    };
  }, [trip, seats]);

  if (!trip) return <Empty>Chọn một chuyến ở mục "Chuyến hôm nay" trước.</Empty>;
  if (detail.loading && !detail.data) return <Spinner />;
  const d = detail.data;
  if (!d) return detail.error ? <Alert>{detail.error}</Alert> : null;

  const toggle = (c: string) => {
    setDone(null);
    if (seats.includes(c)) setSeats(seats.filter((x) => x !== c));
    else if (seats.length >= 5) setErr(ERROR_LABELS.TOO_MANY_SEATS);
    else setSeats([...seats, c]);
  };
  const ready = seats.length > 0 && seats.every((s) => pax[s]?.name?.trim());

  const sell = async () => {
    setBusy(true);
    setErr('');
    try {
      const passengers = seats.map((s) => ({ seat: s, name: pax[s].name.trim(), phone: pax[s].phone?.trim() ?? '' }));
      const first = passengers[0];
      const r = await raw<O>('/staff/bookings', 'POST', {
        trip_id: trip,
        seats,
        passengers,
        contact: { name: first.name, phone: first.phone },
        payment_method: 'CASH',
        expected_total: quote?.total,
      });
      setDone(r);
      setSeats([]);
      setPax({});
      detail.reload();
      onDone();
    } catch (e) {
      setErr(errMsg(e));
      if (errCode(e) === 'SEAT_TAKEN') detail.reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="sale">
      <div className="panel">
        <h2>
          {routeName(d)} · {hhmm(d.depart_at)}
        </h2>
        <SeatMap decks={toDecks(d)} selected={seats} onToggle={toggle} />
      </div>
      <div className="panel">
        <h2>Thông tin hành khách</h2>
        {seats.length === 0 && <p className="muted">Bấm vào chỗ trống trên sơ đồ để chọn (tối đa 5 chỗ).</p>}
        {seats.map((s) => (
          <div className="form-grid" key={s}>
            <label className="field">
              <span>Chỗ {s} · Họ tên</span>
              <input value={pax[s]?.name ?? ''} onChange={(e) => setPax({ ...pax, [s]: { name: e.target.value, phone: pax[s]?.phone ?? '' } })} />
            </label>
            <label className="field">
              <span>Điện thoại</span>
              <input inputMode="tel" value={pax[s]?.phone ?? ''} onChange={(e) => setPax({ ...pax, [s]: { phone: e.target.value, name: pax[s]?.name ?? '' } })} />
            </label>
          </div>
        ))}
        {quote && (
          <div className="total">
            {quote.lines.map((l) => (
              <div className="row spread" key={l.label}>
                <span>{l.label}</span>
                <span>{money(l.amount)}</span>
              </div>
            ))}
            <div className="row spread grand">
              <span>Thu tiền mặt</span>
              <b>{money(quote.total)}</b>
            </div>
            {quote.issues.map((i) => (
              <Alert key={i.code} kind={i.severity === 'ERROR' ? 'error' : 'info'}>
                {i.message}
              </Alert>
            ))}
          </div>
        )}
        {err && <Alert>{err}</Alert>}
        <button className="btn primary huge" disabled={!ready || busy || !quote} onClick={sell}>
          {busy ? 'Đang xử lý…' : 'Thu tiền mặt và xuất vé'}
        </button>
        {done && (
          <div className="result good">
            <div className="result-title">✔ Đã bán vé</div>
            <div className="result-line">
              Mã đơn: <b className="mono">{done.code ?? done.booking?.code}</b>
            </div>
            {done.total != null && <div className="result-line">Đã thu: {money(done.total)}</div>}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- Chặn chỗ ----------

function Block({ trip, onDone }: { trip: string; onDone: () => void }) {
  const detail = useLoad(() => (trip ? api.trip(trip) : Promise.resolve(null as TripDetail | null)), [trip]);
  const [seats, setSeats] = useState<string[]>([]);
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  if (!trip) return <Empty>Chọn một chuyến ở mục "Chuyến hôm nay" trước.</Empty>;
  if (detail.loading && !detail.data) return <Spinner />;
  const d = detail.data;
  if (!d) return detail.error ? <Alert>{detail.error}</Alert> : null;
  return (
    <div className="panel">
      <h2>
        {routeName(d)} · {hhmm(d.depart_at)}
      </h2>
      <SeatMap decks={toDecks(d)} selected={seats} onToggle={(c) => setSeats(seats.includes(c) ? seats.filter((x) => x !== c) : [...seats, c])} />
      <label className="field" style={{ marginTop: '1rem' }}>
        <span>Lý do chặn chỗ</span>
        <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ví dụ: hỏng ghế, để hành lý…" />
      </label>
      {err && <Alert>{err}</Alert>}
      {msg && <Alert kind="success">{msg}</Alert>}
      <button
        className="btn primary huge"
        disabled={!seats.length || !reason.trim()}
        onClick={async () => {
          setErr('');
          setMsg('');
          try {
            await raw('/staff/seats/block', 'POST', { trip_id: trip, seats, reason: reason.trim() });
            setMsg(`Đã chặn chỗ ${seats.join(', ')}.`);
            setSeats([]);
            setReason('');
            detail.reload();
            onDone();
          } catch (e) {
            setErr(errMsg(e));
          }
        }}
      >
        Chặn {seats.length || ''} chỗ đã chọn
      </button>
    </div>
  );
}

// ---------- Khung ----------

export default function QuayApp() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState<Tab>('checkin');
  const [sel, setSel] = useState('');
  // Ngày của danh sách chuyến. Mặc định hôm nay, đổi được để soát vé ngày khác.
  const [date, setDate] = useState(ymd());
  const me = useLoad(() => raw<O>('/staff/me'));
  const trips = useLoad(async () => listOf<O>(await raw<unknown>('/staff/trips', 'GET', undefined, { date }), 'trips'), [date]);
  const list = trips.data ?? [];
  const selTrip = list.find((t) => t.id === sel);

  // Đổi ngày thì bỏ chuyến đang chọn, rồi tự chọn chuyến đầu của ngày mới.
  useEffect(() => setSel(''), [date]);
  useEffect(() => {
    if (!sel && list.length) setSel((list.find((t) => ['BOARDING', 'SCHEDULED'].includes(t.status)) ?? list[0]).id);
  }, [list, sel]);

  const stationName = me.data?.station?.name ?? me.data?.station_name ?? me.data?.name;
  return (
    <div className="quay">
      <DemoBanner />
      <header className="q-head">
        <div>
          <strong className="brand">FUTA · Quầy vé</strong>
          <span className="muted"> {stationName ?? ''}</span>
        </div>
        <div className="row">
          <span>{user?.name}</span>
          <button
            className="btn"
            onClick={async () => {
              await logout();
              window.location.href = '/dang-nhap';
            }}
          >
            Đăng xuất
          </button>
        </div>
      </header>
      <div className="q-trip panel">
        <label className="field" style={{ maxWidth: 160 }}>
          <span>Ngày</span>
          <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </label>
        <label className="field" style={{ flex: 1 }}>
          <span>Chuyến đang làm việc</span>
          <select value={sel} onChange={(e) => setSel(e.target.value)}>
            <option value="">— Mọi chuyến (soát không gắn chuyến) —</option>
            {list.map((t) => (
              <option key={t.id} value={t.id}>
                {t.depart_local ?? hhmm(t.depart_at)} · {routeName(t)}
              </option>
            ))}
          </select>
        </label>
        {selTrip && <div className="seats">{seatsText(selTrip)}</div>}
      </div>
      <nav className="q-tabs">
        {TABS.map(([k, l]) => (
          <button key={k} className={'q-tab' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>
            {l}
          </button>
        ))}
      </nav>
      <main className="q-main">
        {trips.error && <Alert>{trips.error}</Alert>}
        {me.error && <Alert>{me.error}</Alert>}
        {tab === 'checkin' && <CheckIn trip={sel} />}
        {tab === 'trips' && (trips.loading && !trips.data ? <Spinner /> : <TripsTab trips={list} sel={sel} onSel={setSel} reload={trips.reload} />)}
        {tab === 'manifest' && <Manifest trip={sel} />}
        {tab === 'sale' && <Sale trip={sel} onDone={trips.reload} />}
        {tab === 'block' && <Block trip={sel} onDone={trips.reload} />}
      </main>
    </div>
  );
}
