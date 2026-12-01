import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import type { Booking } from '../api/types';
import { getPhone, setPhone } from './store';
import { useLoad } from './util';

/**
 * Lấy đơn theo mã. Đã đăng nhập thì thử /me/bookings trước; không được thì tra bằng
 * mã + số điện thoại (lấy từ ?phone= hoặc từ lần đặt trước trong phiên này).
 */
export function useBooking(code: string) {
  const { user, loading: authLoading } = useAuth();
  const [sp] = useSearchParams();
  const phone = sp.get('phone') ?? getPhone(code) ?? undefined;

  const res = useLoad<Booking | null>(async () => {
    if (authLoading) return null;
    if (user) {
      try {
        return await api.myBooking(code);
      } catch (e) {
        if (!phone) throw e;
      }
    }
    if (!phone) return null;
    const b = await api.bookingByCode(code, phone);
    setPhone(code, phone);
    return b;
  }, [code, user?.id, authLoading, phone]);

  return { ...res, needPhone: !authLoading && !res.loading && !res.data && !res.error, phone };
}
