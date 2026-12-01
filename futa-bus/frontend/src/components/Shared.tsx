/**
 * Mảnh dùng chung cho cả 4 khu vực. Worker nào cũng được import, KHÔNG được sửa file này.
 * Muốn thêm mảnh riêng thì tạo file mới trong thư mục của mình.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { useAuth, HOME_BY_ROLE } from '../auth/AuthContext';
import type { Role } from '../api/types';

/** Nhãn "Demo Sandbox" trên mọi trang. Bắt buộc có. */
export function DemoBanner() {
  return (
    <div className="demo-banner" role="note">
      Demo Sandbox — Dữ liệu và giao dịch chỉ phục vụ MoMo Tech Contest 2026. Không phải website chính thức của
      Phương Trang (FUTA Bus Lines), không xử lý tiền thật.
    </div>
  );
}

export function Spinner({ label = 'Đang tải…' }: { label?: string }) {
  return (
    <div className="state" role="status">
      <div className="spinner" />
      <span>{label}</span>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}

export function Alert({ kind = 'error', children }: { kind?: 'error' | 'success' | 'info'; children: ReactNode }) {
  return (
    <div className={`alert ${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}

export function Forbidden() {
  const { user } = useAuth();
  const home = user ? HOME_BY_ROLE[user.role] : '/dang-nhap';
  return (
    <div className="forbidden" data-testid="forbidden">
      <h1>403</h1>
      <p>Tài khoản của bạn không vào được khu vực này.</p>
      <a className="btn primary" href={home}>
        Về khu vực của bạn
      </a>
    </div>
  );
}

/** Chặn khu vực theo vai trò. Chưa đăng nhập thì đẩy sang /dang-nhap. */
export function RequireRole({ role, children }: { role: Role | Role[]; children: ReactNode }) {
  const { user, loading } = useAuth();
  const allowed = Array.isArray(role) ? role : [role];
  if (loading) return <Spinner />;
  if (!user) {
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = `/dang-nhap?next=${next}`;
    return <Spinner label="Đang chuyển tới trang đăng nhập…" />;
  }
  if (!allowed.includes(user.role)) return <Forbidden />;
  return <>{children}</>;
}

/**
 * Ảnh có đường dự phòng. Thiếu file thì hiện chữ thay vì ô trống vỡ.
 * srcs: thử lần lượt từng đường dẫn.
 */
export function Img({
  srcs,
  alt,
  fallbackLabel,
  className,
}: {
  srcs: (string | undefined)[];
  alt: string;
  fallbackLabel?: string;
  className?: string;
}) {
  const list = srcs.filter((s): s is string => !!s);
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [list.join('|')]);

  if (i >= list.length) {
    return (
      <span className={`img-fallback ${className ?? ''}`} aria-label={alt}>
        {fallbackLabel ?? alt}
      </span>
    );
  }
  return (
    <img
      className={className}
      src={list[i]}
      alt={alt}
      loading="lazy"
      onError={() => setI((n) => n + 1)}
    />
  );
}

/** Đường dẫn ảnh theo quy ước. Backend phục vụ /images/... */
export const routeImg = (routeId: string, url?: string) => [url, `/images/routes/${routeId}.jpg`];
export const busImg = (busTypeId: string, url?: string) => [url, `/images/buses/${busTypeId}.jpg`];
export const stationImg = (stationId: string, url?: string) => [url, `/images/stations/${stationId}.jpg`];
export const promoImg = (code: string, url?: string) => [url, `/images/promos/${code}.jpg`];

/** Đếm ngược, dùng cho đồng hồ giữ chỗ và đơn chờ trả tiền. */
export function useCountdown(expiresAt: string | undefined): { seconds: number; label: string; expired: boolean } {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!expiresAt) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [expiresAt]);

  if (!expiresAt) return { seconds: 0, label: '', expired: false };
  const seconds = Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000));
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return { seconds, label: `${m}:${String(s).padStart(2, '0')}`, expired: seconds === 0 };
}

/** Nhãn tiếng Việt cho mã lỗi hay gặp. Backend vẫn là nguồn chính, đây chỉ là dự phòng. */
export const ERROR_LABELS: Record<string, string> = {
  SEAT_TAKEN: 'Chỗ này vừa có người khác giữ. Chọn chỗ khác giúp mình.',
  SEAT_NOT_FOUND: 'Không tìm thấy chỗ này trên xe.',
  HOLD_EXPIRED: 'Hết thời gian giữ chỗ. Chọn lại chỗ giúp mình.',
  TOO_MANY_SEATS: 'Một lần chỉ đặt được tối đa 5 chỗ.',
  TRIP_DEPARTED: 'Chuyến này đã xuất bến.',
  TRIP_CANCELLED: 'Chuyến này đã bị hủy.',
  PRICE_CHANGED: 'Giá vừa thay đổi. Xem lại tổng tiền giúp mình.',
  CHANGE_TOO_LATE: 'Chỉ đổi chuyến được khi còn trên 24 giờ.',
  CHANGE_DIFFERENT_ROUTE: 'Chỉ đổi sang chuyến cùng tuyến.',
  ALREADY_CHECKED_IN: 'Vé này đã soát rồi.',
  WRONG_TRIP: 'Vé này không thuộc chuyến đang soát.',
  PROMO_NOT_FOUND: 'Không có mã này.',
  PROMO_EXPIRED: 'Mã đã hết hạn.',
  PROMO_NOT_STARTED: 'Mã chưa tới ngày dùng.',
  PROMO_EXHAUSTED: 'Mã đã hết lượt.',
  PROMO_MIN_TOTAL: 'Đơn chưa đủ mức tối thiểu của mã.',
  PROMO_FIRST_ORDER_ONLY: 'Mã chỉ dành cho đơn đầu tiên.',
  PROMO_ROUTE_ONLY: 'Mã chỉ dùng cho tuyến khác.',
  PROMO_BUS_TYPE_ONLY: 'Mã chỉ dùng cho loại xe khác.',
  PROMO_ROUND_TRIP_ONLY: 'Mã chỉ dùng cho vé khứ hồi.',
  PROMO_TIER_ONLY: 'Mã chỉ dành cho hạng thành viên cao hơn.',
  PROMO_TIME_WINDOW: 'Mã chỉ dùng trong khung giờ khác.',
};
