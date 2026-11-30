import { useEffect, useState } from 'react';
import { A, api, items, totalOf, type Order } from '../api';
import { Chip, DELIVERY_STATUS, Drawer, Empty, ErrorBox, Loading, ORDER_STATUS, PageHead, Pager, StatusChip, dt, useDebounced, useFetch, vnd } from '../ui';

interface Cust { id: string | number; name: string; phone: string; email?: string | null; tier?: string; tier_label?: string; points?: number; orders?: number; total_spent?: number; created_at?: string }
interface CustDetail extends Cust {
  recent_orders?: Order[]; orders_list?: Order[]; addresses?: { id: string | number; label?: string; address_line: string; is_default?: boolean }[];
  next_tier?: string | null; points_to_next?: number | null;
}
type Raw = Partial<CustDetail> & { user?: Partial<Cust>; loyalty?: { tier?: string; tier_label?: string; points?: number; next_tier?: string | null; points_to_next?: number | null } };
const TIER_TONE: Record<string, string> = { MEMBER: 'gray', SILVER: 'blue', GOLD: 'amber', DIAMOND: 'violet' };
const SIZE = 15;

export default function Customers() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<string | number | null>(null);
  const dq = useDebounced(q);
  useEffect(() => setPage(0), [dq]);
  const { data, error, loading, reload } = useFetch(() => api.get(`${A}/customers`, { q: dq, page: page + 1, size: SIZE }), [dq, page]);
  const rows = items<Cust>(data);

  return (
    <>
      <PageHead title="Khách hàng" sub="Thành viên, hạng và lịch sử mua hàng" />
      <div className="toolbar"><input className="search" placeholder="Tìm tên, SĐT, email…" value={q} onChange={(e) => setQ(e.target.value)} data-testid="customer-search" /></div>
      <div className="card card-flush">
        {loading && !data ? <Loading /> : error && !data ? <ErrorBox error={error} onRetry={reload} /> : rows.length === 0 ? <Empty text="Không tìm thấy khách hàng" /> : (
          <>
            <div className="table-wrap"><table className="tbl" data-testid="customers-table">
              <thead><tr><th>Khách hàng</th><th>Email</th><th>Hạng</th><th className="right">Điểm</th><th className="right">Đơn</th><th className="right">Tổng chi tiêu</th><th>Tham gia</th></tr></thead>
              <tbody>{rows.map((c) => (
                <tr key={c.id} className="click" onClick={() => setOpen(c.id)}>
                  <td><b>{c.name}</b><br /><small className="muted">{c.phone}</small></td>
                  <td>{c.email ?? '—'}</td>
                  <td><Chip tone={TIER_TONE[c.tier ?? 'MEMBER'] ?? 'gray'}>{c.tier ?? 'MEMBER'}</Chip></td>
                  <td className="right">{c.points ?? 0}</td><td className="right">{c.orders ?? 0}</td><td className="right">{vnd(c.total_spent)}</td>
                  <td className="nowrap">{dt(c.created_at)}</td>
                </tr>
              ))}</tbody>
            </table></div>
            <Pager page={page} size={SIZE} total={totalOf(data, rows.length)} onPage={setPage} />
          </>
        )}
      </div>
      {open != null && <CustomerDrawer id={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function CustomerDrawer({ id, onClose }: { id: string | number; onClose: () => void }) {
  const { data: raw, error, loading, reload } = useFetch(() => api.get<Raw>(`${A}/customers/${id}`), [id]);
  // Backend trả {user, loyalty, addresses, recent_orders}; gộp về một object phẳng.
  const c: CustDetail | null = raw && {
    ...raw, ...(raw.user ?? {}), tier: raw.loyalty?.tier ?? raw.tier, tier_label: raw.loyalty?.tier_label, points: raw.loyalty?.points ?? raw.points,
    next_tier: raw.loyalty?.next_tier, points_to_next: raw.loyalty?.points_to_next,
    total_spent: raw.total_spent ?? (raw.recent_orders ?? []).filter((o) => o.status === 'COMPLETED').reduce((s, o) => s + (o.pricing?.total ?? 0), 0),
  } as CustDetail;
  const orders = c?.recent_orders ?? [];
  return (
    <Drawer title={c?.name ?? 'Khách hàng'} onClose={onClose}>
      {loading && !c ? <Loading /> : error && !c ? <ErrorBox error={error} onRetry={reload} /> : c && (
        <div data-testid="customer-detail">
          <div className="kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            <div className="kpi"><div className="kpi-l">Hạng</div><div className="kpi-v" style={{ fontSize: 18 }}>{c.tier_label ?? c.tier ?? 'MEMBER'}</div></div>
            <div className="kpi"><div className="kpi-l">Điểm</div><div className="kpi-v">{c.points ?? 0}</div></div>
            <div className="kpi"><div className="kpi-l">Chi tiêu</div><div className="kpi-v" style={{ fontSize: 18 }}>{vnd(c.total_spent)}</div></div>
          </div>
          <div className="section"><h4>Thông tin</h4>
            <dl className="kv"><dt>Điện thoại</dt><dd>{c.phone}</dd><dt>Email</dt><dd>{c.email ?? '—'}</dd><dt>Tham gia</dt><dd>{dt(c.created_at)}</dd>
              {c.next_tier && <><dt>Hạng kế tiếp</dt><dd>{c.next_tier} (còn {c.points_to_next} điểm)</dd></>}</dl></div>
          <div className="section"><h4>Địa chỉ</h4>
            {c.addresses?.length ? <ul className="items-list">{c.addresses.map((a) => <li key={a.id}><span><b>{a.label}</b> {a.address_line}</span>{a.is_default && <Chip tone="green">Mặc định</Chip>}</li>)}</ul> : <span className="muted">Chưa lưu địa chỉ</span>}</div>
          <div className="section"><h4>Đơn gần đây</h4>
            {orders.length ? <ul className="items-list">{orders.map((o) => (
              <li key={o.id}><div><b className="mono">{o.code}</b> <StatusChip map={ORDER_STATUS} value={o.status} />{o.delivery && <> <StatusChip map={DELIVERY_STATUS} value={o.delivery.status} /></>}<br /><small className="muted">{dt(o.created_at)}</small></div><b>{vnd(o.pricing?.total)}</b></li>
            ))}</ul> : <span className="muted">Chưa có đơn hàng</span>}</div>
        </div>
      )}
    </Drawer>
  );
}

