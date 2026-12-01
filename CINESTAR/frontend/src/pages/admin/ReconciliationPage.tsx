import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import { Empty, ErrorBox, Loading } from '../../components/ui';
import { dateTime, vnd } from '../../lib/format';

interface Row {
  orderId: string; transId: string | null; bookingId: number; reference: string; cinemaName: string; amount: number; paidAmount: number | null;
  status: string; bookingStatus: string; reason: string | null; refundable: boolean; createdAt: string; resolvedAt: string | null;
}
interface Page { items: Row[]; total: number; page: number; size: number }

/** MoMo payments that were received but could not be applied to a booking. */
export function AdminReconciliation() {
  const [status, setStatus] = useState('NOT_APPLIED');
  const [page, setPage] = useState(0);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['reconciliation', status, page], queryFn: () => api<Page>(`/api/admin/payments/reconciliation?status=${status}&page=${page}&size=20`) });
  const done = useMutation({
    mutationFn: (orderId: string) => api(`/api/admin/payments/reconciliation/${encodeURIComponent(orderId)}/refunded`, { method: 'POST' }),
    onSettled: () => qc.invalidateQueries({ queryKey: ['reconciliation'] }),
  });
  return (
    <div>
      <h1 className="mb-5 text-2xl font-bold">Đối soát thanh toán</h1>
      <p className="mb-4 text-sm text-mute">Giao dịch MoMo đã nhận tiền nhưng không gắn được vào đơn. Hoàn tiền trên cổng MoMo trước, rồi ghi nhận tại đây.</p>
      <label className="sr-only" htmlFor="recon-status">Trạng thái</label>
      <select id="recon-status" className="field mb-4 w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(0); }}>
        <option value="NOT_APPLIED">Cần hoàn tiền</option><option value="REFUNDED">Đã ghi nhận hoàn</option>
      </select>
      {done.error && <ErrorBox error={done.error} />}
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} /> : q.data!.items.length === 0 ? <Empty title="Không có giao dịch" /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[880px] text-sm">
            <thead className="text-left text-mute"><tr><th className="p-3">Đơn</th><th>Mã MoMo</th><th>Rạp</th><th>Số tiền</th><th>Lý do</th><th>Lúc</th><th /></tr></thead>
            <tbody>{q.data!.items.map((r) => (
              <tr key={r.orderId} className="border-t border-white/10">
                <td className="p-3 font-mono">{r.reference}<br /><span className="text-xs text-mute">{r.bookingStatus}</span></td>
                <td>{r.orderId}<br /><span className="text-xs text-mute">{r.transId}</span></td><td>{r.cinemaName}</td>
                <td>{vnd(r.paidAmount ?? r.amount)}</td><td>{r.reason}</td><td>{dateTime(r.createdAt)}</td>
                <td className="pr-3 text-right">{r.refundable
                  ? <button className="text-bad" disabled={done.isPending} onClick={() => confirm(`Xác nhận đã hoàn ${vnd(r.paidAmount ?? r.amount)} cho đơn ${r.reference}?`) && done.mutate(r.orderId)}>Ghi nhận đã hoàn</button>
                  : r.resolvedAt && dateTime(r.resolvedAt)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {q.data && q.data.total > q.data.size && (
        <div className="mt-3 flex gap-2">
          <button className="btn-ghost" disabled={page === 0} onClick={() => setPage(page - 1)}>Trang trước</button>
          <button className="btn-ghost" disabled={(page + 1) * q.data.size >= q.data.total} onClick={() => setPage(page + 1)}>Trang sau</button>
        </div>
      )}
    </div>
  );
}
