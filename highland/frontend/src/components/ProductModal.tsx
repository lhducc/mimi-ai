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

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const minSizePrice = product ? Math.min(...product.sizes.map((s) => s.price)) : 0;
  // Nhóm bắt buộc mà khách chưa chọn đủ: chặn nút thêm và nói rõ còn thiếu nhóm nào.
  const missing = product
    ? product.option_groups.filter((g) => g.required && (selection[g.id]?.length ?? 0) < Math.max(1, g.min_select))
    : [];
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal product-modal" role="dialog" aria-modal="true" aria-label={product?.name ?? 'Chọn món'} onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Đóng">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        {!product && !error && (
          <div className="modal-scroll" aria-busy="true">
            <div className="modal-photo skeleton" />
            <div className="modal-body">
              <span className="skeleton skeleton-line" style={{ width: '60%', height: '1.5rem' }} />
              <span className="skeleton skeleton-line" style={{ width: '90%' }} />
              <span className="skeleton skeleton-line" style={{ width: '75%' }} />
            </div>
          </div>
        )}
        {product && (
          <>
            <div className="modal-scroll">
              <div className="modal-photo">
                <ProductImage id={product.id} name={product.name} imageUrl={product.image_url} categoryId={product.category_id} />
              </div>
              <div className="modal-body">
                <div className="modal-title-row">
                  <h2>{product.name}</h2>
                  {!product.available && <span className="tag sold-out">Hết hàng</span>}
                </div>
                {product.description && <p className="modal-desc">{product.description}</p>}

                {product.sizes.length > 1 && (
                  <fieldset className="option-group">
                    <legend>
                      <span className="option-title">Chọn size</span>
                      <span className="req-mark required">Bắt buộc</span>
                    </legend>
                    <div className="option-list">
                      {product.sizes.map((s) => {
                        const extra = s.price - minSizePrice;
                        return (
                          <label key={s.code} className={'option-row' + (size === s.code ? ' active' : '')}>
                            <input type="radio" name="size" checked={size === s.code} onChange={() => setSize(s.code)} />
                            <span className="option-mark radio" aria-hidden />
                            <span className="option-name">{s.label} <small className="muted">({s.code})</small></span>
                            <span className="option-price">{extra > 0 ? `+${formatVnd(extra)}` : 'Giá gốc'}</span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                )}

                {product.option_groups.map((g) => {
                  const multi = g.selection_type === 'MULTI';
                  const chosen = selection[g.id] ?? [];
                  return (
                    <fieldset className="option-group" key={g.id} data-testid={`option-group-${g.id}`}>
                      <legend>
                        <span className="option-title">{g.name}</span>
                        <span className={'req-mark' + (g.required ? ' required' : '')}>{g.required ? 'Bắt buộc' : 'Tùy chọn'}</span>
                        {multi && <span className="option-hint">Chọn tối đa {g.max_select}</span>}
                      </legend>
                      <div className="option-list">
                        {g.options.map((o) => {
                          const on = chosen.includes(o.id);
                          return (
                            <label key={o.id} className={'option-row' + (on ? ' active' : '') + (o.available ? '' : ' off')}>
                              <input
                                type={multi ? 'checkbox' : 'radio'}
                                name={g.id}
                                checked={on}
                                disabled={!o.available || (multi && !on && chosen.length >= g.max_select)}
                                onChange={() => toggle(g, o.id)}
                              />
                              <span className={'option-mark ' + (multi ? 'check' : 'radio')} aria-hidden />
                              <span className="option-name">{o.name}</span>
                              <span className="option-price">{!o.available ? 'Hết' : o.price > 0 ? `+${formatVnd(o.price)}` : ''}</span>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                  );
                })}

                <label className="field">
                  <span className="option-title">Ghi chú cho quầy</span>
                  <input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="VD: Ít ngọt" />
                </label>

                {error && <div className="alert error">{error}</div>}
              </div>
            </div>

            <div className="modal-foot">
              <div className="qty">
                <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Giảm">
                  −
                </button>
                <span aria-live="polite">{quantity}</span>
                <button type="button" onClick={() => setQuantity((q) => Math.min(20, q + 1))} aria-label="Tăng">
                  +
                </button>
              </div>
              <button className="btn primary add-btn" disabled={submitting || !product.available || missing.length > 0} onClick={submit}>
                {!product.available
                  ? 'Tạm hết hàng'
                  : missing.length > 0
                    ? `Chọn ${missing[0].name.toLowerCase()}`
                    : `Thêm vào giỏ · ${formatVnd(previewPrice)}`}
              </button>
            </div>
          </>
        )}
        {!product && error && <div className="modal-body"><div className="alert error">{error}</div></div>}
      </div>
    </div>
  );
}