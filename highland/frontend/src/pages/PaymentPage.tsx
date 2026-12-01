import PageSkeleton from '../components/PageSkeleton';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import type { Payment, SimulationResult } from '../api/types';
import DemoBanner from '../components/DemoBanner';
import { formatVnd, paymentStatusLabel } from '../format';

/** Cổng thanh toán giả lập (thay cho trang ví điện tử thật). */
export default function PaymentPage() {
  const { paymentId = '' } = useParams();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const navigate = useNavigate();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    api.payment(paymentId).then(setPayment).catch((e) => setError(e.message));
  }, [paymentId]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  async function submit(result: SimulationResult) {
    setBusy(true);
    setError(null);
    try {
      const p = await api.simulatePayment(paymentId, result, token);
      setPayment(p);
      setTimeout(() => navigate(`/don-hang/${p.reference_id}`), 1200);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const remaining = payment ? Math.max(0, Math.floor((Date.parse(payment.expires_at) - now) / 1000)) : 0;
  const pending = payment?.status === 'PENDING' && remaining > 0;

  return (
    <div className="pay-page">
      <DemoBanner />
      <div className="pay-card">
        <div className="pay-brand">Sandbox Wallet</div>
        <p className="muted small">Cổng thanh toán giả lập · không dùng tiền thật</p>
        {!payment && !error && <PageSkeleton />}
        {payment && (
          <>
            <div className="pay-amount">{formatVnd(payment.amount)}</div>
            <p className="muted">Thanh toán đơn hàng Bamboo Bean Sandbox</p>
            <p>
              Trạng thái: <strong data-testid="payment-status">{paymentStatusLabel[payment.status]}</strong>
            </p>
            {payment.transaction_reference && <p className="small">Mã giao dịch: {payment.transaction_reference}</p>}
            {payment.failure_reason && <p className="small error-text">{payment.failure_reason}</p>}
            {pending && (
              <>
                <p className="small muted">
                  Hết hạn sau {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
                </p>
                {!token && <div className="alert error">Thiếu checkout token trong đường dẫn.</div>}
                <div className="pay-actions">
                  <button className="btn primary block" disabled={busy || !token} onClick={() => submit('SUCCESS')}>
                    Xác nhận thanh toán
                  </button>
                  <button className="btn block" disabled={busy || !token} onClick={() => submit('FAILED')}>
                    Giả lập thanh toán thất bại
                  </button>
                  <button className="link" disabled={busy || !token} onClick={() => submit('CANCELLED')}>
                    Hủy thanh toán
                  </button>
                </div>
              </>
            )}
            {!pending && (
              <Link className="btn block" to={`/don-hang/${payment.reference_id}`}>
                Xem đơn hàng
              </Link>
            )}
          </>
        )}
        {error && <div className="alert error">{error}</div>}
      </div>
    </div>
  );
}
