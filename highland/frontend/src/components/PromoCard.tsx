import type { Promotion, Voucher } from '../api/types';
import { formatDate, formatVnd, PROMO_STATUS_LABEL, TIER_LABEL } from '../format';
import Img from './Img';

/** Câu mô tả điều kiện: ưu tiên condition_text của backend, thiếu thì tự ghép từ các field. */
export function conditionText(p: Promotion): string {
  if (p.condition_text) return p.condition_text;
  const parts: string[] = [];
  if (p.min_subtotal > 0) parts.push(`Đơn từ ${formatVnd(p.min_subtotal)}`);
  if (p.max_discount != null) parts.push(`giảm tối đa ${formatVnd(p.max_discount)}`);
  if (p.first_order_only) parts.push('chỉ đơn đầu tiên');
  if (p.fulfillment_type) parts.push(p.fulfillment_type === 'DELIVERY' ? 'chỉ đơn giao hàng' : 'chỉ đơn tự đến lấy');
  if (p.min_tier) parts.push(`hạng ${TIER_LABEL[p.min_tier] ?? p.min_tier} trở lên`);
  return parts.join(', ') || p.description || '';
}

export function discountText(p: Promotion): string {
  if (p.type === 'FREE_SHIP') return p.discount_amount ? `Miễn phí ship tới ${formatVnd(p.discount_amount)}` : 'Miễn phí giao hàng';
  if (p.type === 'FIXED') return `Giảm ${formatVnd(p.discount_amount ?? 0)}`;
  return `Giảm ${p.discount_percent ?? 0}%`;
}

interface Props {
  promo: Promotion | Voucher;
  onUse?: (code: string) => void;
  onCopy?: (code: string) => void;
  copied?: boolean;
  useLabel?: string;
}

export default function PromoCard({ promo, onUse, onCopy, copied, useLabel = 'Dùng ngay' }: Props) {
  const voucher = promo as Voucher;
  const status = promo.status ?? 'ACTIVE';
  const blocked = 'usable' in promo && !voucher.usable;
  return (
    <article className={'voucher-card' + (status !== 'ACTIVE' ? ' dim' : '')} data-testid={`voucher-${promo.code}`}>
      <div className="voucher-art">
        <Img
          srcs={[promo.image_url, '/images/banners/promo-sandbox.jpg']}
          alt={promo.title}
          fallbackLabel="%"
        />
        <span className={`chip-status status-${status.toLowerCase()}`}>{PROMO_STATUS_LABEL[status]}</span>
      </div>
      <div className="voucher-body">
        <div className="promo-code">{promo.code}</div>
        <h3>{promo.title}</h3>
        <p className="voucher-discount">{discountText(promo)}</p>
        <p className="muted small voucher-cond">{conditionText(promo)}</p>
        {(promo.valid_from || promo.valid_to) && (
          <p className="muted small">
            Hiệu lực: {formatDate(promo.valid_from) || '…'} – {formatDate(promo.valid_to) || '…'}
          </p>
        )}
        {blocked && voucher.unusable_reason && <p className="small error-text">Chưa dùng được: {voucher.unusable_reason}</p>}
        <div className="row">
          {onUse && (
            <button className="btn primary small" disabled={status !== 'ACTIVE' || blocked} onClick={() => onUse(promo.code)}>
              {useLabel}
            </button>
          )}
          {onCopy && (
            <button className="btn small" onClick={() => onCopy(promo.code)}>
              {copied ? 'Đã sao chép' : 'Sao chép mã'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
