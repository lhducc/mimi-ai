import { useState } from 'react';
import { num, vnd } from './ui';

const RED = '#b3282d';

const compact = (n: number) => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)}tr` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n));

/** Biểu đồ vùng/cột doanh thu theo ngày. */
export function RevenueChart({ data }: { data: { label: string; value: number; extra?: string }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 720, H = 240, L = 46, R = 12, T = 14, B = 28;
  const max = Math.max(1, ...data.map((d) => d.value));
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const top = Math.ceil(max / step) * step;
  const x = (i: number) => L + (data.length <= 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (data.length - 1));
  const y = (v: number) => T + (H - T - B) * (1 - v / top);
  const pts = data.map((d, i) => `${x(i)},${y(d.value)}`).join(' ');
  const area = data.length ? `${x(0)},${H - B} ${pts} ${x(data.length - 1)},${H - B}` : '';
  const every = Math.ceil(data.length / 10);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Doanh thu theo ngày">
      {[0, 0.25, 0.5, 0.75, 1].map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(top * t)} y2={y(top * t)} stroke="#e8e6e3" />
          <text x={L - 6} y={y(top * t) + 4} textAnchor="end" className="chart-t">{compact(top * t)}</text>
        </g>
      ))}
      {data.length > 0 && <polygon points={area} fill={RED} opacity={0.1} />}
      <polyline points={pts} fill="none" stroke={RED} strokeWidth={2.5} strokeLinejoin="round" />
      {data.map((d, i) => (
        <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
          <rect x={x(i) - 12} y={T} width={24} height={H - T - B} fill="transparent" />
          <circle cx={x(i)} cy={y(d.value)} r={hover === i ? 5 : 3} fill="#fff" stroke={RED} strokeWidth={2} />
          {i % every === 0 && <text x={x(i)} y={H - 8} textAnchor="middle" className="chart-t">{d.label}</text>}
        </g>
      ))}
      {hover != null && data[hover] && (
        <g transform={`translate(${Math.min(Math.max(x(hover), 80), W - 80)},${Math.max(y(data[hover].value) - 40, 2)})`}>
          <rect x={-72} width={144} height={34} rx={6} fill="#26211f" />
          <text textAnchor="middle" y={14} fill="#fff" className="chart-t" style={{ fill: '#fff' }}>{data[hover].label} · {vnd(data[hover].value)}</text>
          {data[hover].extra && <text textAnchor="middle" y={28} style={{ fill: '#ddd' }} className="chart-t">{data[hover].extra}</text>}
        </g>
      )}
    </svg>
  );
}

export function BarChart({ data, color = RED }: { data: { label: string; value: number }[]; color?: string }) {
  const W = 720, H = 200, L = 30, R = 8, T = 10, B = 24;
  const max = Math.max(1, ...data.map((d) => d.value));
  const bw = (W - L - R) / Math.max(1, data.length);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Đơn theo giờ">
      <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="#d9d6d2" />
      {data.map((d, i) => {
        const h = ((H - T - B) * d.value) / max;
        return (
          <g key={i}>
            <rect x={L + i * bw + 2} y={H - B - h} width={Math.max(2, bw - 4)} height={h} rx={3} fill={color} opacity={d.value === max ? 1 : 0.65}>
              <title>{`${d.label}: ${d.value} đơn`}</title>
            </rect>
            {i % 2 === 0 && <text x={L + i * bw + bw / 2} y={H - 8} textAnchor="middle" className="chart-t">{d.label}</text>}
          </g>
        );
      })}
      <text x={L - 4} y={T + 8} textAnchor="end" className="chart-t">{max}</text>
    </svg>
  );
}

export function Donut({ data }: { data: { label: string; value: number; color: string }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const R = 62, C = 2 * Math.PI * R;
  let acc = 0;
  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 160 160" className="donut" role="img" aria-label="Đơn theo trạng thái">
        <circle cx={80} cy={80} r={R} fill="none" stroke="#eeebe8" strokeWidth={22} />
        {total > 0 &&
          data.filter((d) => d.value > 0).map((d) => {
            const len = (d.value / total) * C;
            const el = (
              <circle key={d.label} cx={80} cy={80} r={R} fill="none" stroke={d.color} strokeWidth={22}
                strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc} transform="rotate(-90 80 80)">
                <title>{`${d.label}: ${d.value}`}</title>
              </circle>
            );
            acc += len;
            return el;
          })}
        <text x={80} y={78} textAnchor="middle" className="donut-n">{total}</text>
        <text x={80} y={96} textAnchor="middle" className="chart-t">đơn</text>
      </svg>
      <ul className="legend">
        {data.map((d) => (
          <li key={d.label}><i style={{ background: d.color }} />{d.label}<b>{d.value}</b></li>
        ))}
      </ul>
    </div>
  );
}

export function HBars({ data, money = true }: { data: { label: string; value: number; sub?: string }[]; money?: boolean }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="hbars">
      {data.map((d, i) => (
        <li key={i}>
          <div className="hbar-top">
            <span className="hbar-label" title={d.label}>{d.label}</span>
            <b>{money ? vnd(d.value) : num(d.value)}</b>
          </div>
          <div className="hbar-track"><div className="hbar-fill" style={{ width: `${(d.value / max) * 100}%` }} /></div>
          {d.sub && <small className="muted">{d.sub}</small>}
        </li>
      ))}
    </ul>
  );
}
