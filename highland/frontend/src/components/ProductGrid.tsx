import { useEffect, useState } from 'react';
import type { ProductSummary } from '../api/types';
import { formatVnd } from '../format';
import ProductImage from './ProductImage';
import ProductModal from './ProductModal';

/** Lưới sản phẩm; bấm vào món mở popup tùy chọn và thêm vào giỏ. Món hết hàng bị mờ, có nhãn và không bấm được. */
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
        {products.map((p) => {
          const hasSizes = (p.sizes?.length ?? 0) > 1;
          const best = p.available && p.tags?.includes('best-seller');
          return (
            <button
              key={p.id}
              type="button"
              className={'product-card' + (p.available ? '' : ' disabled')}
              disabled={!p.available}
              onClick={() => setSelected(p.id)}
              data-testid={`product-${p.id}`}
            >
              <span className="product-media">
                <ProductImage id={p.id} name={p.name} imageUrl={p.image_url} categoryId={p.category_id} />
                {!p.available && <span className="product-badge sold-out">Hết hàng</span>}
                {best && <span className="product-badge hot">Bán chạy</span>}
              </span>
              <span className="product-info">
                <span className="product-name" title={p.name}>{p.name}</span>
                {p.description && <span className="product-desc">{p.description}</span>}
                <span className="product-foot">
                  <span className="product-price">
                    {hasSizes && <small>từ </small>}
                    {formatVnd(p.price_from)}
                  </span>
                  {p.available && <span className="product-add" aria-hidden>+</span>}
                </span>
                {p.sold_count != null && <span className="product-sold" data-testid="sold-count">Đã bán {p.sold_count}</span>}
              </span>
            </button>
          );
        })}
      </div>
      {selected && <ProductModal productId={selected} onClose={() => setSelected(null)} onAdded={setToast} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}