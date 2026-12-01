import { useEffect, useMemo, useState } from 'react';
import { MomoPayButton, MomoReturnNotice } from '../components/MomoPay';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { api, ApiError, type Booking, type Concession, type SeatMap, type SeatView, type TicketView } from '../api/client';
import { useAuth } from '../auth/auth';
import { DemoNotice, Empty, ErrorBox, Loading, PageTitle, Poster, StatusBadge } from '../components/ui';
import { dateLong, dateTime, SEAT_LABEL, time, vnd } from '../lib/format';
import { wrap } from './PublicPages';

const MAX_SEATS = 8;

function seatClass(s: SeatView, selected: boolean) {
  if (selected) return 'bg-signal text-signal-ink border-signal';
  if (s.state === 'BOOKED') return 'bg-fg/10 text-fg/30 border-transparent cursor-not-allowed';
  if (s.state === 'HELD') return s.mine ? 'bg-indigo/40 text-fg border-indigo' : 'bg-[repeating-linear-gradient(45deg,#3a3f6a_0_4px,#2a2f55_4px_8px)] text-fg/40 border-transparent cursor-not-allowed';
  if (s.state === 'BLOCKED') return 'invisible';
  if (s.type === 'VIP') return 'border-[#e2a3ff] text-[#f0d4ff] hover:bg-[#e2a3ff]/20';
  if (s.type === 'COUPLE') return 'border-[#ff8fb1] text-[#ffd0de] hover:bg-[#ff8fb1]/20';
  return 'border-fg/40 text-fg/90 hover:bg-fg/10';
}

const STATE_TEXT: Record<string, string> = { AVAILABLE: 'còn trống', HELD: 'đang được giữ', BOOKED: 'đã bán', BLOCKED: 'khoá' };

