import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Cart, PromoSuggestions } from '../api/types';
import { formatVnd } from '../format';

/** Gợi ý ưu đãi cho giỏ: mã tốt nhất, các mã dùng được và dòng "Thêm X để giảm Y". Ẩn khi backend chưa có endpoint. */
export default function PromoSuggestionBox({ cart, onApply }: { cart: Cart; onApply: (code: string) => void }) {
  const [data, setData] = useState<PromoSuggestions | null>(null);
  const applied = cart.promotion?.applied !== false ? cart.promotion?.code : undefined;
  const key = `${cart.id}|${cart.pricing.subtotal}|${cart.fulfillment_type}|${applied ?? ''}|${cart.item_count}`;

  useEffect(() => {
    let live = true;
    if (cart.item_count === 0) {
      setData(null);
      return;
    }
    api
      .promoSuggestions(cart.id)
      .then((d) => live && setData(d))
      .catch(() => live && setData(null));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!data) return null;
  const best = data.best && data.best.code !== applied ? data.best : null;
  const others = data.usable.filter((u) => u.code !== applied && u.code !== best?.code);
  const upsell = data.upsell ?? [];
  if (!best && others.length === 0 && upsell.length === 0) return null;

  return (
    <div className="promo-suggest" data-testid="promo-suggest">
      <h3>Gợi ý ưu đãi cho bạn</h3>
      {best && (
        <div className="promo-best" data-testid="promo-best">
          <div>
            <span className="promo-code">{best.code}</span>
            <strong className="discount"> −{formatVnd(best.discount)}</strong>
            <div className="small muted">{best.title}</div>
            {best.condition_text && <div className="small muted">{best.condition_text}</div>}
          </div>
          <button type="button" className="btn primary small" data-testid="promo-best-apply" onClick={() => onApply(best.code)}>
            Áp dụng
          </button>
        </div>
      )}
      {others.length > 0 && (
        <div className="chips" data-testid="promo-usable">
          {others.map((u) => (
            <button key={u.code} type="button" className="chip" onClick={() => onApply(u.code)} title={u.title}>
              {u.code} · −{formatVnd(u.discount)}
            </button>
          ))}
        </div>
      )}
      {upsell.length > 0 && (
        <ul className="promo-upsell" data-testid="promo-upsell">
          {upsell.map((u) => (
            <li key={u.code}>
              Thêm <strong>{formatVnd(u.add_more)}</strong> để giảm <strong>{formatVnd(u.discount_if_reached)}</strong>
              <span className="muted small"> · mã {u.code}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
