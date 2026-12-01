import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api/client';
import type { Promotion, Voucher } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { useCart } from '../cart/CartContext';
import EmptyState from '../components/EmptyState';
import PromoCard from '../components/PromoCard';
import { PROMO_STATUS_LABEL } from '../format';

type Tab = 'promos' | 'wallet';
const ORDER = ['ACTIVE', 'UPCOMING', 'EXHAUSTED', 'EXPIRED'];

/** Trang Khuyến mãi (công khai) và Ví voucher (đã đăng nhập). */
export default function VouchersPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { mutate } = useCart();
  const tab: Tab = pathname.startsWith('/vi-voucher') ? 'wallet' : 'promos';
  const [promos, setPromos] = useState<Promotion[]>([]);
  const [wallet, setWallet] = useState<Voucher[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    api.promotions().then(setPromos).catch((e) => setError(errorMessage(e)));
  }, []);
  useEffect(() => {
    if (user) api.vouchers().then(setWallet).catch((e) => setError(errorMessage(e)));
    else setWallet([]);
  }, [user]);

  async function apply(code: string) {
    setError(null);
    setNotice(null);
    try {
      await mutate((id) => api.applyPromo(id, code));
      setNotice(`Đã áp dụng mã ${code} vào giỏ hàng.`);
      navigate('/gio-hang');
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function copy(code: string) {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // bỏ qua
    }
    setCopied(code);
    setTimeout(() => setCopied(null), 1500);
  }

  const sorted = [...promos].sort((a, b) => ORDER.indexOf(a.status ?? 'ACTIVE') - ORDER.indexOf(b.status ?? 'ACTIVE'));

  return (
    <div className="page-narrow">
      <h1 className="page-title">Ưu đãi</h1>
      <div className="tabs" role="tablist">
        <Link role="tab" aria-selected={tab === 'promos'} className={tab === 'promos' ? 'active' : ''} to="/khuyen-mai">
          Khuyến mãi
        </Link>
        <Link role="tab" aria-selected={tab === 'wallet'} className={tab === 'wallet' ? 'active' : ''} to="/vi-voucher">
          Ví voucher
        </Link>
      </div>
      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      {tab === 'promos' && (
        <>
          <div className="legend small muted">
            {Object.entries(PROMO_STATUS_LABEL).map(([k, v]) => (
              <span key={k} className={`chip-status status-${k.toLowerCase()}`}>{v}</span>
            ))}
          </div>
          {sorted.length === 0 ? (
            <EmptyState icon="ticket" title="Chưa có khuyến mãi nào" hint="Các mã giảm giá mới sẽ xuất hiện ở đây." />
          ) : (
            <div className="voucher-grid">
              {sorted.map((p) => (
                <PromoCard key={p.code} promo={p} onUse={apply} onCopy={copy} copied={copied === p.code} />
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'wallet' &&
        (!user ? (
          <EmptyState icon="ticket" title="Đăng nhập để xem ví voucher" hint="Voucher bạn đã nhận sẽ được lưu tại đây." action={<Link className="btn primary" to="/dang-nhap?next=/vi-voucher">Đăng nhập</Link>} />
        ) : wallet.length === 0 ? (
          <EmptyState icon="ticket" title="Ví voucher đang trống" hint="Xem trang khuyến mãi để lấy mã giảm giá." action={<Link className="btn primary" to="/khuyen-mai">Xem khuyến mãi</Link>} />
        ) : (
          <div className="voucher-grid">
            {wallet.map((v) => (
              <PromoCard key={v.code} promo={v} onUse={apply} onCopy={copy} copied={copied === v.code} />
            ))}
          </div>
        ))}
    </div>
  );
}
