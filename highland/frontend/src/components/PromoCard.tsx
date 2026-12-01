import type { Promotion, Voucher } from '../api/types';
import { formatDate, formatVnd, PROMO_STATUS_LABEL, TIER_LABEL } from '../format';

const norm = (s: string) => s.toLowerCase().replace(/[\s.,;:!·\-–—]+/g, ' ').trim();

/** Bỏ các câu lặp lại trong cùng một đoạn ("Đơn từ 99.000đ. Đơn từ 99.000đ" chỉ giữ một lần). */
export function dedupeSentences(text: string): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of text.split(/(?<=[.;!])\s+|\n+/)) {
    const key = norm(part);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(part.trim());
  }
  return out.join(' ');
}

/** Câu mô tả điều kiện: ưu tiên condition_text của backend, thiếu thì ghép từ các field. Mỗi ý chỉ xuất hiện một lần. */
export function conditionText(p: Promotion): string {
  if (p.condition_text) return dedupeSentences(p.condition_text);
  const parts: string[] = [];
  if (p.min_subtotal > 0) parts.push(`Đơn từ ${formatVnd(p.min_subtotal)}`);
  if (p.max_discount != null) parts.push(`giảm tối đa ${formatVnd(p.max_discount)}`);
  if (p.first_order_only) parts.push('chỉ đơn đầu tiên');
  if (p.fulfillment_type) parts.push(p.fulfillment_type === 'DELIVERY' ? 'chỉ đơn giao hàng' : 'chỉ đơn tự đến lấy');
  if (p.min_tier) parts.push(`hạng ${TIER_LABEL[p.min_tier] ?? p.min_tier} trở lên`);
  return dedupeSentences(parts.join(', ') || p.description || '');
}

/** Điều kiện đã bỏ phần nhắc lại mức giảm (mức giảm đã có dòng riêng); rỗng nếu không còn gì để nói. */
export function conditionDetail(p: Promotion): string {
  const dt = discountText(p);
  let cond = conditionText(p);
  if (cond.toLowerCase().startsWith(dt.toLowerCase())) {
    cond = cond.slice(dt.length).replace(/^[\s,.:;–-]+/, '');
    cond = cond.charAt(0).toUpperCase() + cond.slice(1);
  }
  return norm(cond) === norm(dt) ? '' : cond;
}

export function discountText(p: Promotion): string {
  if (p.type === 'FREE_SHIP') return p.discount_amount ? `Miễn phí ship tới ${formatVnd(p.discount_amount)}` : 'Miễn phí giao hàng';
  if (p.type === 'FIXED') return `Giảm ${formatVnd(p.discount_amount ?? 0)}`;
  return `Giảm ${p.discount_percent ?? 0}%`;
}

/** Số to ở ô bên trái của thẻ: "20%", "20K", "FREE". */
function stubText(p: Promotion): string {
  if (p.type === 'FREE_SHIP') return 'FREE';
  if (p.type === 'FIXED') {
    const a = p.discount_amount ?? 0;
    return a >= 1000 && a % 1000 === 0 ? `${a / 1000}K` : formatVnd(a);
  }
  return `${p.discount_percent ?? 0}%`;
}

const STATUS_REASON: Record<string, string> = {
  UPCOMING: 'Chưa đến thời gian áp dụng.',
  EXPIRED: 'Mã đã hết hạn.',
  EXHAUSTED: 'Mã đã hết lượt sử dụng.',
};

interface Props {
  promo: Promotion | Voucher;
  onUse?: (code: string) => void;
  onCopy?: (code: string) => void;
  copied?: boolean;
  useLabel?: string;
}

/** Thẻ voucher: mã, mức giảm, điều kiện (mỗi thứ một lần). Mã không dùng được thì xám và ghi lý do. */
export default function PromoCard({ promo, onUse, onCopy, copied, useLabel = 'Dùng ngay' }: Props) {
  const voucher = promo as Voucher;
  const status = promo.status ?? 'ACTIVE';
  const blocked = 'usable' in promo && !voucher.usable;
  const unusable = status !== 'ACTIVE' || blocked;
  const reason = blocked && voucher.unusable_reason ? voucher.unusable_reason : status !== 'ACTIVE' ? STATUS_REASON[status] : null;

  // Mã, mức giảm và điều kiện mỗi thứ hiện đúng một lần: bỏ đoạn đầu của điều kiện nếu nó chỉ nhắc lại mức giảm,
  // và chỉ dùng tiêu đề khi không có điều kiện (backend thường đặt tiêu đề là bản rút gọn của chính điều kiện).
  const dt = discountText(promo);
  const cond = conditionDetail(promo);
  const showCond = !!cond;
  const showTitle = !!promo.title && !showCond && norm(promo.title) !== norm(dt);

  return (
    <article className={'voucher-card' + (unusable ? ' dim' : '')} data-testid={`voucher-${promo.code}`}>
      <div className="voucher-stub" aria-hidden>
        <span className="voucher-stub-value">{stubText(promo)}</span>
        <span className="voucher-stub-label">{promo.type === 'FREE_SHIP' ? 'vận chuyển' : 'ưu đãi'}</span>
      </div>
      <div className="voucher-body">
        <div className="voucher-top">
          <span className="promo-code">{promo.code}</span>
          <span className={`chip-status status-${status.toLowerCase()}`}>{PROMO_STATUS_LABEL[status]}</span>
        </div>
        {showTitle && <h3>{promo.title}</h3>}
        <p className="voucher-discount">{discountText(promo)}</p>
        {showCond && <p className="muted small voucher-cond">{cond}</p>}
        {(promo.valid_from || promo.valid_to) && (
          <p className="muted small">
            Hiệu lực: {formatDate(promo.valid_from) || '…'} – {formatDate(promo.valid_to) || '…'}
          </p>
        )}
        {unusable && reason && <p className="small voucher-reason">Chưa dùng được: {reason}</p>}
        <div className="voucher-actions">
          {onCopy && (
            <button type="button" className="btn small" onClick={() => onCopy(promo.code)}>
              {copied ? '✓ Đã sao chép' : 'Sao chép mã'}
            </button>
          )}
          {onUse && (
            <button type="button" className="btn primary small" disabled={unusable} onClick={() => onUse(promo.code)}>
              {useLabel}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}