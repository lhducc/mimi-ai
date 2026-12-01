import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, errorMessage } from '../api/client';
import { ERROR_LABELS } from '../components/Shared';
import type { BookingStatus, PaymentStatus } from '../api/types';

/** Câu lỗi tiếng Việt: ưu tiên mã lỗi trong ERROR_LABELS, không có thì dùng lời của server. */
export function apiMsg(e: unknown): string {
  if (e instanceof ApiError) return ERROR_LABELS[e.code] ?? e.message;
  return errorMessage(e);
}

/** Nhãn cho mã lỗi lấy từ `issues[]` của báo giá. */
export const issueMsg = (code: string, message: string) => ERROR_LABELS[code] ?? message;

/**
 * Chuẩn hoá số điện thoại Việt Nam về dạng 10 số bắt đầu bằng 0.
 * Nhận cả cách người ta hay gõ: "0366 250 704", "0366.250.704", "+84366250704",
 * "84366250704", "(036) 625 0704". Không đúng thì trả về chuỗi rỗng.
 */
export function normalizePhone(raw: string | undefined): string {
  if (!raw) return '';
  // Bỏ khoảng trắng, dấu chấm, gạch, ngoặc — những thứ người ta gõ cho dễ đọc.
  let s = raw.replace(/[\s.()-]/g, '');
  if (s.startsWith('+84')) s = '0' + s.slice(3);
  else if (s.startsWith('0084')) s = '0' + s.slice(4);
  else if (s.startsWith('84') && s.length === 11) s = '0' + s.slice(2);
  return /^0\d{9}$/.test(s) ? s : '';
}

const p2 = (n: number) => String(n).padStart(2, '0');
/** Date -> "2026-12-03" theo giờ máy (không lệch múi giờ). */
export const ymd = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const todayStr = () => ymd(new Date());
export function addDays(s: string, n: number): string {
  const [y, m, d] = s.split('-').map(Number);
  return ymd(new Date(y, m - 1, d + n));
}
/** "2026-12-03" -> "Thứ Năm, 03/12/2026" */
export function dateLong(s: string | undefined): string {
  if (!s) return '';
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
}
export function dateTimeVN(iso: string | undefined): string {
  if (!iso) return '';
  return new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric', hour12: false });
}

export const BOOKING_LABEL: Record<BookingStatus, { text: string; cls: string }> = {
  PENDING_PAYMENT: { text: 'Chờ thanh toán', cls: 'warn' },
  CONFIRMED: { text: 'Đã xác nhận', cls: 'ok' },
  CHECKED_IN: { text: 'Đã soát vé', cls: 'ok' },
  BOARDED: { text: 'Đã lên xe', cls: 'ok' },
  COMPLETED: { text: 'Hoàn thành', cls: '' },
  CANCELLED: { text: 'Đã hủy', cls: 'danger' },
  EXPIRED: { text: 'Hết hạn thanh toán', cls: 'danger' },
};

export const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  PENDING: 'Chưa thanh toán',
  SUCCESS: 'Đã thanh toán',
  FAILED: 'Thanh toán thất bại',
  CANCELLED: 'Đã hủy thanh toán',
  EXPIRED: 'Hết hạn',
  REFUND_PENDING: 'Đang hoàn tiền',
  REFUNDED: 'Đã hoàn tiền',
};

/** 4 khung giờ cố định của backend. */
export const TIME_BUCKETS: Record<string, [string, string]> = {
  early: ['00:00', '04:59'],
  morning: ['05:00', '11:59'],
  afternoon: ['12:00', '17:59'],
  evening: ['18:00', '23:59'],
};

export const AMENITY_LABEL: Record<string, string> = {
  wifi: 'Wifi',
  water: 'Nước uống',
  blanket: 'Chăn đắp',
  usb: 'Cổng sạc USB',
  toilet: 'Nhà vệ sinh',
  tv: 'Màn hình TV',
};

/** Tải dữ liệu, có loading/error/reload. `fn` chạy lại khi `deps` đổi. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const reload = useCallback(async (silent = false) => {
    const mine = ++seq.current;
    if (!silent) setLoading(true);
    try {
      const r = await fnRef.current();
      if (mine !== seq.current) return;
      setData(r);
      setError(null);
    } catch (e) {
      if (mine !== seq.current) return;
      setError(apiMsg(e));
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, error, loading, reload, setData };
}
