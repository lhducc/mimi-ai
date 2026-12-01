import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import { Empty, ErrorBox, Loading } from '../../components/ui';
import { localDay, vnd } from '../../lib/format';

interface Row { label: string; revenue: number; count: number }
interface Analytics {
  totals: { revenue: number; ticketRevenue: number; concessionRevenue: number; discount: number; bookings: number; tickets: number; occupancyPct: number; cancelRatePct: number; refundRatePct: number; newMembers: number };
  byDay: Row[]; byCinema: Row[]; byMovie: Row[]; byHour: Row[]; byPayment: Row[];
}

function Table({ title, head, rows }: { title: string; head: string; rows: Row[] }) {
  return (
    <section className="card min-w-0 overflow-x-auto p-5" tabIndex={0} aria-label={title}>
      <h2 className="font-semibold">{title}</h2>
      {rows.length === 0 ? <p className="mt-3 text-sm text-mute">Chưa có dữ liệu.</p> : (
        <table className="mt-3 w-full text-sm">
          <thead className="text-left text-mute"><tr><th className="py-1">{head}</th><th className="text-right">Đơn</th><th className="text-right">Doanh thu</th></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-white/10"><td className="py-1.5 pr-2">{r.label}</td><td className="text-right">{r.count.toLocaleString('vi-VN')}</td><td className="whitespace-nowrap pl-2 text-right">{vnd(r.revenue)}</td></tr>)}</tbody>
        </table>
      )}
    </section>
  );
}

/** Every number comes from /api/admin/analytics; nothing is computed or hard-coded here. */
export function AdminAnalytics() {
  const [from, setFrom] = useState(localDay(new Date(Date.now() - 6 * 86400000)));
  const [to, setTo] = useState(localDay(new Date()));
  const q = useQuery({ queryKey: ['analytics', from, to], queryFn: () => api<Analytics>(`/api/admin/analytics?from=${from}&to=${to}`), enabled: !!from && !!to });
  const t = q.data?.totals;
  const n = (v: number) => v.toLocaleString('vi-VN');
  return (
    <div>
      <h1 className="mb-5 text-2xl font-bold">Báo cáo</h1>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <label htmlFor="an-from">Từ ngày</label><input id="an-from" type="date" className="field w-auto" value={from} onChange={(e) => setFrom(e.target.value)} />
        <label htmlFor="an-to">đến ngày</label><input id="an-to" type="date" className="field w-auto" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} /> : !t ? <Empty title="Chọn khoảng ngày" /> : (
        <>
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            {([['Tổng doanh thu', vnd(t.revenue)], ['Doanh thu vé', vnd(t.ticketRevenue)], ['Doanh thu bắp nước', vnd(t.concessionRevenue)], ['Giảm giá', vnd(t.discount)], ['Đơn đã thanh toán', n(t.bookings)],
              ['Vé bán', n(t.tickets)], ['Lấp đầy', `${t.occupancyPct}%`], ['Huỷ / hết hạn', `${t.cancelRatePct}%`], ['Hoàn vé', `${t.refundRatePct}%`], ['Thành viên mới', n(t.newMembers)]] as const)
              .map(([l, v]) => <div key={l} className="card p-4"><dt className="text-xs text-mute">{l}</dt><dd className="mt-1 break-words text-lg font-bold">{v}</dd></div>)}
          </dl>
          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <Table title="Doanh thu theo ngày" head="Ngày" rows={q.data!.byDay} />
            <Table title="Phương thức thanh toán" head="Phương thức" rows={q.data!.byPayment} />
            <Table title="Phim bán chạy" head="Phim" rows={q.data!.byMovie} />
            <Table title="Doanh thu theo rạp" head="Rạp" rows={q.data!.byCinema} />
            <Table title="Khung giờ chiếu" head="Giờ" rows={q.data!.byHour} />
          </div>
          <p className="mt-4 text-xs text-mute">Doanh thu tính theo ngày xác nhận, không gồm đơn chưa thanh toán hoặc đã hoàn. Lấp đầy tính theo suất chiếu trong khoảng ngày. Bảng rạp và phim hiện 20 dòng đầu.</p>
        </>
      )}
    </div>
  );
}
