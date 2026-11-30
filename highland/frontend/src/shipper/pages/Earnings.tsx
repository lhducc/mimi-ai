import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { Empty, ErrorBox, Spinner } from '../components';
import { dateTime, isoDay, km, money } from '../format';
import type { Earnings as E } from '../types';

export default function Earnings() {
  const today = new Date();
  const weekAgo = new Date(Date.now() - 6 * 86400_000);
  const [from, setFrom] = useState(isoDay(weekAgo));
  const [to, setTo] = useState(isoDay(today));
  const [data, setData] = useState<E | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    setData(null);
    api
      .earnings(from, to)
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : 'Lỗi tải thu nhập'));
  }, [from, to]);
  useEffect(load, [load]);

  // Điền đủ mọi ngày trong khoảng (backend chỉ trả ngày có đơn) để biểu đồ đọc được theo thời gian.
  const days: { date: string; earnings: number }[] = [];
  if (data) {
    const byDate = new Map(data.per_day.map((d) => [d.date, d.earnings]));
    for (let t = new Date(from + 'T00:00:00'); isoDay(t) <= to && days.length < 62; t.setDate(t.getDate() + 1))
      days.push({ date: isoDay(t), earnings: byDate.get(isoDay(t)) ?? 0 });
  }
  const max = Math.max(1, ...days.map((d) => d.earnings));
  const short = (n: number) => `${(n / 1000).toFixed(1).replace('.0', '').replace('.', ',')}k`;

  return (
    <div className="stack">
      <h2>Thu nhập</h2>
      <div className="range">
        <label>
          Từ
          <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label>
          Đến
          <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>
      {error ? (
        <ErrorBox message={error} onRetry={load} />
      ) : !data ? (
        <Spinner />
      ) : (
        <>
          <div className="card total">
            <span>Tổng thu nhập</span>
            <b data-testid="earnings-total">{money(data.total)}</b>
            <small>{data.jobs} đơn</small>
          </div>
          {data.per_day.length === 0 ? (
            <Empty icon="📊" title="Không có thu nhập trong khoảng này" />
          ) : (
            <>
              <div className="card">
                <div className="chart" role="img" aria-label="Biểu đồ thu nhập theo ngày">
                  {days.map((d) => (
                    <div key={d.date} className="bar-col" title={`${d.date}: ${money(d.earnings)}`}>
                      <small>{d.earnings > 0 ? short(d.earnings) : ''}</small>
                      <div className="bar" style={{ height: `${Math.max(3, (d.earnings / max) * 100)}%` }} />
                      <small>{d.date.slice(8, 10)}/{d.date.slice(5, 7)}</small>
                    </div>
                  ))}
                </div>
              </div>
              <h3>Chi tiết từng đơn</h3>
              {data.per_job.map((j) => (
                <div key={j.order_code + j.delivered_at} className="card job slim">
                  <div className="row">
                    <strong>#{j.order_code}</strong>
                    <b className="fee">+{money(j.fee)}</b>
                  </div>
                  <span className="muted">
                    {dateTime(j.delivered_at)} · {km(j.distance_km)}
                  </span>
                </div>
              ))}
            </>
          )}
        </>
      )}
    </div>
  );
}
