import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { Empty, ErrorBox, Spinner } from '../components';
import { dateTime, km, money } from '../format';
import type { Job } from '../types';

export default function History() {
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    api
      .jobs('history')
      .then(setJobs)
      .catch((e) => setError(e instanceof Error ? e.message : 'Lỗi tải lịch sử'));
  }, []);
  useEffect(load, [load]);

  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!jobs) return <Spinner />;
  if (jobs.length === 0) return <Empty icon="🧾" title="Chưa có đơn nào" hint="Các đơn đã giao hoặc thất bại sẽ hiện ở đây." />;

  return (
    <div className="stack">
      <h2>Lịch sử giao hàng</h2>
      {jobs.map((j) => {
        const ok = j.delivery.status === 'DELIVERED';
        return (
          <div key={j.order_id} className="card job" data-testid="history-job">
            <div className="row">
              <strong>#{j.order_code}</strong>
              <span className={`tag ${ok ? 'DELIVERED' : 'FAILED'}`}>{ok ? 'Đã giao' : 'Thất bại'}</span>
            </div>
            <p className="muted">{j.delivery.dropoff.address_line}</p>
            {!ok && j.delivery.failure_reason && <p className="form-error">Lý do: {j.delivery.failure_reason}</p>}
            <div className="row">
              <span className="muted">
                {dateTime(j.delivery.delivered_at ?? j.created_at)} · {km(j.delivery.distance_km)}
              </span>
              <b className="fee">{ok ? `+${money(j.shipper_fee)}` : money(0)}</b>
            </div>
          </div>
        );
      })}
    </div>
  );
}
