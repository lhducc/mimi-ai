import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, type Booking, type Membership, type TicketType } from '../api/client';
import { SEAT_LABEL, vnd } from '../lib/format';

function useBookingMutation<T>(id: number, fn: (v: T) => Promise<Booking>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (b) => { qc.setQueryData(['booking', String(id)], b); qc.invalidateQueries({ queryKey: ['membership'] }); },
  });
}

/** Step: choose a ticket type per seat (adult / student / child / senior). Prices come from the server. */
export function TicketTypeSection({ b }: { b: Booking }) {
  const types = useQuery({ queryKey: ['ticket-types'], queryFn: () => api<TicketType[]>('/api/ticket-types'), staleTime: 3600_000 });
  const save = useBookingMutation(b.id, (seats: Record<number, string>) => api<Booking>(`/api/bookings/${b.id}/ticket-types`, { method: 'PUT', json: { seats } }));
  const editable = b.status === 'PENDING_PAYMENT';
  return (
    <section className="card p-5" aria-labelledby="tt-h">
      <h2 id="tt-h" className="display text-xl">Loại vé</h2>
      <ul className="mt-3 divide-y divide-fg/10">
        {b.seats.map((s) => (
          <li key={s.seatId} className="flex flex-wrap items-center gap-3 py-3">
            <span className="w-28 font-semibold">Ghế {s.label}<span className="block text-xs font-normal text-mute">{SEAT_LABEL[s.type]}</span></span>
            <label className="sr-only" htmlFor={`tt-${s.seatId}`}>Loại vé ghế {s.label}</label>
            <select id={`tt-${s.seatId}`} className="field w-auto flex-1" value={s.ticketType} disabled={!editable || save.isPending}
              onChange={(e) => save.mutate({ [s.seatId]: e.target.value })}>
              {types.data?.map((t) => <option key={t.code} value={t.code}>{t.name}{t.discountPct ? ` (−${t.discountPct}%)` : ''}</option>)}
            </select>
            <span className="w-24 text-right">{s.price !== s.basePrice && <s className="mr-1 text-xs text-mute">{vnd(s.basePrice)}</s>}{vnd(s.price)}</span>
          </li>
        ))}
      </ul>
      {types.data?.some((t) => t.requiresId) && <p className="mt-2 text-xs text-mute">Vé ưu đãi cần xuất trình giấy tờ phù hợp khi soát vé.</p>}
      {save.error && <p className="mt-2 text-sm text-bad" role="alert">{(save.error as ApiError).message}</p>}
    </section>
  );
}

/** Step: voucher code and loyalty points. All validation happens on the server. */
export function DiscountSection({ b }: { b: Booking }) {
  const [code, setCode] = useState('');
  const editable = b.status === 'PENDING_PAYMENT';
  const membership = useQuery({ queryKey: ['membership'], queryFn: () => api<Membership>('/api/me/membership') });
  const apply = useBookingMutation(b.id, (c: string) => api<Booking>(`/api/bookings/${b.id}/voucher`, { method: 'PUT', json: { code: c } }));
  const remove = useBookingMutation(b.id, () => api<Booking>(`/api/bookings/${b.id}/voucher`, { method: 'DELETE' }));
  const points = useBookingMutation(b.id, (p: number) => api<Booking>(`/api/bookings/${b.id}/points`, { method: 'PUT', json: { points: p } }));
  const [pts, setPts] = useState(String(b.pointsUsed || ''));
  const balance = membership.data?.points ?? 0;
  return (
    <section className="card p-5" aria-labelledby="disc-h">
      <h2 id="disc-h" className="display text-xl">Ưu đãi</h2>
      <div className="mt-3">
        <label className="label" htmlFor="voucher">Mã voucher</label>
        {b.voucherCode ? (
          <div className="flex items-center justify-between rounded-md border border-ok/40 bg-ok/10 px-3 py-2 text-sm" data-testid="voucher-applied">
            <span><strong>{b.voucherCode}</strong> · giảm {vnd(b.discountTotal)}</span>
            {editable && <button className="text-bad" onClick={() => remove.mutate(undefined)}>Bỏ</button>}
          </div>
        ) : (
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (code.trim()) apply.mutate(code.trim()); }}>
            <input id="voucher" className="field uppercase" value={code} onChange={(e) => setCode(e.target.value)} placeholder="VD: CGV20" disabled={!editable} autoComplete="off" />
            <button className="btn-ghost" disabled={!editable || apply.isPending}>Áp dụng</button>
          </form>
        )}
        {apply.error && <p className="mt-1 text-sm text-bad" role="alert" data-testid="voucher-error">{(apply.error as ApiError).message}</p>}
        <Link to="/promotions" className="mt-1 inline-block text-xs text-signal">Xem mã khuyến mãi đang có</Link>
      </div>
      <div className="mt-5">
        <label className="label" htmlFor="points">Dùng điểm (có {balance} điểm · 1 điểm = 1.000đ)</label>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); points.mutate(Number(pts || 0)); }}>
          <input id="points" className="field" type="number" min={0} value={pts} onChange={(e) => setPts(e.target.value)} disabled={!editable || balance === 0} />
          <button className="btn-ghost" disabled={!editable || balance === 0 || points.isPending}>Dùng</button>
        </form>
        {points.error && <p className="mt-1 text-sm text-bad" role="alert">{(points.error as ApiError).message}</p>}
      </div>
    </section>
  );
}

export function TotalsBreakdown({ b }: { b: Booking }) {
  return (
    <>
      {b.discountTotal > 0 && <li className="flex justify-between text-ok"><span>Voucher {b.voucherCode}</span><span>−{vnd(b.discountTotal)}</span></li>}
      {b.pointsUsed > 0 && <li className="flex justify-between text-ok"><span>Dùng {b.pointsUsed} điểm</span><span>−{vnd(b.pointsUsed * 1000)}</span></li>}
    </>
  );
}

export function RefundButton({ b }: { b: Booking }) {
  const qc = useQueryClient();
  const refund = useMutation({
    mutationFn: () => api<Booking>(`/api/bookings/${b.id}/refund`, { method: 'POST' }),
    onSuccess: () => { qc.invalidateQueries(); },
  });
  if (b.status !== 'CONFIRMED' || new Date(b.startsAt).getTime() - Date.now() < 60 * 60_000) return null;
  return (
    <>
      <button className="text-bad hover:underline" disabled={refund.isPending}
        onClick={() => confirm(`Hoàn đơn ${b.reference}? Ghế sẽ được trả lại, điểm và voucher được hoàn (mô phỏng).`) && refund.mutate()}>
        Hoàn vé
      </button>
      {refund.error && <span className="ml-2 text-xs text-bad">{(refund.error as ApiError).message}</span>}
    </>
  );
}
