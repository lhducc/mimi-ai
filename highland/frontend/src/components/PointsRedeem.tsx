import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Cart } from '../api/types';
import { formatVnd } from '../format';

const STEP = 100;

interface Props {
  cart: Cart;
  busy?: boolean;
  error?: string | null;
  onApply: (points: number) => void;
}

/** "Dùng điểm": 1 điểm = 1đ, bội số của 100, tối đa 50% tạm tính và không quá số điểm đang có. */
export default function PointsRedeem({ cart, busy, error, onApply }: Props) {
  const [loyaltyPoints, setLoyaltyPoints] = useState<number | null>(null);
  const used = cart.pricing.points_discount ?? 0;

  useEffect(() => {
    // Giỏ trả points_available thì dùng; chưa có thì hỏi hạng thành viên.
    if (cart.points_available != null) return;
    api.loyalty().then((l) => setLoyaltyPoints(l.points)).catch(() => setLoyaltyPoints(null));
  }, [cart.points_available]);

  // Điểm đang dùng trong giỏ cũng nằm trong số dư gốc nếu backend trừ khi đặt đơn; points_available là số dư hiện có.
  const available = cart.points_available ?? loyaltyPoints ?? 0;
  const half = Math.floor(cart.pricing.subtotal / 2);
  const cap = Math.floor(Math.min(available, half) / STEP) * STEP;
  const [value, setValue] = useState(used);
  useEffect(() => setValue(used), [used]);

  if (cart.points_available == null && loyaltyPoints == null) return null;

  return (
    <div className="points" data-testid="points-redeem">
      <div className="points-head">
        <h3>Dùng điểm</h3>
        <span className="small" data-testid="points-available">
          Bạn có <strong>{new Intl.NumberFormat('vi-VN').format(available)}</strong> điểm
        </span>
      </div>
      {cap < STEP ? (
        <p className="muted small">
          {available < STEP ? 'Bạn chưa đủ 100 điểm để đổi.' : 'Giá trị đơn chưa đủ để dùng điểm (tối đa 50% tạm tính).'}
        </p>
      ) : (
        <>
          <div className="points-ctl">
            <input
              type="range"
              aria-label="Số điểm muốn dùng"
              data-testid="points-range"
              min={0}
              max={cap}
              step={STEP}
              value={Math.min(value, cap)}
              onChange={(e) => setValue(Number(e.target.value))}
            />
            <input
              type="number"
              aria-label="Điểm dùng"
              data-testid="points-input"
              min={0}
              max={cap}
              step={STEP}
              value={value}
              onChange={(e) => setValue(Math.max(0, Math.round(Number(e.target.value) / STEP) * STEP))}
            />
          </div>
          <p className="muted small">
            1 điểm = 1đ. Tối đa {new Intl.NumberFormat('vi-VN').format(cap)} điểm (50% tạm tính {formatVnd(cart.pricing.subtotal)}).
          </p>
          <div className="row">
            <button type="button" className="btn small" onClick={() => setValue(cap)} disabled={busy}>
              Dùng tối đa
            </button>
            <button type="button" className="btn primary small" data-testid="points-apply" disabled={busy || value === used} onClick={() => onApply(value)}>
              Áp dụng điểm
            </button>
            {used > 0 && (
              <button type="button" className="link" disabled={busy} onClick={() => onApply(0)}>
                Bỏ dùng điểm
              </button>
            )}
          </div>
        </>
      )}
      {error && (
        <div className="alert error" role="alert" data-testid="points-error">
          {error}
        </div>
      )}
    </div>
  );
}
