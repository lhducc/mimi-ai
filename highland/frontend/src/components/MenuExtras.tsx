import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api/client';
import type { ProductSummary, Suggestions } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { useCart } from '../cart/CartContext';
import { formatVnd } from '../format';
import ProductGrid from './ProductGrid';

/** Món bán chạy (ai cũng thấy) + Đặt lại / Món bạn hay đặt (khách đã đăng nhập). Phần nào backend chưa có thì ẩn. */
export default function MenuExtras() {
  const { user } = useAuth();
  const { storeId, adoptCart } = useCart();
  const navigate = useNavigate();
  const [trending, setTrending] = useState<ProductSummary[]>([]);
  const [sugg, setSugg] = useState<Suggestions | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    api
      .trending(storeId, 10)
      .then((l) => live && setTrending(l))
      .catch(() => live && setTrending([]));
    return () => {
      live = false;
    };
  }, [storeId]);

  useEffect(() => {
    if (!user || user.role !== 'CUSTOMER') {
      setSugg(null);
      return;
    }
    let live = true;
    api
      .suggestions()
      .then((s) => live && setSugg(s))
      .catch(() => live && setSugg(null));
    return () => {
      live = false;
    };
  }, [user]);

  async function reorder(orderId: string) {
    setBusyId(orderId);
    setError(null);
    try {
      const next = await api.cartFromOrder({ order_id: orderId });
      adoptCart(next);
      navigate('/gio-hang', { state: { reorderIssues: next.issues ?? [] } });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  }

  const reorderList = sugg?.reorder ?? [];
  const favorites = sugg?.favorites ?? [];

  return (
    <>
      {error && <div className="alert error">{error}</div>}
      {reorderList.length > 0 && (
        <section className="product-line" data-testid="reorder-row">
          <h2 className="section-title">Đặt lại</h2>
          <div className="reorder-list">
            {reorderList.map((r) => (
              <div key={r.order_id} className="reorder-card" data-testid="reorder-card">
                <div className="reorder-main">
                  <strong>{r.order_code}</strong>
                  <div className="small">{r.items_summary}</div>
                  <div className="small muted">
                    {r.store?.name?.replace('Bamboo Bean ', '')} · {formatVnd(r.total)}
                  </div>
                </div>
                <button type="button" className="btn primary small" disabled={busyId != null} onClick={() => reorder(r.order_id)} data-testid="reorder-btn">
                  {busyId === r.order_id ? 'Đang thêm…' : 'Đặt lại'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
      {favorites.length > 0 && (
        <section className="product-line" data-testid="favorites-strip">
          <h2 className="section-title">Món bạn hay đặt</h2>
          <ProductGrid products={favorites} className="strip" />
        </section>
      )}
      {trending.length > 0 && (
        <section className="product-line" data-testid="trending-strip">
          <h2 className="section-title">Món bán chạy</h2>
          <ProductGrid products={trending} className="strip" />
        </section>
      )}
    </>
  );
}