export function SeatMapView({ map, selected, onToggle }: { map: SeatMap; selected: Set<number>; onToggle: (s: SeatView) => void }) {
  const rows = useMemo(() => {
    const r = new Map<string, SeatView[]>();
    map.seats.forEach((s) => r.set(s.row, [...(r.get(s.row) ?? []), s]));
    return [...r.entries()];
  }, [map.seats]);
  const maxCols = Math.max(...rows.map(([, list]) => list.reduce((n, s) => n + (s.type === 'COUPLE' ? 2 : 1), 0)));
  return (
    <div>
      <div className="mx-auto mb-8 max-w-xl text-center" aria-hidden="true">
        <div className="h-2 rounded-[50%] bg-gradient-to-r from-transparent via-signal to-transparent shadow-[0_8px_30px_rgba(246,224,75,.35)]" />
        <p className="mt-2 text-xs uppercase tracking-[0.4em] text-mute">Màn hình</p>
      </div>
      <div className="overflow-x-auto pb-2">
        <div className="mx-auto w-max space-y-2 [--seat:1.75rem] sm:[--seat:2rem]" role="grid" aria-label="Sơ đồ ghế">
          {rows.map(([row, list]) => (
            <div key={row} role="row" className="flex items-center gap-2">
              <span className="w-5 text-center text-xs font-bold text-mute" aria-hidden="true">{row}</span>
              <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${maxCols}, var(--seat))` }}>
                {list.map((s) => {
                  const sel = selected.has(s.id);
                  const disabled = !sel && s.state !== 'AVAILABLE';
                  return (
                    <button key={s.id} role="gridcell" type="button" disabled={disabled} aria-pressed={sel}
                      aria-label={`Ghế ${s.row}${s.number}, ${SEAT_LABEL[s.type]}, ${vnd(s.price)}, ${sel ? 'đang chọn' : STATE_TEXT[s.state]}`}
                      onClick={() => onToggle(s)}
                      className={`h-8 rounded-md border text-[11px] font-semibold transition ${s.type === 'COUPLE' ? 'col-span-2' : ''} ${seatClass(s, sel)}`}>
                      {s.row}{s.number}
                    </button>
                  );
                })}
              </div>
              <span className="w-5 text-center text-xs font-bold text-mute" aria-hidden="true">{row}</span>
            </div>
          ))}
        </div>
      </div>
      <ul className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-mute" aria-label="Chú thích">
        {[
          ['border-fg/40', 'Ghế thường'], ['border-[#e2a3ff]', 'Ghế VIP'], ['border-[#ff8fb1]', 'Ghế đôi'],
          ['bg-signal border-signal', 'Đang chọn'], ['bg-[repeating-linear-gradient(45deg,#3a3f6a_0_4px,#2a2f55_4px_8px)] border-transparent', 'Người khác đang giữ'],
          ['bg-indigo/40 border-indigo', 'Bạn đang giữ'], ['bg-fg/10 border-transparent', 'Đã bán'],
        ].map(([c, l]) => <li key={l} className="flex items-center gap-2"><span className={`h-4 w-5 rounded border ${c}`} />{l}</li>)}
      </ul>
    </div>
  );
}

export function SeatSelectionPage() {
  const routeParams = useParams();
  const [qs] = useSearchParams();
  const showtimeId = qs.get('showtime') ?? routeParams.showtimeId;
  // Cinema the customer chose before picking this showtime; the backend rejects a mismatch.
  const params = qs;
  const chosenCinema = params.get('cinema') ? Number(params.get('cinema')) : undefined;
  const { user } = useAuth();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [msg, setMsg] = useState<string>();
  const map = useQuery({
    queryKey: ['seatmap', showtimeId, user?.id],
    queryFn: () => api<SeatMap>(`/api/showtimes/${showtimeId}/seats`),
    refetchInterval: 15_000,
  });
  // Drop selections that became unavailable after a refresh.
  useEffect(() => {
    if (!map.data) return;
    setSelected((prev) => {
      const next = new Set([...prev].filter((id) => map.data!.seats.find((s) => s.id === id)?.state === 'AVAILABLE'));
      if (next.size !== prev.size) setMsg('Một số ghế bạn chọn vừa được người khác giữ, đã bỏ khỏi lựa chọn.');
      return next;
    });
  }, [map.data]);
  const hold = useMutation({
    mutationFn: () => api<Booking>('/api/bookings/hold', { method: 'POST', json: { showtimeId: Number(showtimeId), seatIds: [...selected], cinemaId: chosenCinema } }),
    onSuccess: (b) => nav(`/booking/combos?booking=${b.id}`),
    onError: (e) => { setMsg(e instanceof ApiError ? e.message : 'Không giữ được ghế'); qc.invalidateQueries({ queryKey: ['seatmap', showtimeId] }); },
  });

  if (map.isLoading) return <div className={wrap}><Loading label="Đang tải sơ đồ ghế…" /></div>;
  if (map.error) return <div className={wrap}><ErrorBox error={map.error} onRetry={() => map.refetch()} /></div>;
  const m = map.data!;
  const picked = m.seats.filter((s) => selected.has(s.id));
  const total = picked.reduce((n, s) => n + s.price, 0);
  const toggle = (s: SeatView) => {
    setMsg(undefined);
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(s.id)) next.delete(s.id);
      else if (next.size >= MAX_SEATS) { setMsg(`Tối đa ${MAX_SEATS} ghế mỗi đơn.`); return prev; }
      else next.add(s.id);
      return next;
    });
  };

  return (
    <div className="mx-auto max-w-[980px] px-4 py-8">
      <BookingSteps current={2} />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-mute" data-testid="seat-venue">
            <Link to={`/cinemas/${m.showtime.cinemaId}`} className="hover:text-signal">{m.showtime.cinemaName}</Link> · {m.showtime.hallName} · {m.showtime.hallType}
          </p>
          {m.showtime.cinemaAddress && <p className="text-xs text-fg/55" data-testid="seat-address">{m.showtime.cinemaAddress}</p>}
          {chosenCinema !== undefined && chosenCinema !== m.showtime.cinemaId && (
            <p className="mt-1 text-sm text-warn" role="alert">Suất này thuộc {m.showtime.cinemaName}, không phải rạp bạn đã chọn. Hãy chọn lại suất tại rạp mong muốn.</p>
          )}
          <h1 className="display text-3xl sm:text-4xl">{m.showtime.movieTitle}</h1>
          <p className="mt-1 text-signal">{time(m.showtime.startsAt)} · <span className="capitalize">{dateLong(m.showtime.startsAt)}</span></p>
        </div>
        <button className="btn-ghost" onClick={() => map.refetch()} disabled={map.isFetching}>{map.isFetching ? 'Đang làm mới…' : 'Làm mới ghế'}</button>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="card min-w-0 p-3 sm:p-6"><SeatMapView map={m} selected={selected} onToggle={toggle} /></section>
        <aside className="card h-fit p-5" aria-live="polite">
          <h2 className="display text-xl">Ghế đã chọn</h2>
          {picked.length === 0 ? <p className="mt-3 text-sm text-mute">Chưa chọn ghế nào.</p> : (
            <ul className="mt-3 space-y-1.5 text-sm">
              {picked.map((s) => <li key={s.id} className="flex justify-between"><span>{s.row}{s.number} · {SEAT_LABEL[s.type]}</span><span>{vnd(s.price)}</span></li>)}
            </ul>
          )}
          <div className="mt-4 flex justify-between border-t border-fg/10 pt-3 font-bold"><span>Tạm tính</span><span className="text-signal">{vnd(total)}</span></div>
          <p className="mt-3 text-xs text-mute">Giá vé: thường {vnd(m.prices.STANDARD)} · VIP {vnd(m.prices.VIP)} · đôi {vnd(m.prices.COUPLE)}</p>
          {msg && <p className="mt-3 text-sm text-warn" role="alert">{msg}</p>}
          {user ? (
            <button className="btn-signal mt-4 w-full" disabled={picked.length === 0 || hold.isPending} onClick={() => hold.mutate()}>
              {hold.isPending ? 'Đang giữ ghế…' : 'Giữ ghế & tiếp tục'}
            </button>
          ) : (
            <Link className="btn-signal mt-4 w-full" to={`/login?next=${encodeURIComponent(`/booking/seats?showtime=${showtimeId}`)}`}>Đăng nhập để giữ ghế</Link>
          )}
          <p className="mt-2 text-xs text-mute">Ghế được giữ tạm trên máy chủ trong vài phút.</p>
        </aside>
      </div>
    </div>
  );
}

function useCountdown(b?: Booking) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (!b) return 0;
  // Server-authoritative: correct for client clock skew using serverTime from the same response.
  const skew = new Date(b.serverTime).getTime() - Date.now();
  return Math.max(0, Math.floor((new Date(b.holdExpiresAt).getTime() - (now + skew)) / 1000));
}

export const STEPS = ['Suất chiếu', 'Ghế', 'Bắp nước', 'Thanh toán', 'Vé'];

/** Booking progress; the current step is announced to assistive tech. */
export function BookingSteps({ current }: { current: number }) {
  return (
    <ol tabIndex={0} className="mb-6 flex gap-1 overflow-x-auto text-xs font-semibold sm:text-sm" aria-label="Các bước đặt vé">
      {STEPS.map((l, i) => (
        <li key={l} aria-current={i + 1 === current ? 'step' : undefined}
          className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-2 ${i + 1 === current ? 'border-signal text-signal' : i + 1 < current ? 'border-fg/30 text-fg' : 'border-fg/10 text-mute'}`}>
          <span className={`grid h-5 w-5 place-items-center rounded-full text-[11px] ${i + 1 <= current ? 'bg-signal text-signal-ink' : 'bg-fg/10'}`}>{i + 1}</span>{l}
        </li>
      ))}
    </ol>
  );
}

