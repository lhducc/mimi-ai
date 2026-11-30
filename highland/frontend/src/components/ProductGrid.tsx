import { useEffect, useState } from 'react';
import type { ProductSummary } from '../api/types';
import { formatVnd } from '../format';
import ProductImage from './ProductImage';
import ProductModal from './ProductModal';

/** Lưới sản phẩm; bấm vào món mở popup tùy chọn và thêm vào giỏ. */
export default function ProductGrid({ products, className = '' }: { products: ProductSummary[]; className?: string }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <>
      <div className={'product-grid ' + className}>
        {products.map((p) => (
          <button
            key={p.id}
            className={'product-card' + (p.available ? '' : ' disabled')}
            onClick={() => setSelected(p.id)}
            data-testid={`product-${p.id}`}
          >
            <ProductImage id={p.id} name={p.name} imageUrl={p.image_url} categoryId={p.category_id} />
            <span className="product-kicker">Demo sandbox</span>
            <h4>{p.name}</h4>
            <div className="product-price">
              {(p.sizes?.length ?? 0) > 1 ? `từ ${formatVnd(p.price_from)}` : formatVnd(p.price_from)}
            </div>
            {p.available && <span className="product-add" aria-hidden>+</span>}
            {p.sold_count != null && <span className="small muted" data-testid="sold-count">Đã bán {p.sold_count}</span>}
            {!p.available && <span className="tag sold-out">Tạm hết</span>}
            {p.available && p.tags?.includes('best-seller') && <span className="tag">Bán chạy</span>}
          </button>
        ))}
      </div>
      {selected && <ProductModal productId={selected} onClose={() => setSelected(null)} onAdded={setToast} />}
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}

