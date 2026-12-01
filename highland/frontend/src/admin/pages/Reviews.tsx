import { useEffect, useState } from 'react';
import { A, api, items, totalOf } from '../api';
import { Empty, ErrorBox, Loading, PageHead, Pager, Stars, dt, useFetch } from '../ui';

interface Review { id: string | number; order_code: string; user_name: string; stars: number; comment?: string | null; shipper_stars?: number | null; shipper_comment?: string | null; created_at: string }
const SIZE = 15;

export default function Reviews() {
  const [stars, setStars] = useState('');
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [stars]);
  const { data, error, loading, reload } = useFetch(() => api.get(`${A}/reviews`, { stars, page: page + 1, size: SIZE }), [stars, page]);
  const rows = items<Review>(data);
  return (
    <>
      <PageHead title="Đánh giá" sub="Phản hồi của khách về món và shipper" />
      <div className="toolbar">
        <select value={stars} onChange={(e) => setStars(e.target.value)} aria-label="Số sao">
          <option value="">Mọi số sao</option>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} sao</option>)}
        </select>
      </div>
      <div className="card card-flush">
        {loading && !data ? <Loading /> : error && !data ? <ErrorBox error={error} onRetry={reload} /> : rows.length === 0 ? <Empty text="Chưa có đánh giá" /> : (
          <>
            <div className="table-wrap"><table className="tbl" data-testid="reviews-table">
              <thead><tr><th>Đơn</th><th>Khách</th><th>Món</th><th>Shipper</th><th>Thời gian</th></tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.id}>
                  <td><b className="mono">{r.order_code}</b></td><td>{r.user_name}</td>
                  <td style={{ maxWidth: 320 }}><Stars value={r.stars} />{r.comment && <div>{r.comment}</div>}</td>
                  <td style={{ maxWidth: 260 }}>{r.shipper_stars != null ? <><Stars value={r.shipper_stars} />{r.shipper_comment && <div>{r.shipper_comment}</div>}</> : <span className="muted">—</span>}</td>
                  <td className="nowrap">{dt(r.created_at)}</td>
                </tr>
              ))}</tbody>
            </table></div>
            <Pager page={page} size={SIZE} total={totalOf(data, rows.length)} onPage={setPage} />
          </>
        )}
      </div>
    </>
  );
}