export function CheckoutPage({ step = 'payment' }: { step?: 'combos' | 'payment' }) {
  const [params] = useSearchParams();
  const id = params.get('booking');
  const nav = useNavigate();
  const qc = useQueryClient();
  const booking = useQuery({ queryKey: ['booking', id], queryFn: () => api<Booking>(`/api/bookings/${id}`), enabled: !!id });
  const demo = useQuery({ queryKey: ['demo-payments'], queryFn: () => api<{ enabled: boolean }>('/api/demo-payments/config') }).data?.enabled === true;
  const menu = useQuery({ queryKey: ['concessions'], queryFn: () => api<Concession[]>('/api/concessions') });
  const [qty, setQty] = useState<Record<number, number>>({});
  const [idemKey] = useState(() => crypto.randomUUID());
  const [voucher, setVoucher] = useState('');
  const applyVoucher = useMutation({
    mutationFn: (code: string) => api<Booking>(`/api/bookings/${id}/voucher`, { method: 'POST', json: { code } }),
    onSuccess: (b) => qc.setQueryData(['booking', id], b),
  });
  const left = useCountdown(booking.data);

  useEffect(() => {
    if (booking.data) setQty(Object.fromEntries(booking.data.concessions.map((c) => [c.concessionId, c.quantity])));
  }, [booking.data?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveItems = useMutation({
    mutationFn: (items: Record<number, number>) => api<Booking>(`/api/bookings/${id}/concessions`, {
      method: 'PUT', json: { items: Object.entries(items).filter(([, q]) => q > 0).map(([k, q]) => ({ concessionId: Number(k), quantity: q })) },
    }),
    onSuccess: (b) => qc.setQueryData(['booking', id], b),
    onError: () => { if (booking.data) setQty(Object.fromEntries(booking.data.concessions.map((c) => [c.concessionId, c.quantity]))); },
  });
  const pay = useMutation({
    mutationFn: (outcome: 'SUCCESS' | 'FAILED' | 'TIMEOUT' | 'CANCELLED') => (outcome === 'CANCELLED' ? api<Booking>(`/api/bookings/${id}/cancel`, { method: 'POST' }) : api<Booking>(`/api/demo-payments/${id}/simulate`, {
      method: 'POST', json: { outcome }, headers: { 'Idempotency-Key': `${idemKey}-${outcome}` },
    })),
    onSuccess: (b) => {
      qc.setQueryData(['booking', id], b);
      qc.invalidateQueries({ queryKey: ['seatmap'] });
      if (b.status === 'CONFIRMED') nav(`/booking/success?booking=${b.id}`);
    },
  });
  const free = useMutation({
    mutationFn: () => api<Booking>(`/api/bookings/${id}/confirm-free`, { method: 'POST' }),
    onSuccess: (b) => { qc.setQueryData(['booking', id], b); nav(`/booking/success?booking=${b.id}`); },
  });

  if (!id) return <div className={wrap}><Empty title="Chưa có đơn để thanh toán"><Link className="text-signal" to="/movies">Chọn phim</Link></Empty></div>;
  if (booking.isLoading) return <div className={wrap}><Loading /></div>;
  if (booking.error) return <div className={wrap}><ErrorBox error={booking.error} /></div>;
  const b = booking.data!;
  const expired = b.status === 'PENDING_PAYMENT' && left === 0;
  const change = (cid: number, d: number) => {
    const next = { ...qty, [cid]: Math.max(0, Math.min(20, (qty[cid] ?? 0) + d)) };
    setQty(next);
    saveItems.mutate(next);
  };

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-8">
      <BookingSteps current={step === 'combos' ? 3 : 4} />
      <PageTitle>{step === 'combos' ? 'Chọn bắp nước' : 'Thanh toán demo'}</PageTitle>
      {b.status === 'PENDING_PAYMENT' && (
        <div className={`mb-6 rounded-lg border p-3 text-sm ${expired ? 'border-bad/50 bg-bad/10' : 'border-signal/40 bg-signal/10'}`} role="timer" aria-live="off">
          {expired ? 'Thời gian giữ ghế đã hết. Vui lòng chọn lại ghế.' : <>Ghế được giữ còn <strong className="text-signal">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</strong> (theo giờ máy chủ)</>}
        </div>
      )}
      {b.status !== 'PENDING_PAYMENT' && (
        <div className="mb-6 flex items-center gap-3"><StatusBadge status={b.status} />
          {b.status === 'CONFIRMED' ? <Link className="text-signal" to={`/booking/success?booking=${b.id}`}>Xem vé</Link> : <Link className="text-signal" to={`/booking/seats?showtime=${b.showtimeId}`}>Chọn lại ghế</Link>}
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="card flex gap-4 p-5">
            <Poster movie={{ title: b.movieTitle, posterHue: b.posterHue, posterUrl: b.posterUrl, ageRating: b.ageRating, format: '' }} bare className="w-24 shrink-0" />
            <div className="text-sm">
              <h2 className="display text-2xl">{b.movieTitle}</h2>
              <p className="mt-1 text-mute">{b.cinemaName} · {b.hallName}</p>
              <p className="text-signal">{dateTime(b.startsAt)}</p>
              <p className="mt-2">Ghế: <strong>{b.seats.map((s) => s.label).join(', ')}</strong></p>
              <p className="text-xs text-mute">Mã đơn {b.reference}</p>
            </div>
          </section>
          {step === 'combos' && <section className="card p-5">
            <h2 className="display text-xl">Bắp nước (tuỳ chọn)</h2>
            {menu.isLoading ? <Loading /> : (
              <ul className="mt-3 divide-y divide-fg/10">
                {menu.data?.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1"><p className="font-semibold">{c.name}</p><p className="text-xs text-mute">{c.description} · {vnd(c.price)}</p></div>
                    <div className="flex items-center gap-2">
                      <button className="btn-ghost h-8 w-8 p-0" aria-label={`Bớt ${c.name}`} disabled={!qty[c.id] || b.status !== 'PENDING_PAYMENT'} onClick={() => change(c.id, -1)}>−</button>
                      <span className="w-6 text-center" aria-label={`Số lượng ${c.name}`}>{qty[c.id] ?? 0}</span>
                      <button className="btn-ghost h-8 w-8 p-0" aria-label={`Thêm ${c.name}`} disabled={b.status !== 'PENDING_PAYMENT'} onClick={() => change(c.id, 1)}>+</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {saveItems.error && <ErrorBox error={saveItems.error} />}
          </section>}
          {step === 'payment' && b.status === 'PENDING_PAYMENT' && (
            <section className="card p-5" aria-labelledby="voucher-h">
              <h2 id="voucher-h" className="display text-xl">Mã ưu đãi (sandbox)</h2>
              <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); applyVoucher.mutate(voucher.trim()); }}>
                <label htmlFor="voucher" className="sr-only">Mã ưu đãi</label>
                <input id="voucher" className="field" placeholder="VD: WELCOME30" value={voucher} onChange={(e) => setVoucher(e.target.value.toUpperCase())} maxLength={30} />
                <button className="btn-ghost shrink-0" disabled={applyVoucher.isPending || expired}>Áp dụng</button>
                {b.voucherCode && <button type="button" className="btn-ghost shrink-0" onClick={() => { setVoucher(''); applyVoucher.mutate(''); }}>Bỏ mã</button>}
              </form>
              {b.voucherCode && <p className="mt-2 text-sm text-ok" role="status">Đã áp dụng {b.voucherCode}: −{vnd(b.discount)}</p>}
              {applyVoucher.error && <p className="mt-2 text-sm text-bad" role="alert">{(applyVoucher.error as Error).message}</p>}
              <p className="mt-2 text-xs text-mute">Mã thử: WELCOME30, SVSANDBOX. Không phải mã khuyến mãi thật.</p>
            </section>
          )}
        </div>
        <aside className="card h-fit p-5">
          <h2 className="display text-xl">Tổng đơn</h2>
          <ul className="mt-3 space-y-1.5 text-sm">
            {b.seats.map((s) => <li key={s.seatId} className="flex justify-between"><span>Ghế {s.label} · {SEAT_LABEL[s.type]}</span><span>{vnd(s.price)}</span></li>)}
            {b.concessions.map((c) => <li key={c.concessionId} className="flex justify-between"><span>{c.name} × {c.quantity}</span><span>{vnd(c.unitPrice * c.quantity)}</span></li>)}
            {b.discount > 0 && <li className="flex justify-between text-ok"><span>Ưu đãi {b.voucherCode}</span><span>−{vnd(b.discount)}</span></li>}
          </ul>
          <div className="mt-4 flex justify-between border-t border-fg/10 pt-3 text-lg font-bold"><span>Tổng</span><span className="text-signal" data-testid="total">{vnd(b.total)}</span></div>
          {step === 'combos' ? (
            <div className="mt-5 space-y-2">
              <button className="btn-signal w-full" disabled={b.status !== 'PENDING_PAYMENT' || expired || saveItems.isPending} onClick={() => nav(`/booking/payment?booking=${b.id}`)}>Tiếp tục thanh toán</button>
              <button className="btn-ghost w-full text-bad" disabled={b.status !== 'PENDING_PAYMENT' || pay.isPending} onClick={() => pay.mutate('CANCELLED')}>Huỷ & trả ghế</button>
            </div>
          ) : (
          <div className="mt-5 space-y-2">
            <MomoReturnNotice bookingId={b.id} />
            <MomoPayButton b={b} disabled={b.status !== 'PENDING_PAYMENT' || expired || pay.isPending || saveItems.isPending} />
            {b.total === 0 && b.status === 'PENDING_PAYMENT' && <button className="btn-signal w-full" disabled={expired || free.isPending} onClick={() => free.mutate()}>Xác nhận đơn 0đ</button>}
            {free.error && <p className="text-sm text-bad" role="alert">{(free.error as Error).message}</p>}
            {demo && <>
            <p className="pt-2 text-center text-xs text-mute">hoặc</p>
            <DemoNotice>Cổng thanh toán mô phỏng. Không nhập và không lưu thông tin thẻ; không có tiền thật được chuyển.</DemoNotice>
            <button className="btn-signal w-full" disabled={b.status !== 'PENDING_PAYMENT' || expired || pay.isPending || saveItems.isPending} onClick={() => pay.mutate('SUCCESS')}>
              {pay.isPending ? 'Đang xử lý…' : 'Mô phỏng thanh toán thành công'}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button className="btn-ghost" disabled={b.status !== 'PENDING_PAYMENT' || expired || pay.isPending} onClick={() => pay.mutate('FAILED')}>Mô phỏng thất bại</button>
              <button className="btn-ghost" disabled={b.status !== 'PENDING_PAYMENT' || expired || pay.isPending} onClick={() => pay.mutate('TIMEOUT')}>Mô phỏng hết thời gian</button>
            </div>
            </>}
            <Link className="btn-ghost w-full" to={`/booking/combos?booking=${b.id}`}>Quay lại bắp nước</Link>
            <button className="btn-ghost w-full text-bad" disabled={b.status !== 'PENDING_PAYMENT' || pay.isPending} onClick={() => pay.mutate('CANCELLED')}>Huỷ & trả ghế</button>
          </div>
          )}
          {pay.isSuccess && pay.data.status === 'PENDING_PAYMENT' && <p className="mt-3 text-sm text-warn" role="alert">{pay.variables === 'TIMEOUT' ? 'Cổng thanh toán mô phỏng không phản hồi.' : 'Thanh toán thất bại.'} Ghế vẫn được giữ đến hết thời gian, bạn có thể thử lại.</p>}
          {pay.error && <ErrorBox error={pay.error} />}
        </aside>
      </div>
    </div>
  );
}

export function TicketCard({ t }: { t: { code: string; seat: string; status: string; movieTitle: string; cinemaName: string; hallName: string; startsAt: string; ref: string } }) {
  return (
    <article className="card relative flex flex-col gap-4 overflow-hidden p-4 sm:flex-row sm:items-center" data-testid="demo-ticket">
      <p className="absolute inset-x-0 top-0 bg-fg px-3 py-1 text-center text-[11px] font-bold tracking-wide text-paper">DEMO TICKET — NOT VALID FOR CINEMA ADMISSION</p>
      <div className="h-5 sm:hidden" aria-hidden="true" />
      <div className="mt-5 rounded-lg bg-paper p-2 self-start">
        <QRCodeSVG value={t.code} size={112} level="M" aria-label={`Mã QR vé ghế ${t.seat}`} />
      </div>
      <div className="min-w-0 flex-1 text-sm">
        <div className="flex flex-wrap items-center gap-2"><h3 className="display text-xl">{t.movieTitle}</h3><StatusBadge status={t.status} /></div>
        <p className="text-mute">{t.cinemaName} · {t.hallName}</p>
        <p className="text-signal">{dateTime(t.startsAt)} · Ghế <strong>{t.seat}</strong></p>
        <p className="mt-1 break-all font-mono text-[11px] text-mute">{t.code}</p>
        <p className="text-xs text-mute">Đơn {t.ref}</p>
      </div>
    </article>
  );
}

export function BookingSuccessPage() {
  const { bookingId: routeId } = useParams();
  const [qs] = useSearchParams();
  const bookingId = qs.get('booking') ?? routeId;
  const q = useQuery({ queryKey: ['booking', bookingId], queryFn: () => api<Booking>(`/api/bookings/${bookingId}`) });
  if (q.isLoading) return <div className={wrap}><Loading /></div>;
  if (q.error) return <div className={wrap}><ErrorBox error={q.error} /></div>;
  const b = q.data!;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <BookingSteps current={5} />
      <p className="text-sm font-semibold text-ok">✓ Đặt vé thành công (sandbox)</p>
      <PageTitle sub={`Mã đơn ${b.reference} · Tổng ${vnd(b.total)}`}>Vé điện tử của bạn</PageTitle>
      <div className="space-y-3">
        {b.tickets.map((t) => <TicketCard key={t.id} t={{ ...t, movieTitle: b.movieTitle, cinemaName: b.cinemaName, hallName: b.hallName, startsAt: b.startsAt, ref: b.reference }} />)}
      </div>
      <div className="mt-6"><DemoNotice>Vé mô phỏng, không có giá trị vào rạp. Mã QR chỉ dùng cho màn soát vé của sandbox.</DemoNotice></div>
      <div className="mt-6 flex gap-3"><Link className="btn-signal" to="/profile/bookings">Lịch sử đặt vé</Link><Link className="btn-ghost" to="/">Về trang chủ</Link></div>
    </div>
  );
}

export function MyTicketsPage({ initialTab = 'upcoming' }: { initialTab?: 'upcoming' | 'past' | 'orders' }) {
  const [tab, setTab] = useState<'upcoming' | 'past' | 'orders'>(initialTab);
  const qc = useQueryClient();
  const refund = useMutation({
    mutationFn: (bid: number) => api<Booking>(`/api/bookings/${bid}/refund`, { method: 'POST' }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['my-bookings'] }); qc.invalidateQueries({ queryKey: ['my-tickets'] }); },
  });
  const tickets = useQuery({ queryKey: ['my-tickets'], queryFn: () => api<TicketView[]>('/api/my/tickets') });
  const bookings = useQuery({ queryKey: ['my-bookings'], queryFn: () => api<Booking[]>('/api/my/bookings') });
  const now = Date.now();
  const list = (tickets.data ?? []).filter((t) => (tab === 'upcoming' ? new Date(t.endsAt).getTime() > now : new Date(t.endsAt).getTime() <= now));
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <PageTitle>Vé của tôi</PageTitle>
      {refund.error && <ErrorBox error={refund.error} />}
      <div role="tablist" className="mb-6 flex gap-1 border-b border-fg/10">
        {([['upcoming', 'Sắp xem'], ['past', 'Đã qua'], ['orders', 'Lịch sử đơn']] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`min-h-10 border-b-4 px-4 py-2 font-semibold ${tab === k ? 'border-signal text-signal' : 'border-transparent text-fg/70'}`}>{l}</button>
        ))}
      </div>
      {tab === 'orders' ? (
        bookings.isLoading ? <Loading /> : bookings.error ? <ErrorBox error={bookings.error} /> : bookings.data!.length === 0 ? <Empty title="Chưa có đơn nào" /> : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead className="text-left text-mute"><tr><th className="p-3">Mã</th><th>Phim</th><th>Suất</th><th>Ghế</th><th>Tổng</th><th>Trạng thái</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
              <tbody>
                {bookings.data!.map((b) => (
                  <tr key={b.id} className="border-t border-fg/10">
                    <td className="p-3 font-mono">{b.status === 'PENDING_PAYMENT' ? <Link className="text-signal" to={`/booking/payment?booking=${b.id}`}>{b.reference}</Link> : b.status === 'CONFIRMED' ? <Link className="text-signal" to={`/booking/success?booking=${b.id}`}>{b.reference}</Link> : b.reference}</td>
                    <td>{b.movieTitle}</td><td>{dateTime(b.startsAt)}</td><td>{b.seats.map((s) => s.label).join(', ')}</td><td>{vnd(b.total)}</td><td><StatusBadge status={b.status} /></td>
                    <td className="pr-3">{b.status === 'CONFIRMED' && new Date(b.startsAt).getTime() - Date.now() > 2 * 3600_000 && (
                      <button className="text-xs font-semibold text-signal underline" disabled={refund.isPending}
                        onClick={() => { if (window.confirm(`Hoàn tiền mô phỏng cho đơn ${b.reference}? Ghế sẽ được trả lại.`)) refund.mutate(b.id); }}>Hoàn tiền (demo)</button>)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : tickets.isLoading ? <Loading /> : tickets.error ? <ErrorBox error={tickets.error} /> : list.length === 0 ? (
        <Empty title={tab === 'upcoming' ? 'Chưa có vé sắp xem' : 'Chưa có vé đã qua'}><Link className="text-signal" to="/booking">Đặt vé ngay</Link></Empty>
      ) : (
        <div className="space-y-3">
          {list.map((t) => <TicketCard key={t.ticketId} t={{ code: t.code, seat: t.seat, status: t.ticketStatus, movieTitle: t.movieTitle, cinemaName: t.cinemaName, hallName: t.hallName, startsAt: t.startsAt, ref: t.bookingReference }} />)}
        </div>
      )}
    </div>
  );
}
