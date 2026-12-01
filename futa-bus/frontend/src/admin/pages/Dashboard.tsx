import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { money } from '../../api/client';
import { Alert, Spinner } from '../../components/Shared';
import { pick, raw, STATUS_VI, useLoad } from '../lib';

type O = Record<string, any>;

/**
 * Tìm một mảng trong dữ liệu dashboard theo các tên khóa có thể có.
 * `bookings_by_status` được backend trả về dạng đối tượng {"COMPLETED":9,...},
 * nên đổi nó thành mảng [{label, count}] cho biểu đồ.
 */
function arr(d: O, ...keys: string[]): O[] {
  for (const k of keys) {
    const v = d[k] ?? d.charts?.[k];
    if (Array.isArray(v)) return v;
    if (v && typeof v === 'object') {
      return Object.entries(v as Record<string, unknown>)
        .filter(([, n]) => typeof n === 'number')
        .map(([label, count]) => ({ label, count }));
    }
  }
  return [];
}

/** Đưa mỗi phần tử về {label, value}. Giá trị lấy nguyên từ API. */
function series(rows: O[], labelKeys: string[], valueKeys: string[]) {
  return rows.map((r) => {
    const lk = labelKeys.find((k) => r[k] !== undefined) ?? Object.keys(r).find((k) => typeof r[k] === 'string');
    const vk = valueKeys.find((k) => typeof r[k] === 'number') ?? Object.keys(r).find((k) => typeof r[k] === 'number');
    let label = String(r.route_label ?? (lk ? r[lk] : ''));
    if (r.origin_city && r.dest_city) label = `${r.origin_city} → ${r.dest_city}`;
    return { label, value: Number(vk ? r[vk] : 0) };
  });
}

/** Tỷ lệ: API trả 0–1 hoặc 0–100, chỉ đổi cách hiển thị. */
const pct = (v: unknown) => (typeof v === 'number' ? `${(v <= 1 ? v * 100 : v).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%` : '—');
const num = (v: unknown) => (typeof v === 'number' ? v.toLocaleString('vi-VN') : '—');

const COLORS = ['#f58220', '#003d7a', '#0a8f3c', '#cc2b2b', '#7a5b00', '#6b7684', '#2d8cf0'];

export default function Dashboard() {
  const { data, error, loading, reload } = useLoad(() => raw<O>('/admin/dashboard'));
  if (loading && !data) return <Spinner />;
  const d = data ?? {};
  const k: O = d.kpis ?? d.kpi ?? d.summary ?? d;

  const byDay = series(arr(d, 'revenue_by_day', 'by_day', 'daily_revenue', 'revenue_daily'), ['date', 'day'], ['revenue', 'total', 'amount']);
  const routes = series(arr(d, 'top_routes', 'routes_top', 'by_route'), ['route', 'route_name', 'name', 'label'], ['revenue', 'tickets', 'count', 'total']);
  const hours = series(arr(d, 'top_hours', 'top_departure_hours', 'by_hour', 'hours'), ['hour', 'time', 'label'], ['tickets', 'count', 'bookings', 'total']);
  const status = series(arr(d, 'bookings_by_status', 'by_status', 'status_breakdown'), ['status', 'label'], ['count', 'total']).map((s) => ({
    ...s,
    label: STATUS_VI[s.label] ?? s.label,
  }));

  const cards: [string, string][] = [
    ['Doanh thu', typeof pick(k, 'total_revenue', 'revenue') === 'number' ? money(pick(k, 'total_revenue', 'revenue')) : '—'],
    ['Số vé', num(pick(k, 'total_tickets', 'tickets'))],
    ['Số khách', num(pick(k, 'total_passengers', 'passengers'))],
    ['Tỷ lệ lấp chỗ', pct(pick(k, 'occupancy_rate', 'occupancy'))],
    ['Tỷ lệ hủy', pct(pick(k, 'cancel_rate', 'cancellation_rate'))],
  ];

  return (
    <div>
      <div className="row spread">
        <h1>Tổng quan</h1>
        <button className="btn" onClick={reload}>
          ↻ Tải lại
        </button>
      </div>
      {error && <Alert>{error}</Alert>}
      <div className="kpis">
        {cards.map(([l, v]) => (
          <div className="kpi panel" key={l}>
            <span className="muted small">{l}</span>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <div className="charts">
        <div className="panel">
          <h3>Doanh thu theo ngày</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={byDay}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" fontSize={11} />
              <YAxis fontSize={11} tickFormatter={(v) => v.toLocaleString('vi-VN')} width={80} />
              <Tooltip formatter={(v) => money(Number(v))} />
              <Line type="monotone" dataKey="value" name="Doanh thu" stroke="#f58220" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="panel">
          <h3>Tuyến bán chạy</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={routes} layout="vertical" margin={{ left: 40 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" fontSize={11} />
              <YAxis type="category" dataKey="label" fontSize={11} width={140} />
              <Tooltip />
              <Bar dataKey="value" name="Giá trị" fill="#003d7a" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="panel">
          <h3>Giờ chạy đông khách</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={hours}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" fontSize={11} />
              <YAxis fontSize={11} />
              <Tooltip />
              <Bar dataKey="value" name="Số vé" fill="#f58220" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="panel">
          <h3>Đơn theo trạng thái</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={status} dataKey="value" nameKey="label" outerRadius={90} label>
                {status.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
