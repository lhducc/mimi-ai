import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ApiError, api, money } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import type { Passenger, PromoSuggestion, Quote, TripDetail } from '../api/types';
import Icon from '../components/CustomerIcons';
import { Alert, Spinner, useCountdown } from '../components/Shared';
import { dateMomo, durationMomo, isoDay, type Stop } from '../customer/extra';
import { getCheckout, getHold, setCheckout, setHold, setPhone } from '../customer/store';
import { apiMsg, issueMsg, normalizePhone } from '../customer/util';

interface LegState {
  trip: TripDetail;
  seats: string[];
  hold_token: string;
  expires_at: string;
}

async function loadLeg(tripId: string): Promise<LegState | null> {
  const h = getHold(tripId);
  if (!h) return null;
  const trip = await api.trip(tripId);
  return { trip, seats: h.seats, hold_token: h.hold_token, expires_at: h.expires_at };
}

export default function Checkout() {
  const nav = useNavigate();
  const { user } = useAuth();
  const [co] = useState(getCheckout);
  const [out, setOut] = useState<LegState | null | undefined>(undefined);
  const [ret, setRet] = useState<LegState | null | undefined>(undefined);
  const [loadErr, setLoadErr] = useState('');

  const [editContact, setEditContact] = useState<boolean | null>(null);
  const [walletNote, setWalletNote] = useState(false);
  const [contact, setContact] = useState({ name: '', phone: '', email: '' });
  const [pax, setPax] = useState<Record<string, { name: string; phone: string }>>({});
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState('');
  const [points, setPoints] = useState(0);
  const [transfer, setTransfer] = useState(false);
  const [address, setAddress] = useState('');
  const [saved, setSaved] = useState<Passenger[]>([]);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteErr, setQuoteErr] = useState('');
  const [quoting, setQuoting] = useState(false);
  const [suggest, setSuggest] = useState<PromoSuggestion[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const quoteSeq = useRef(0);

  const cd = useCountdown(out?.expires_at);

  useEffect(() => {
    if (!co) return;
    Promise.all([loadLeg(co.trip_id), co.ret_trip_id ? loadLeg(co.ret_trip_id) : Promise.resolve(undefined)])
      .then(([a, b]) => {
        setOut(a);
        setRet(b ?? null);
      })
      .catch((e) => {
        setLoadErr(apiMsg(e));
        setOut(null);
      });
  }, [co]);

  useEffect(() => {
    if (!user) return;
    setContact((c) => ({ name: c.name || user.name, phone: c.phone || user.phone, email: c.email || user.email || '' }));
    api.passengers().then(setSaved).catch(() => undefined);
  }, [user]);

  const seatsKey = out?.seats.join(',') ?? '';
  const retKey = ret?.seats.join(',') ?? '';

  // Báo giá: mọi con số tiền lấy từ server.
  useEffect(() => {
    if (!out || !co) return;
    const mine = ++quoteSeq.current;
    setQuoting(true);
    const timer = setTimeout(() => {
      const body: Record<string, unknown> = {
        trip_id: out.trip.id,
        seats: out.seats,
        pickup_station_id: co.pickup_id,
        dropoff_station_id: co.dropoff_id,
        promo_code: promo || undefined,
        points_to_use: points > 0 ? points : undefined,
        transfer_request: transfer && address ? { address } : undefined,
        round_trip: ret ? { trip_id: ret.trip.id, seats: ret.seats } : undefined,
      };
      api
        .quote(body)
        .then((q) => {
          if (mine !== quoteSeq.current) return;
          setQuote(q);
          setQuoteErr('');
        })
        .catch((e) => mine === quoteSeq.current && setQuoteErr(apiMsg(e)))
        .finally(() => mine === quoteSeq.current && setQuoting(false));
    }, 350);
    return () => clearTimeout(timer);
  }, [out, ret, co, promo, points, transfer, address, seatsKey, retKey]);

  useEffect(() => {
    if (!out) return;
    api
      .promoSuggestions({ trip_id: out.trip.id, seats: out.seats.join(','), total: quote?.subtotal })
      .then(setSuggest)
      .catch(() => setSuggest([]));
  }, [out, seatsKey, quote?.subtotal]);

  if (!co) return <Navigate to="/tim-chuyen" replace />;
  if (out === undefined) return <div className="container c-page"><Spinner /></div>;
  if (out === null || ret === null && co.ret_trip_id)
    return (
      <div className="container c-page">
        {loadErr && <Alert>{loadErr}</Alert>}
        <Alert>Chưa có chỗ nào được giữ, hoặc thời gian giữ chỗ đã hết. Chọn lại chỗ giúp mình.</Alert>
        <Link className="btn primary" to={`/chuyen/${co.trip_id}`}>
          Chọn lại chỗ
        </Link>
      </div>
    );
  if (cd.expired) {
    return (
      <div className="container c-page">
        <Alert>Hết thời gian giữ chỗ (HOLD_EXPIRED). Chỗ đã được nhả.</Alert>
        <Link className="btn primary" to={`/chuyen/${out.trip.id}`}>
          Chọn lại chỗ
        </Link>
      </div>
    );
  }

  const trip = out.trip as typeof out.trip & { pickup_name?: string; dropoff_name?: string };
  const pk = (trip.pickup_points as Stop[]).find((p) => p.station_id === co.pickup_id);
  const dr = (trip.dropoff_points as Stop[]).find((p) => p.station_id === co.dropoff_id);
  const editing = editContact ?? !(contact.name.trim() && contact.phone.trim());
  const blocking = quote?.issues.filter((i) => i.severity === 'ERROR') ?? [];
  const warns = quote?.issues.filter((i) => i.severity === 'WARN') ?? [];
  const canTransfer = !!trip.route.supports_transfer;
  const pointsMax = quote?.points_available ?? user?.points ?? 0;

  function applyPromo(code: string) {
    setPromoInput(code);
    setPromo(code.trim().toUpperCase());
  }

  function fillFromSaved(seat: string, name: string) {
    const s = saved.find((p) => p.name === name);
    if (s) setPax((o) => ({ ...o, [seat]: { name: s.name, phone: s.phone ?? '' } }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!out || !co || !quote) return;
    setError('');

    if (!contact.name.trim()) {
      setEditContact(true);
      return setError('Nhập tên người liên hệ.');
    }
    const phone = normalizePhone(contact.phone);
    if (!phone) {
      // Mở khối liên hệ ra, nếu không khách không thấy ô nào sai.
      setEditContact(true);
      return setError(
        contact.phone.trim()
          ? `Số điện thoại người liên hệ "${contact.phone.trim()}" không đúng. Cần 10 số, bắt đầu bằng 0.`
          : 'Nhập số điện thoại người liên hệ.',
      );
    }
    // Số đã chuẩn hóa thì lưu lại luôn, để lần sau không báo lỗi nữa.
    if (phone !== contact.phone) setContact((c) => ({ ...c, phone }));

    // Số của hành khách để trống thì dùng số người liên hệ. Có thì phải đúng.
    const bad = out.seats.find((s) => pax[s]?.phone?.trim() && !normalizePhone(pax[s].phone));
    if (bad) {
      return setError(`Số điện thoại của chỗ ${bad} không đúng. Cần 10 số, bắt đầu bằng 0, hoặc để trống.`);
    }

    const passengers = out.seats.map((seat) => ({
      seat,
      name: pax[seat]?.name?.trim() || contact.name.trim(),
      phone: normalizePhone(pax[seat]?.phone ?? '') || phone,
    }));
    setSubmitting(true);
    try {
      const b = await api.createBooking({
        trip_id: out.trip.id,
        hold_token: out.hold_token,
        seats: out.seats,
        pickup_station_id: co.pickup_id,
        dropoff_station_id: co.dropoff_id,
        passengers,
        contact: { name: contact.name.trim(), phone, email: contact.email.trim() || undefined },
        promo_code: promo || undefined,
        points_to_use: points > 0 ? points : undefined,
        transfer_request: transfer && address ? { address } : undefined,
        expected_total: quote.total,
        round_trip: ret ? { trip_id: ret.trip.id, seats: ret.seats, hold_token: ret.hold_token } : undefined,
      });
      setPhone(b.code, phone);
      setHold(out.trip.id, null);
      if (ret) setHold(ret.trip.id, null);
      setCheckout(null);
      nav(b.checkout_url ?? `/ve/${b.code}`);
    } catch (err) {
      setError(apiMsg(err));
      if (err instanceof ApiError && err.code === 'PRICE_CHANGED') {
        // Giá mới nằm trong chi tiết lỗi; báo giá lại để khách thấy số mới.
        quoteSeq.current++;
        api.quote({ trip_id: out.trip.id, seats: out.seats, pickup_station_id: co.pickup_id, dropoff_station_id: co.dropoff_id, promo_code: promo || undefined, points_to_use: points || undefined }).then(setQuote).catch(() => undefined);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
    <div className={'c-holdbar' + (cd.seconds <= 60 ? ' urgent' : '')} role="timer" data-testid="hold-bar">
      <span>⏳ Đang giữ chỗ…</span>
      <b>{cd.label}</b>
    </div>
    <div className="container c-page c-checkout-page">
      <form id="checkout-form" className="c-checkout" onSubmit={submit}>
        <div className="c-checkout-main">
          <section className="panel c-tripblock">
            <h2>Thông tin chuyến đi</h2>
            <div className="c-timeline" data-testid="trip-timeline">
              <div className="c-tl-time">
                <b>{pk?.time_local ?? trip.depart_local}</b>
                <span className="small muted">{dateMomo(isoDay(trip.depart_at))}</span>
                <span className="small c-tl-dur">{durationMomo(trip.duration_minutes)}</span>
                <b>{dr?.time_local ?? trip.arrive_local}</b>
              </div>
              <div className="c-tl-rail" aria-hidden>
                <i className="dot" />
                <span className="c-tl-dur small">{durationMomo(trip.duration_minutes)}</span>
                <span className="c-tl-bus"><Icon name="bus" size={20} /></span>
                <i className="dot end" />
              </div>
              <div className="c-tl-place">
                <div>
                  <b>{pk?.name ?? trip.pickup_name ?? trip.route.origin_city}</b>
                  <span className="small muted block-text">{pk?.full_address ?? pk?.address ?? ''}</span>
                </div>
                <div>
                  <b>{dr?.name ?? trip.dropoff_name ?? trip.route.dest_city}</b>
                  <span className="small muted block-text">{dr?.full_address ?? dr?.address ?? ''}</span>
                </div>
              </div>
            </div>
            <p className="c-seatline">Chỗ đã đặt: <b>{String(out.seats.length).padStart(2, '0')}</b> (Mã: <b>{out.seats.join(', ')}</b>)</p>
            {ret && (
              <p className="small">
                Chuyến về: <b>{ret.trip.route.origin_city} → {ret.trip.route.dest_city}</b> · {ret.trip.depart_local} · {dateMomo(isoDay(ret.trip.depart_at))} · Chỗ <b>{ret.seats.join(', ')}</b>
              </p>
            )}
            <p className="small">
              <Link to={`/chuyen/${trip.id}`}>Đổi chỗ</Link>
            </p>
          </section>

          <section className="panel">
            <div className="row spread">
              <h2>Thông tin liên hệ</h2>
              <button type="button" className="c-iconbtn" onClick={() => setEditContact(!editing)} aria-label="Sửa thông tin liên hệ" aria-pressed={editing} data-testid="edit-contact">
                <Icon name="pencil" size={18} />
              </button>
            </div>
            {!user && (
              <p className="small muted">
                Có tài khoản? <Link to="/dang-nhap?next=/thanh-toan-ve">Đăng nhập</Link> để dùng điểm và mã giảm giá của bạn.
              </p>
            )}
            {editing ? (
              <div className="c-form-grid">
                <label className="field"><span>Họ tên</span><input required value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} /></label>
                <label className="field"><span>Số điện thoại</span><input required inputMode="tel" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} /></label>
                <label className="field"><span>Email (không bắt buộc)</span><input type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} /></label>
              </div>
            ) : (
              <dl className="c-contact-view">
                <div><dt>Tên</dt><dd>{contact.name}</dd></div>
                <div><dt>Số điện thoại</dt><dd>{contact.phone}</dd></div>
                <div><dt>Email</dt><dd>{contact.email || '--'}</dd></div>
              </dl>
            )}
          </section>
          <section className="panel">
            <h2>Hành khách</h2>
            <p className="muted small">Để trống thì dùng thông tin người liên hệ.</p>
            {out.seats.map((seat) => (
              <div key={seat} className="c-pax">
                <b className="c-pax-seat">{seat}</b>
                <input placeholder="Họ tên" value={pax[seat]?.name ?? ''} list={`saved-${seat}`}
                  onChange={(e) => { setPax({ ...pax, [seat]: { name: e.target.value, phone: pax[seat]?.phone ?? '' } }); fillFromSaved(seat, e.target.value); }} />
                <datalist id={`saved-${seat}`}>{saved.map((p) => <option key={p.name} value={p.name} />)}</datalist>
                <input placeholder="Số điện thoại" inputMode="tel" value={pax[seat]?.phone ?? ''}
                  onChange={(e) => setPax({ ...pax, [seat]: { name: pax[seat]?.name ?? '', phone: e.target.value } })} />
              </div>
            ))}
          </section>

          {canTransfer && (
            <section className="panel">
              <label className="row"><input type="checkbox" className="c-check" checked={transfer} onChange={(e) => setTransfer(e.target.checked)} /> <b>Đón tận nơi bằng xe trung chuyển</b></label>
              {transfer && (
                <label className="field"><span>Địa chỉ đón</span><input placeholder="12 Lê Lợi, Quận 1" value={address} onChange={(e) => setAddress(e.target.value)} /></label>
              )}
              {transfer && <p className="small muted">Phí trung chuyển do hệ thống tính ở bên phải.</p>}
            </section>
          )}

          <section className="panel">
            <h2>Mã giảm giá</h2>
            <div className="row">
              <input placeholder="Nhập mã, ví dụ FUTA10" value={promoInput} onChange={(e) => setPromoInput(e.target.value)} />
              <button type="button" className="btn" onClick={() => applyPromo(promoInput)}>Áp dụng</button>
              {promo && <button type="button" className="btn ghost" onClick={() => applyPromo('')}>Bỏ mã</button>}
            </div>
            <div className="c-suggest">
              {suggest.map((s) => (
                <div key={s.promotion.code} className={'c-suggest-item' + (s.usable ? '' : ' off')}>
                  <div className="grow">
                    <code className="c-code">{s.promotion.code}</code> {s.promotion.label}
                    <div className="small muted">
                      {s.usable ? `Giảm ${money(s.discount)}` : s.upsell ?? (s.reason_code ? issueMsg(s.reason_code, s.reason ?? '') : s.reason)}
                    </div>
                  </div>
                  {s.usable && <button type="button" className="btn small" onClick={() => applyPromo(s.promotion.code)}>Dùng</button>}
                </div>
              ))}
            </div>
          </section>

          {user && (
            <section className="panel">
              <h2>Dùng điểm thành viên</h2>
              <p className="small muted">Bạn có {pointsMax.toLocaleString('vi-VN')} điểm. 1 điểm = 1đ, dùng tối đa 50% giá trị đơn.</p>
              <div className="row">
                <input type="number" min={0} max={pointsMax} value={points || ''} placeholder="0" onChange={(e) => setPoints(Math.max(0, Number(e.target.value) || 0))} />
                <button type="button" className="btn" onClick={() => setPoints(pointsMax)}>Dùng tối đa</button>
              </div>
            </section>
          )}
        </div>

        <aside className="c-checkout-side panel">
          <h2>Chi tiết giá</h2>
          {quoteErr && <Alert>{quoteErr}</Alert>}
          {!quote && quoting && <Spinner />}
          {quote && (
            <>
              <ul className="c-lines">
                {quote.lines.map((l, i) => (<li key={i}><span>{l.label}</span><b>{money(l.amount)}</b></li>))}
                {quote.transfer_fee > 0 && <li><span>Phí trung chuyển</span><b>{money(quote.transfer_fee)}</b></li>}
                {quote.discount > 0 && <li className="ok-text"><span>Giảm giá{quote.promotion ? ` (${quote.promotion.code})` : ''}</span><b>-{money(quote.discount)}</b></li>}
                {quote.points_discount > 0 && <li className="ok-text"><span>Dùng điểm</span><b>-{money(quote.points_discount)}</b></li>}
                {quote.insurance > 0 && <li><span>Bảo hiểm</span><b>{money(quote.insurance)}</b></li>}
              </ul>
              <div className="c-total row spread">
                <span>Tổng cộng</span>
                <span className="price c-total-num">{money(quote.total)}</span>
              </div>
              <p className="small muted">Tích lũy {quote.points_earn.toLocaleString('vi-VN')} điểm sau chuyến đi.</p>
              {blocking.map((i) => <Alert key={i.code}>{issueMsg(i.code, i.message)}</Alert>)}
              {warns.map((i) => <Alert key={i.code} kind="info">{issueMsg(i.code, i.message)}</Alert>)}
            </>
          )}
          {error && <Alert>{error}</Alert>}
          <p className="small muted">Sau bước thanh toán bạn sang cổng ví MoMo giả lập để trả tiền trong 15 phút.</p>
        </aside>
        <p className="c-terms">
          Bằng cách nhấn Thanh toán, bạn đồng ý với <a href="/chinh-sach" onClick={(e) => e.preventDefault()}>Điều khoản &amp; Chính sách</a> của nhà xe và ứng dụng.
        </p>
        <div className="c-bottom-bar c-pay-bar" data-testid="pay-bar">
          <div className="c-bar-total">
            <span className="small muted">Tổng tiền</span>
            <span className="price c-total-num" data-testid="checkout-total">{quote ? money(quote.total) : '…'}</span>
            {quote && <span className="small c-xu">Nhận {quote.points_earn.toLocaleString('vi-VN')} Xu</span>}
          </div>
          <div className="c-bar-btns">
            <button type="button" className="btn c-later" onClick={() => setWalletNote((o) => !o)} aria-expanded={walletNote}>
              Ví Trả Sau
              <small>Mua trước, trả sau</small>
            </button>
            <button className="btn primary" type="submit" disabled={submitting || !quote || quoting || blocking.length > 0 || quote.ready_to_checkout === false}>
              {submitting ? 'Đang tạo đơn…' : 'Thanh toán'}
            </button>
          </div>
          {walletNote && <p className="c-wallet-note" role="status">Chỉ có trong app MoMo thật.</p>}
        </div>      </form>
    </div>
    </>
  );
}




