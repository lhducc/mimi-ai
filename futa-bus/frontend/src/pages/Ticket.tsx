import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { api, dayLabel, duration, money } from '../api/client';
import type { Booking } from '../api/types';
import { Alert, Img, Spinner, stationImg, useCountdown } from '../components/Shared';
import PhonePrompt from '../customer/PhonePrompt';
import { useBooking } from '../customer/useBooking';
import { BOOKING_LABEL, PAYMENT_LABEL, apiMsg, dateTimeVN } from '../customer/util';

function Qr({ value, label }: { value: string; label: string }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(value, { width: 220, margin: 1, color: { dark: '#003d7a', light: '#ffffff' } })
      .then((u) => live && setUrl(u))
      .catch(() => live && setUrl(''));
    return () => {
      live = false;
    };
  }, [value]);
  return url ? <img className="c-qr" src={url} alt={`Mã QR vé ${label}`} width={180} height={180} /> : <div className="c-qr img-fallback">QR</div>;
}

function CancelDialog({ b, onClose, onDone }: { b: Booking; onClose: () => void; onDone: (b: Booking) => void }) {
  // Backend gửi kèm `refund_preview` trên mọi đơn CONFIRMED chưa tới giờ đi, nên không
  // cần gọi thêm. Đơn đã hủy thì có `refund_amount` là số tiền hoàn thật.
  const refund = b.refund_preview
    ? { amount: b.refund_preview.refund_amount, rate: b.refund_preview.refund_rate }
    : b.refund_amount != null
      ? { amount: b.refund_amount, rate: b.refund_rate }
      : null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function confirm() {
    setBusy(true);
    setError('');
    try {
      onDone(await api.cancelBooking(b.code));
    } catch (e) {
      setError(apiMsg(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="c-modal" role="dialog" aria-modal="true" aria-label="Hủy vé">
      <div className="c-modal-box panel">
        <h2>Hủy vé {b.code}?</h2>
        {refund?.amount != null ? (
          <div className="c-refund" data-testid="refund-amount">
            <span>Số tiền được hoàn</span>
            <b className="price">{money(refund.amount)}</b>
            {refund.rate != null && <span className="small muted">({Math.round(refund.rate * 100)}% giá vé)</span>}
          </div>
        ) : (
          <Alert kind="info">Đơn này không được hoàn tiền. Xem chính sách hủy bên dưới.</Alert>
        )}
        <p className="small muted">{b.trip.route.origin_city} → {b.trip.route.dest_city}, chỗ {b.seats.join(', ')}. Hủy xong không khôi phục được.</p>
        {error && <Alert>{error}</Alert>}
        <div className="row">
          <button className="btn danger grow" disabled={busy} onClick={confirm}>
            {busy ? 'Đang hủy…' : 'Xác nhận hủy vé'}
          </button>
          <button className="btn grow" onClick={onClose} disabled={busy}>Giữ vé</button>
        </div>
      </div>
    </div>
  );
}

function ReviewForm({ b, onDone }: { b: Booking; onDone: () => void }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  async function send() {
    try {
      await api.reviewBooking(b.code, { rating, comment: comment || undefined });
      onDone();
    } catch (e) {
      setError(apiMsg(e));
    }
  }
  return (
    <section className="panel">
      <h3>Đánh giá chuyến đi</h3>
      <div className="chips">{[1, 2, 3, 4, 5].map((n) => <button key={n} className={'chip' + (rating === n ? ' active' : '')} onClick={() => setRating(n)}>{n} ★</button>)}</div>
      <textarea rows={3} placeholder="Nhận xét của bạn" value={comment} onChange={(e) => setComment(e.target.value)} />
      {error && <Alert>{error}</Alert>}
      <button className="btn primary" onClick={send}>Gửi đánh giá</button>
    </section>
  );
}

export default function Ticket() {
  const { code = '' } = useParams();
  const bk = useBooking(code);
  const [b, setB] = useState<Booking | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [note, setNote] = useState('');
  useEffect(() => setB(bk.data), [bk.data]);

  const cd = useCountdown(b?.status === 'PENDING_PAYMENT' ? b.expires_at : undefined);

  if (bk.loading) return <div className="container c-page"><Spinner label="Đang tải vé…" /></div>;
  if (bk.error) return <div className="container c-page"><Alert>{bk.error}</Alert>{!bk.phone && <PhonePrompt code={code} />}<Link to="/tra-ve">Tra vé bằng mã và số điện thoại</Link></div>;
  if (bk.needPhone) return <div className="container c-page"><PhonePrompt code={code} /></div>;
  if (!b) return null;

  const st = BOOKING_LABEL[b.status];
  const actions = b.allowed_actions ?? [];
  const active = ['CONFIRMED', 'CHECKED_IN', 'BOARDED'].includes(b.status);
  const t = b.trip;
  const qrFor = (seat: string) => b.tickets?.find((x) => x.seat === seat);
  const tickets = b.tickets?.length ? b.tickets : b.seats.map((s) => ({ seat: s, passenger_name: '', qr_token: `${b.code}:${s}` }));
  const phoneQ = bk.phone ? `?phone=${encodeURIComponent(bk.phone)}` : '';

  return (
    <div className="container c-page c-ticket-page">
      <div className="row spread wrap-row">
        <h1>Vé điện tử</h1>
        <span className={`tag ${st.cls}`}>{st.text}</span>
      </div>
      {note && <Alert kind="success">{note}</Alert>}

      {b.status === 'PENDING_PAYMENT' && (
        <Alert kind="info">
          Đơn chờ thanh toán{b.expires_at && !cd.expired ? `, còn ${cd.label}` : ''}.{' '}
          {b.checkout_url && !cd.expired && <Link className="btn small primary" to={b.checkout_url}>Thanh toán ngay</Link>}
        </Alert>
      )}

      <div className="c-ticket panel">
        <div className="c-ticket-top">
          <div>
            <span className="muted small">Mã đặt vé</span>
            <div className="c-ticket-code" data-testid="booking-code">{b.code}</div>
          </div>
          <div className="c-ticket-route">
            <b>{t.route.origin_city}</b> → <b>{t.route.dest_city}</b>
          </div>
        </div>
        <dl className="c-dl">
          <div><dt>Khởi hành</dt><dd>{t.depart_local} · {dayLabel(t.depart_at)}</dd></div>
          <div><dt>Đến nơi</dt><dd>{t.arrive_local} ({duration(t.duration_minutes)})</dd></div>
          <div><dt>Loại xe</dt><dd>{t.bus_type.name}</dd></div>
          <div><dt>Chỗ ngồi</dt><dd><b>{b.seats.join(', ')}</b></dd></div>
          <div><dt>Điểm lên</dt><dd>{b.pickup ? `${b.pickup.time_local} · ${b.pickup.name}` : '—'}{b.pickup?.address && <div className="muted small">{b.pickup.address}</div>}</dd></div>
          <div><dt>Điểm xuống</dt><dd>{b.dropoff ? `${b.dropoff.time_local} · ${b.dropoff.name}` : '—'}</dd></div>
          {b.transfer_request && <div><dt>Xe trung chuyển</dt><dd>{b.transfer_request.address}</dd></div>}
          {b.contact && <div><dt>Liên hệ</dt><dd>{b.contact.name} · {b.contact.phone}</dd></div>}
          <div><dt>Thanh toán</dt><dd>{PAYMENT_LABEL[b.payment_status]}</dd></div>
          <div><dt>Tổng tiền</dt><dd><span className="price">{money(b.total)}</span></dd></div>
          {b.refund_amount != null && b.status === 'CANCELLED' && <div><dt>Hoàn tiền</dt><dd>{money(b.refund_amount)}</dd></div>}
          <div><dt>Đặt lúc</dt><dd>{dateTimeVN(b.created_at)}</dd></div>
        </dl>
        {b.pickup && (
          <div className="c-stop-img wide"><Img srcs={stationImg(b.pickup.station_id)} alt={b.pickup.name} fallbackLabel={b.pickup.name} /></div>
        )}
      </div>

      <div className="c-qr-list">
        {tickets.map((tk) => (
          <div key={tk.seat} className="panel c-qr-card">
            <Qr value={tk.qr_token} label={tk.seat} />
            <b>Chỗ {tk.seat}</b>
            <span className="small muted">{tk.passenger_name || b.passengers?.find((p) => p.seat === tk.seat)?.name}</span>
            {!qrFor(tk.seat) && <span className="small muted">Mã QR tạm, hiện đầy đủ sau khi thanh toán.</span>}
          </div>
        ))}
      </div>

      <div className="row wrap-row c-actions">
        {(active || t.status === 'DEPARTED') && (
          <Link className="btn navy" to={`/theo-doi/${b.code}${phoneQ}`}>Theo dõi chuyến xe</Link>
        )}
        {(active || b.status === 'PENDING_PAYMENT') && (actions.includes('CANCEL') || actions.length === 0) && (
          <button className="btn danger" onClick={() => setCancelling(true)}>Hủy vé</button>
        )}
        <button className="btn" onClick={() => window.print()}>In vé</button>
        <Link className="btn ghost" to="/ve-cua-toi">Vé của tôi</Link>
      </div>

      {b.status === 'COMPLETED' && !b.review && <ReviewForm b={b} onDone={() => { setNote('Cảm ơn bạn đã đánh giá.'); void bk.reload(true); }} />}
      {b.review && <p className="muted">Bạn đã đánh giá {b.review.rating} ★.</p>}

      {cancelling && (
        <CancelDialog
          b={b}
          onClose={() => setCancelling(false)}
          onDone={(nb) => {
            setCancelling(false);
            setB(nb);
            setNote(nb.refund_amount != null ? `Đã hủy vé. Số tiền hoàn: ${money(nb.refund_amount)}.` : 'Đã hủy vé.');
            void bk.reload(true);
          }}
        />
      )}
    </div>
  );
}
