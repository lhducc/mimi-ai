import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, money } from '../api/client';
import type { Payment } from '../api/types';
import { Alert, Spinner, useCountdown } from '../components/Shared';
import { PAYMENT_LABEL, apiMsg, useLoad } from '../customer/util';

/** Cổng ví giả lập, dựng theo màn hình thanh toán MoMo (màu hồng sen). */
export default function Pay() {
  const { paymentId = '' } = useParams();
  const nav = useNavigate();
  const pay = useLoad<Payment>(() => api.payment(paymentId), [paymentId]);
  const p = pay.data;
  const cd = useCountdown(p?.status === 'PENDING' ? p.expires_at : undefined);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState<Payment | null>(null);

  async function act(result: 'SUCCESS' | 'FAILED' | 'CANCELLED') {
    setBusy(result);
    setError('');
    try {
      const r = await api.simulatePayment(paymentId, result);
      setDone(r);
      if (r.status === 'SUCCESS') setTimeout(() => nav(`/ve/${r.booking_code}`), 1500);
    } catch (e) {
      setError(apiMsg(e));
    } finally {
      setBusy(null);
    }
  }

  const cur = done ?? p;
  const expired = !!p && p.status === 'PENDING' && cd.expired;

  return (
    <div className="c-momo">
      <header className="c-momo-head">
        <div className="c-momo-logo" aria-hidden>mo<span>mo</span></div>
        <div>
          <b>Ví MoMo</b>
          <div className="small">Cổng thanh toán giả lập</div>
        </div>
      </header>

      <main className="c-momo-card">
        {pay.loading && <Spinner />}
        {pay.error && <Alert>{pay.error}</Alert>}
        {cur && (
          <>
            <div className="c-momo-merchant">FUTA Bus Lines · Mã đơn {cur.booking_code}</div>
            <div className="c-momo-amount" data-testid="pay-amount">{money(cur.amount)}</div>

            {cur.status === 'PENDING' && !expired && (
              <>
                <div className="c-momo-timer" role="timer">
                  Đơn hết hạn sau <b>{cd.label || '--:--'}</b>
                </div>
                {error && <Alert>{error}</Alert>}
                <div className="c-momo-actions">
                  <button className="c-momo-btn pay" disabled={!!busy} onClick={() => act('SUCCESS')}>
                    {busy === 'SUCCESS' ? 'Đang xử lý…' : 'Thanh toán'}
                  </button>
                  <button className="c-momo-btn fail" disabled={!!busy} onClick={() => act('FAILED')}>
                    Giả lập thất bại
                  </button>
                  <button className="c-momo-btn cancel" disabled={!!busy} onClick={() => act('CANCELLED')}>
                    Hủy giao dịch
                  </button>
                </div>
              </>
            )}

            {expired && (
              <>
                <Alert>Đơn đã hết hạn thanh toán. Chỗ đã được nhả.</Alert>
                <Link className="c-momo-btn pay" to="/tim-chuyen">Đặt lại</Link>
              </>
            )}

            {cur.status !== 'PENDING' && (
              <div className="c-momo-result">
                <div className={'c-momo-icon ' + (cur.status === 'SUCCESS' ? 'ok' : 'bad')}>{cur.status === 'SUCCESS' ? '✓' : '✕'}</div>
                <h2>{PAYMENT_LABEL[cur.status]}</h2>
                {cur.status === 'SUCCESS' && <p>Đang chuyển tới vé điện tử…</p>}
                <Link className="c-momo-btn pay" to={`/ve/${cur.booking_code}`}>Xem đơn {cur.booking_code}</Link>
              </div>
            )}
          </>
        )}
        <p className="c-momo-note">Đây là trang mô phỏng, không trừ tiền thật.</p>
      </main>
    </div>
  );
}
