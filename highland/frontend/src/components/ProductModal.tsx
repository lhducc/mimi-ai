import { useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '../api/client';
import type { OptionGroup, ProductDetail } from '../api/types';
import { useCart } from '../cart/CartContext';
import { formatVnd } from '../format';
import ProductImage from './ProductImage';

interface Props {
  productId: string;
  onClose: () => void;
  onAdded: (message: string) => void;
}

function defaultSelection(groups: OptionGroup[]): Record<string, string[]> {
  const sel: Record<string, string[]> = {};
  for (const g of groups) {
    const def = g.options.find((o) => o.is_default && o.available);
    sel[g.id] = def ? [def.id] : [];
  }
  return sel;
}

export default function ProductModal({ productId, onClose, onAdded }: Props) {
  const { mutate } = useCart();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [size, setSize] = useState<string>('');
  const [selection, setSelection] = useState<Record<string, string[]>>({});
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .product(productId)
      .then((p) => {
        setProduct(p);
        setSize(p.sizes.length === 1 ? p.sizes[0].code : (p.sizes[1] ?? p.sizes[0]).code);
        setSelection(defaultSelection(p.option_groups));
      })
      .catch((e) => setError(e.message));
  }, [productId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Giá hiển thị chỉ để tham khảo; giá chính thức do backend tính khi thêm vào giỏ.
  const previewPrice = useMemo(() => {
    if (!product) return 0;
    const base = product.sizes.find((s) => s.code === size)?.price ?? 0;
    const extras = product.option_groups
      .flatMap((g) => g.options.filter((o) => selection[g.id]?.includes(o.id)))
      .reduce((sum, o) => sum + o.price, 0);
    return (base + extras) * quantity;
  }, [product, size, selection, quantity]);

  function toggle(group: OptionGroup, optionId: string) {
    setSelection((prev) => {
      const current = prev[group.id] ?? [];
      if (group.selection_type === 'SINGLE') return { ...prev, [group.id]: [optionId] };
      if (current.includes(optionId)) return { ...prev, [group.id]: current.filter((id) => id !== optionId) };
      if (current.length >= group.max_select) return prev;
      return { ...prev, [group.id]: [...current, optionId] };
    });
  }

  async function submit() {
    if (!product) return;
    setSubmitting(true);
    setError(null);
    try {
      await mutate((cartId) =>
        api.addItem(cartId, {
          product_id: product.id,
          size,
          options: Object.values(selection).flat(),
          quantity,
          note: note.trim() || undefined,
        }),
      );
      onAdded(`Đã thêm ${quantity} × ${product.name} vào giỏ`);
      onClose();
    } catch (e) {
      if (e instanceof ApiError && e.code === 'PRODUCT_UNAVAILABLE') {
        const suggestions = (e.details.suggestions as { name: string }[] | undefined) ?? [];
        setError(
          e.message + (suggestions.length ? ` Bạn có thể thử: ${suggestions.map((s) => s.name).join(', ')}.` : ''),
        );
      } else {
        setError(e instanceof Error ? e.message : String(e));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Đóng">
          ×
        </button>
        {!product && !error && <p>Đang tải…</p>}
        {product && (
          <>
            <div className="modal-head">
              <ProductImage id={product.id} name={product.name} imageUrl={product.image_url} categoryId={product.category_id} />
              <div>
                <h2>{product.name}</h2>
                <p className="muted">{product.description}</p>
                {!product.available && <span className="tag sold-out">Tạm hết</span>}
              </div>
            </div>

            {product.sizes.length > 1 && (
              <fieldset className="option-group">
                <legend>Chọn size</legend>
                <div className="chips">
                  {product.sizes.map((s) => (
                    <button
                      key={s.code}
                      type="button"
                      className={'chip' + (size === s.code ? ' active' : '')}
                      onClick={() => setSize(s.code)}
                    >
                      {s.label} ({s.code}) · {formatVnd(s.price)}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {product.option_groups.map((g) => (
              <fieldset className="option-group" key={g.id}>
                <legend>
                  {g.name}
                  <small className="muted">
                    {g.selection_type === 'MULTI' ? ` · tối đa ${g.max_select}` : ''}
                    {g.required ? '' : ' · không bắt buộc'}
                  </small>
                </legend>
                <div className="chips">
                  {g.options.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      disabled={!o.available}
                      className={'chip' + (selection[g.id]?.includes(o.id) ? ' active' : '')}
                      onClick={() => toggle(g, o.id)}
                    >
                      {o.name}
                      {o.price > 0 ? ` +${formatVnd(o.price)}` : ''}
                    </button>
                  ))}
                </div>
              </fieldset>
            ))}

            <label className="field">
              <span>Ghi chú cho quầy</span>
              <input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="VD: ít ngọt" />
            </label>

            {error && <div className="alert error">{error}</div>}

            <div className="modal-foot">
              <div className="qty">
                <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Giảm">
                  −
                </button>
                <span>{quantity}</span>
                <button type="button" onClick={() => setQuantity((q) => Math.min(20, q + 1))} aria-label="Tăng">
                  +
                </button>
              </div>
              <button className="btn primary" disabled={submitting || !product.available} onClick={submit}>
                {product.available ? `Thêm vào giỏ · ${formatVnd(previewPrice)}` : 'Tạm hết hàng'}
              </button>
            </div>
          </>
        )}
        {!product && error && <div className="alert error">{error}</div>}
      </div>
    </div>
  );
}

