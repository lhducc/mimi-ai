import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Alert, Empty, Spinner } from '../components/Shared';
import { PromoCard } from '../customer/CustomerParts';
import { dateTimeVN, useLoad } from '../customer/util';

const TIER: Record<string, string> = { MEMBER: 'Thành viên', SILVER: 'Bạc', GOLD: 'Vàng', DIAMOND: 'Kim cương' };
const PERKS: Record<string, string> = {
  MEMBER: 'Mỗi 1.000đ chi tiêu được 1 điểm. 1 điểm đổi 1đ, dùng tối đa 50% giá trị đơn.',
  SILVER: 'Tích điểm như hạng Thành viên, thêm mã dành riêng cho hạng Bạc.',
  GOLD: 'Giảm 5% phí xe trung chuyển và dùng được mã GOLDONLY.',
  DIAMOND: 'Miễn phí xe trung chuyển và mọi ưu đãi hạng Vàng.',
};

export default function Loyalty() {
  const { user, loading } = useAuth();
  const loy = useLoad(() => (user ? api.loyalty() : Promise.resolve(null)), [user?.id]);
  const vouchers = useLoad(() => (user ? api.vouchers() : Promise.resolve([])), [user?.id]);

  if (loading) return <div className="container c-page"><Spinner /></div>;
  if (!user)
    return (
      <div className="container c-page c-narrow">
        <Alert kind="info">Đăng nhập để xem hạng thành viên và điểm của bạn.</Alert>
        <Link className="btn primary" to="/dang-nhap?next=/thanh-vien">Đăng nhập</Link>
      </div>
    );
  const d = loy.data;
  const tier = d?.tier ?? user.tier ?? 'MEMBER';

  return (
    <div className="container c-page">
      <h1>Thành viên</h1>
      {loy.error && <Alert>{loy.error}</Alert>}
      <div className="c-loyalty-card" data-tier={tier}>
        <span className="small">Hạng hiện tại</span>
        <b className="c-tier">{TIER[tier] ?? tier}</b>
        <span className="c-points">{(d?.points ?? user.points ?? 0).toLocaleString('vi-VN')} điểm</span>
        {d?.next_tier && <span className="small">Hạng kế tiếp: {TIER[d.next_tier] ?? d.next_tier}</span>}
      </div>
      <p className="muted">{PERKS[tier]}</p>

      <section className="c-section-sm">
        <h2>Lịch sử điểm</h2>
        {loy.loading && <Spinner />}
        {d && d.items.length === 0 && <Empty>Chưa có giao dịch điểm.</Empty>}
        {d && d.items.length > 0 && (
          <div className="panel">
            <table>
              <thead><tr><th>Thời gian</th><th>Lý do</th><th>Đơn</th><th>Điểm</th></tr></thead>
              <tbody>
                {d.items.map((t) => (
                  <tr key={t.id}>
                    <td>{dateTimeVN(t.created_at)}</td>
                    <td>{t.reason}</td>
                    <td>{t.booking_code ? <Link to={`/ve/${t.booking_code}`}>{t.booking_code}</Link> : ''}</td>
                    <td className={t.amount >= 0 ? 'ok-text' : 'error-text'}><b>{t.amount > 0 ? '+' : ''}{t.amount.toLocaleString('vi-VN')}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="c-section-sm">
        <h2>Ví voucher</h2>
        {vouchers.data && vouchers.data.length === 0 && <Empty>Ví voucher đang trống.</Empty>}
        <div className="c-grid c-promos">{(vouchers.data ?? []).map((p) => <PromoCard key={p.code} p={p} />)}</div>
      </section>
    </div>
  );
}
