import PageSkeleton from '../components/PageSkeleton';
import EmptyState from '../components/EmptyState';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../api/client';
import type { Loyalty } from '../api/types';
import { formatTime, TIER_LABEL, TIER_MIN_POINTS } from '../format';

const TIERS = ['MEMBER', 'SILVER', 'GOLD', 'DIAMOND'];
const BENEFITS: Record<string, string> = {
  MEMBER: 'Tích 1 điểm cho mỗi 1.000đ tiền hàng.',
  SILVER: 'Mở khóa ưu đãi dành riêng cho hạng Bạc.',
  GOLD: 'Giảm 5% phí giao hàng và các mã dành riêng cho hạng Vàng.',
  DIAMOND: 'Miễn phí giao hàng cho đơn tới 100.000đ.',
};

export default function LoyaltyPage() {
  const [data, setData] = useState<Loyalty | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.loyalty().then(setData).catch((e) => setError(errorMessage(e)));
  }, []);

  if (error) return <div className="alert error">{error}</div>;
  if (!data) return <PageSkeleton />;

  const curMin = TIER_MIN_POINTS[data.tier] ?? 0;
  const nextMin = data.next_tier ? TIER_MIN_POINTS[data.next_tier] : null;
  const pct = nextMin == null ? 100 : Math.min(100, Math.max(0, ((data.points - curMin) / (nextMin - curMin)) * 100));

  return (
    <div className="page-narrow">
      <h1 className="page-title">Hạng thành viên</h1>
      <section className={`panel loyalty-card tier-${data.tier.toLowerCase()}`}>
        <div className="loyalty-top">
          <div>
            <div className="muted small">Hạng hiện tại</div>
            <div className="loyalty-tier" data-testid="loyalty-tier">{data.tier_label || TIER_LABEL[data.tier]}</div>
          </div>
          <div className="right">
            <div className="muted small">Điểm tích lũy</div>
            <div className="loyalty-points" data-testid="loyalty-points">{new Intl.NumberFormat('vi-VN').format(data.points)}</div>
          </div>
        </div>
        <div className="progress" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
          <div className="progress-bar" style={{ width: `${pct}%` }} />
        </div>
        <p className="small muted">
          {data.next_tier
            ? `Cần thêm ${data.points_to_next ?? Math.max(0, (nextMin ?? 0) - data.points)} điểm để lên hạng ${TIER_LABEL[data.next_tier]}.`
            : 'Bạn đang ở hạng cao nhất.'}
        </p>
        <ol className="tier-steps">
          {TIERS.map((t) => (
            <li key={t} className={t === data.tier ? 'current' : TIER_MIN_POINTS[t] <= data.points ? 'done' : ''}>
              <strong>{TIER_LABEL[t]}</strong>
              <span className="small muted">{TIER_MIN_POINTS[t]} điểm</span>
              <span className="small">{BENEFITS[t]}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="panel">
        <h2>Lịch sử điểm</h2>
        {data.history.length === 0 ? (
          <EmptyState icon="star" title="Chưa có giao dịch điểm" hint="Mỗi đơn hoàn tất sẽ được cộng điểm." action={<Link className="btn primary" to="/">Đặt món ngay</Link>} />
        ) : (
          <ul className="points-history">
            {data.history.map((h) => (
              <li key={h.id}>
                <div>
                  <strong>{h.reason}</strong>
                  <div className="muted small">
                    {formatTime(h.created_at)}
                    {h.order_code ? ` · Đơn ${h.order_code}` : ''}
                  </div>
                </div>
                <span className={h.delta >= 0 ? 'delta plus' : 'delta minus'}>{h.delta > 0 ? '+' : ''}{h.delta}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
