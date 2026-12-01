const TZ = 'Asia/Ho_Chi_Minh';

export const vnd = (n: number | null | undefined) =>
  n == null ? '—' : new Intl.NumberFormat('vi-VN').format(n) + ' đ';

export const time = (iso: string) =>
  new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ }).format(new Date(iso));

export const dateLong = (iso: string) =>
  new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: TZ }).format(new Date(iso));

export const dateTime = (iso: string) => `${time(iso)} · ${new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: TZ }).format(new Date(iso))}`;

/** YYYY-MM-DD in cinema local time. */
export const localDay = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);

export function nextDays(n: number) {
  const out: { key: string; dow: string; dm: string }[] = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(Date.now() + i * 86400000);
    out.push({
      key: localDay(d),
      dow: i === 0 ? 'Hôm nay' : new Intl.DateTimeFormat('vi-VN', { weekday: 'short', timeZone: TZ }).format(d),
      dm: new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', timeZone: TZ }).format(d),
    });
  }
  return out;
}

export const AGE_LABEL: Record<string, string> = {
  NA: 'Chưa xác minh phân loại', P: 'P · Mọi lứa tuổi', K: 'K · Dưới 13 cần người lớn đi kèm', T13: 'T13 · Từ 13 tuổi', T16: 'T16 · Từ 16 tuổi', T18: 'T18 · Từ 18 tuổi',
};

export const SEAT_LABEL: Record<string, string> = { STANDARD: 'Ghế thường', VIP: 'Ghế VIP', COUPLE: 'Ghế đôi' };

export const STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: 'Chờ thanh toán', CONFIRMED: 'Đã xác nhận', CANCELLED: 'Đã huỷ', EXPIRED: 'Hết hạn giữ ghế', REFUNDED: 'Đã hoàn tiền',
  VALID: 'Hợp lệ', USED: 'Đã soát', NOW_SHOWING: 'Đang chiếu', COMING_SOON: 'Sắp chiếu', SPECIAL: 'Suất đặc biệt', ARCHIVED: 'Lưu trữ',
};
