/** Giữ chỗ và đơn đang soạn, lưu sessionStorage để quay lại trang không mất. */
import type { SeatHold } from '../api/types';

export interface StoredHold {
  hold_token: string;
  seats: string[];
  expires_at: string;
}

export interface Checkout {
  trip_id: string;
  pickup_id?: string;
  dropoff_id?: string;
  /** Chuyến về (khứ hồi), nếu có. */
  ret_trip_id?: string;
}

const read = <T>(k: string): T | null => {
  try {
    const s = sessionStorage.getItem(k);
    return s ? (JSON.parse(s) as T) : null;
  } catch {
    return null;
  }
};
const write = (k: string, v: unknown) => {
  try {
    if (v == null) sessionStorage.removeItem(k);
    else sessionStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* bỏ qua */
  }
};

export const getHold = (tripId: string): StoredHold | null => {
  const h = read<StoredHold>(`futa.hold.${tripId}`);
  if (h && new Date(h.expires_at).getTime() <= Date.now()) {
    write(`futa.hold.${tripId}`, null);
    return null;
  }
  return h;
};
export const setHold = (tripId: string, h: SeatHold | null) =>
  write(`futa.hold.${tripId}`, h && { hold_token: h.hold_token, seats: h.seats, expires_at: h.expires_at });

export const getCheckout = () => read<Checkout>('futa.checkout');
export const setCheckout = (c: Checkout | null) => write('futa.checkout', c);

/** Khách chưa đăng nhập cần số điện thoại để xem lại vé. */
export const getPhone = (code: string) => read<string>(`futa.phone.${code}`);
export const setPhone = (code: string, phone: string) => write(`futa.phone.${code}`, phone);
