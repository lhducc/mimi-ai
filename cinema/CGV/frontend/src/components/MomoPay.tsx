import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, type Booking } from '../api/client';

/** MoMo result codes shown after the browser comes back from MoMo's TEST payment page. */
const MOMO_MESSAGE: Record<string, string> = {
  '1006': 'Bạn đã huỷ thanh toán trên MoMo. Ghế vẫn được giữ đến hết thời gian, bạn có thể thử lại.',
  '1005': 'Phiên thanh toán MoMo đã hết hạn. Hãy tạo lại thanh toán.',
  '1001': 'Ví MoMo không đủ số dư. Hãy thử lại hoặc dùng phương thức khác.',
};

/** Starts a MoMo TEST-environment payment for a pending booking and sends the browser to MoMo's payment page. */
export function MomoPayButton({ b, disabled }: { b: Booking; disabled: boolean }) {
  const start = useMutation({
    mutationFn: () => api<{ payUrl: string | null }>(`/api/payments/momo/${b.id}`, { method: 'POST' }),
    onSuccess: (r) => { if (r.payUrl) window.location.assign(r.payUrl); },
  });
  return (
    <>
      <button className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#a50064] px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        disabled={disabled || start.isPending} onClick={() => start.mutate()} data-testid="momo-pay">
        <span className="grid h-5 w-5 place-items-center rounded bg-white text-[10px] font-black text-[#a50064]" aria-hidden="true">mo</span>
        {start.isPending ? 'Đang chuyển sang MoMo…' : 'Thanh toán bằng MoMo (môi trường test)'}
      </button>
      <p className="text-xs text-mute">Cổng MoMo sandbox: không trừ tiền thật. Dùng tài khoản / thẻ test do MoMo cung cấp cho nhà phát triển.</p>
      {start.error && <p className="text-sm text-bad" role="alert">{(start.error as ApiError).message}</p>}
    </>
  );
}

/** After MoMo redirects back with a non-success code: re-checks the order with MoMo once and shows the reason. */
export function MomoReturnNotice({ bookingId }: { bookingId: number }) {
  const [params] = useSearchParams();
  const code = params.get('momo');
  const qc = useQueryClient();
  const check = useMutation({
    mutationFn: () => api<{ bookingId: number }>(`/api/payments/momo/${bookingId}/check`, { method: 'POST' }),
    onSettled: () => qc.invalidateQueries({ queryKey: ['booking', String(bookingId)] }),
  });
  useEffect(() => { if (code) check.mutate(); }, [code]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!code) return null;
  return (
    <p className="rounded-md border border-warn/40 bg-warn/10 p-3 text-sm text-warn" role="alert">
      {MOMO_MESSAGE[code] ?? `Thanh toán MoMo chưa thành công (mã ${code}). Ghế vẫn được giữ đến hết thời gian, bạn có thể thử lại.`}
    </p>
  );
}

