import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { Promotion } from '../api/types';
import { conditionDetail } from './PromoCard';

/** Dải thẻ ưu đãi "NHẬP MÃ: ..." kèm điều kiện, giống phần đầu trang đặt hàng. */
export default function PromoStrip() {
  const [promos, setPromos] = useState<Promotion[]>([]);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    api
      .promotions()
      .then((all) => setPromos(all.filter((p) => !p.status || p.status === 'ACTIVE').slice(0, 4)))
      .catch(() => setPromos([]));
  }, []);

  async function copy(code: string) {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Trình duyệt chặn clipboard: vẫn báo để người dùng tự nhập.
    }
    setCopied(code);
    setTimeout(() => setCopied(null), 1500);
  }

  if (!promos.length) return null;
  return (
    <>
      <section className="promo-strip" aria-label="Ưu đãi">
        {promos.map((p) => (
          <article key={p.code} className="promo-card" data-testid={`promo-${p.code}`}>
            <div className="promo-main">
              <div className="promo-code">NHẬP MÃ: {p.code}</div>
              <div className="promo-title">{p.title}</div>
              {conditionDetail(p) && <div className="promo-cond">{conditionDetail(p)}</div>}
            </div>
            <button className="promo-copy" onClick={() => copy(p.code)}>
              {copied === p.code ? 'Đã sao chép' : 'Sao chép mã'}
            </button>
          </article>
        ))}
      </section>
      <p className="promo-more">
        <Link to="/khuyen-mai">Xem tất cả khuyến mãi →</Link>
      </p>
    </>
  );
}
