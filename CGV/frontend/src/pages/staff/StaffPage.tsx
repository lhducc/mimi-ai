import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Booking, type VerifyResult } from '../../api/client';
import { ErrorBox, Loading, PageTitle, StatusBadge } from '../../components/ui';
import { dateTime, time, vnd } from '../../lib/format';

interface TodayShow { id: number; movieTitle: string; cinemaName: string; hallName: string; startsAt: string; sold: number; redeemed: number }

const RESULT_TEXT: Record<string, string> = {
  VALID: 'Vé hợp lệ – chưa soát', REDEEMED: 'Đã soát vé thành công', ALREADY_USED: 'Vé đã được soát trước đó',
  CANCELLED: 'Vé đã bị huỷ', EXPIRED: 'Suất chiếu đã kết thúc', TOO_EARLY: 'Chưa đến giờ soát vé (mở trước giờ chiếu 60 phút)', NOT_FOUND: 'Không tìm thấy mã vé',
};

export function StaffTicketsPage() {
  const qc = useQueryClient();
  const [code, setCode] = useState('');
  const [ref, setRef] = useState('');
  const verify = useMutation({ mutationFn: (c: string) => api<VerifyResult>('/api/staff/tickets/verify', { method: 'POST', json: { code: c } }) });
  const redeem = useMutation({
    mutationFn: (c: string) => api<VerifyResult>('/api/staff/tickets/redeem', { method: 'POST', json: { code: c } }),
    onSuccess: (r) => { verify.reset(); qc.invalidateQueries({ queryKey: ['staff-today'] }); if (ref) lookup.refetch(); return r; },
  });
  const lookup = useQuery({ queryKey: ['staff-booking', ref], queryFn: () => api<Booking>(`/api/staff/bookings/${encodeURIComponent(ref)}`), enabled: false, retry: false });
  const today = useQuery({ queryKey: ['staff-today'], queryFn: () => api<TodayShow[]>('/api/staff/showtimes/today'), refetchInterval: 30_000 });
  const result = redeem.data ?? verify.data;
  const ok = result && (result.result === 'VALID' || result.result === 'REDEEMED');

  const submit = (e: FormEvent) => { e.preventDefault(); redeem.reset(); if (code.trim()) verify.mutate(code.trim()); };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8">
      <PageTitle sub="Nhập hoặc quét mã vé (máy quét mã vạch hoạt động như bàn phím). Kết quả luôn lấy từ máy chủ.">Soát vé</PageTitle>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className="card p-5">
            <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
              <label htmlFor="code" className="sr-only">Mã vé</label>
              <input id="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="CGV-xxxxxxxx" className="field font-mono" autoFocus autoComplete="off" />
              <button className="btn-violet" disabled={verify.isPending}>Kiểm tra</button>
            </form>
            {(verify.error || redeem.error) && <ErrorBox error={verify.error ?? redeem.error} />}
            {result && (
              <div className={`mt-4 rounded-lg border p-4 ${ok ? 'border-ok/50 bg-ok/10' : 'border-bad/50 bg-bad/10'}`} role="status" data-testid="verify-result">
                <p className="text-lg font-bold">{RESULT_TEXT[result.result]}</p>
                {result.ticket && (
                  <div className="mt-2 text-sm">
                    <p><strong>{result.ticket.movieTitle}</strong> · {result.ticket.cinemaName} · {result.ticket.hallName}</p>
                    <p>{dateTime(result.ticket.startsAt)} · Ghế <strong>{result.ticket.seat}</strong> ({result.ticket.ticketType}) · Đơn {result.ticket.bookingReference}</p>
              {(result.ticket as { requiresCounterVerification?: boolean }).requiresCounterVerification && (
                <p className="rounded border border-warn/50 bg-warn/10 px-2.5 py-1 text-xs font-semibold text-warn">
                  Đơn toàn vé trẻ em (CHILD) — yêu cầu xác minh độ tuổi / điều kiện đi kèm tại quầy.
                </p>
              )}
                    {result.ticket.redeemedAt && <p className="text-mute">Soát lúc {dateTime(result.ticket.redeemedAt)}</p>}
                  </div>
                )}
                {result.result === 'VALID' && (
                  <button className="btn-signal mt-3" disabled={redeem.isPending} onClick={() => redeem.mutate(result.ticket!.code)}>Xác nhận cho vào (đánh dấu đã dùng)</button>
                )}
              </div>
            )}
          </section>
          <section className="card p-5">
            <h2 className="font-semibold">Tra cứu theo mã đơn</h2>
            <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (ref.trim()) lookup.refetch(); }}>
              <label htmlFor="ref" className="sr-only">Mã đơn</label>
              <input id="ref" value={ref} onChange={(e) => setRef(e.target.value.toUpperCase())} placeholder="NMXXXXXX" className="field font-mono" />
              <button className="btn-ghost">Tìm</button>
            </form>
            {lookup.isFetching && <Loading />}
            {lookup.error && <ErrorBox error={lookup.error} />}
            {lookup.data && (
              <div className="mt-4 text-sm">
                <div className="flex items-center gap-2"><strong>{lookup.data.reference}</strong><StatusBadge status={lookup.data.status} /></div>
                <p>{lookup.data.movieTitle} · {dateTime(lookup.data.startsAt)} · {lookup.data.hallName}</p>
                <p className="text-mute">{lookup.data.customerName} · Tổng {vnd(lookup.data.total)}</p>
                <ul className="mt-2 space-y-1">
                  {lookup.data.tickets.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-2 rounded border border-fg/10 px-3 py-2">
                      <span>Ghế {t.seat} <StatusBadge status={t.status} /></span>
                      {t.status === 'VALID' && <button className="text-signal" onClick={() => { setCode(t.code); redeem.mutate(t.code); }}>Soát</button>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
        <aside className="card h-fit p-5">
          <h2 className="font-semibold">Suất chiếu hôm nay</h2>
          {today.isLoading ? <Loading /> : today.error ? <ErrorBox error={today.error} /> : today.data!.length === 0 ? <p className="mt-2 text-sm text-mute">Không có suất.</p> : (
            <ul className="mt-3 divide-y divide-fg/10 text-sm">
              {today.data!.map((s) => (
                <li key={s.id} className="flex justify-between gap-2 py-2">
                  <span><span className="font-bold text-signal">{time(s.startsAt)}</span> {s.movieTitle}<br /><span className="text-xs text-mute">{s.cinemaName} · {s.hallName}</span></span>
                  <span className="shrink-0 text-xs text-mute">{s.redeemed}/{s.sold} vào</span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
