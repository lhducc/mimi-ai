import { useState } from 'react';
import { A, api } from '../api';
import { BarChart, Donut, HBars, RevenueChart } from '../charts';
import { Chip, ErrorBox, Loading, ORDER_STATUS, PageHead, dshort, isoDay, num, useFetch, vnd } from '../ui';

interface Dash {
  kpis: { revenue: number; orders: number; aov: number; completed: number; cancelled: number; new_customers: number; active_shippers: number };
  revenue_per_day: { date: string; revenue: number; orders: number }[];
  orders_by_status: Record<string, number>;
  orders_by_hour: { hour: number; orders: number }[];
  top_products: { product_id: string; name: string; quantity: number; revenue: number }[];
  revenue_by_store: { store_id: string; name: string; revenue: number }[];
  revenue_by_category: { category_id: string; name: string; revenue: number }[];
  promo_usage: { code: string; used: number; discount_total: number }[];
}

const STATUS_COLOR: Record<string, string> = {
  PENDING_PAYMENT: '#e9a82b', CONFIRMED: '#3b82f6', PREPARING: '#8b5cf6', READY_FOR_PICKUP: '#14b8a6',
  DELIVERING: '#6366f1', COMPLETED: '#1f9d55', CANCELLED: '#c0262c',
};

const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return isoDay(d); };

export default function Dashboard() {
  const [from, setFrom] = useState(daysAgo(29));
  const [to, setTo] = useState(isoDay(new Date()));
  const { data, error, loading, reload } = useFetch(() => api.get<Dash>(`${A}/dashboard`, { from, to }), [from, to], 30000);
  const preset = (n: number) => { setFrom(daysAgo(n)); setTo(isoDay(new Date())); };

  const k = data?.kpis;
  const hours = Array.from({ length: 24 }, (_, h) => ({ label: `${h}h`, value: data?.orders_by_hour?.find((x) => x.hour === h)?.orders ?? 0 }));
  const statuses = Object.entries(data?.orders_by_status ?? {}).map(([s, v]) => ({ label: ORDER_STATUS[s]?.label ?? s, value: v, color: STATUS_COLOR[s] ?? '#999' }));

  return (
    <>
      <PageHead title="Bảng điều khiển" sub="Số liệu kinh doanh theo khoảng thời gian" actions={
        <>
          <button className="btn btn-sm" onClick={() => preset(6)}>7 ngày</button>
          <button className="btn btn-sm" onClick={() => preset(29)}>30 ngày</button>
          <button className="btn btn-sm" onClick={() => preset(89)}>90 ngày</button>
          <input type="date" aria-label="Từ ngày" data-testid="dash-from" value={from} max={to} onChange={(e) => setFrom(e.target.value)} style={{ width: 150 }} />
          <input type="date" aria-label="Đến ngày" data-testid="dash-to" value={to} min={from} onChange={(e) => setTo(e.target.value)} style={{ width: 150 }} />
          <button className="btn" onClick={reload}>↻ Làm mới</button>
        </>
      } />
      {loading && !data ? <Loading /> : error && !data ? <ErrorBox error={error} onRetry={reload} /> : data && k && (
        <div data-testid="dashboard-ready">
          <div className="kpis">
            <Kpi label="Doanh thu" value={vnd(k.revenue)} />
            <Kpi label="Tổng đơn" value={num(k.orders)} />
            <Kpi label="Giá trị TB / đơn" value={vnd(k.aov)} />
            <Kpi label="Hoàn tất" value={num(k.completed)} />
            <Kpi label="Đã hủy" value={num(k.cancelled)} />
            <Kpi label="Khách mới" value={num(k.new_customers)} />
            <Kpi label="Shipper hoạt động" value={num(k.active_shippers)} />
          </div>
          <div className="grid-2">
            <div className="card">
              <div className="card-title"><h2>Doanh thu theo ngày</h2></div>
              {data.revenue_per_day?.length ? (
                <RevenueChart data={data.revenue_per_day.map((d) => ({ label: dshort(d.date), value: d.revenue, extra: `${d.orders} đơn` }))} />
              ) : <div className="state muted">Chưa có doanh thu trong khoảng này</div>}
            </div>
            <div className="card">
              <div className="card-title"><h2>Đơn theo trạng thái</h2></div>
              <Donut data={statuses} />
            </div>
          </div>
          <div className="grid-eq">
            <div className="card">
              <div className="card-title"><h2>Đơn theo giờ</h2></div>
              <BarChart data={hours} />
            </div>
            <div className="card">
              <div className="card-title"><h2>Sản phẩm bán chạy</h2></div>
              {data.top_products?.length ? (
                <HBars data={data.top_products.slice(0, 8).map((p) => ({ label: p.name, value: p.revenue, sub: `${p.quantity} ly` }))} />
              ) : <div className="state muted">Chưa có dữ liệu</div>}
            </div>
          </div>
          <div className="grid-3">
            <div className="card">
              <div className="card-title"><h2>Doanh thu theo cửa hàng</h2></div>
              {data.revenue_by_store?.length ? <HBars data={data.revenue_by_store.map((s) => ({ label: s.name, value: s.revenue }))} /> : <div className="state muted">Chưa có dữ liệu</div>}
            </div>
            <div className="card">
              <div className="card-title"><h2>Doanh thu theo danh mục</h2></div>
              {data.revenue_by_category?.length ? <HBars data={data.revenue_by_category.map((s) => ({ label: s.name, value: s.revenue }))} /> : <div className="state muted">Chưa có dữ liệu</div>}
            </div>
            <div className="card">
              <div className="card-title"><h2>Khuyến mãi được dùng</h2></div>
              {data.promo_usage?.length ? (
                <table className="tbl"><thead><tr><th>Mã</th><th className="right">Lượt</th><th className="right">Đã giảm</th></tr></thead>
                  <tbody>{data.promo_usage.map((p) => (
                    <tr key={p.code}><td><Chip tone="red">{p.code}</Chip></td><td className="right">{p.used}</td><td className="right">{vnd(p.discount_total)}</td></tr>
                  ))}</tbody></table>
              ) : <div className="state muted">Chưa có mã nào được dùng</div>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return <div className="kpi"><div className="kpi-l">{label}</div><div className="kpi-v">{value}</div></div>;
}
