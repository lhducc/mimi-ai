import type { OrderPaymentStatus, PaymentStatus } from './api/types';

const vnd = new Intl.NumberFormat('vi-VN');

export function formatVnd(amount: number | null | undefined): string {
  if (amount == null) return '—';
  return `${vnd.format(amount)}đ`;
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  });
}

export const paymentStatusLabel: Record<OrderPaymentStatus | PaymentStatus, string> = {
  UNPAID: 'Chưa thanh toán',
  PENDING: 'Đang chờ thanh toán',
  PAID: 'Đã thanh toán',
  SUCCESS: 'Thành công',
  FAILED: 'Thất bại',
  CANCELLED: 'Đã hủy',
  EXPIRED: 'Hết hạn',
  REFUND_PENDING: 'Chờ hoàn tiền',
};

export function optionSummary(options: { group_id: string; name: string }[]): string {
  return options.map((o) => o.name).join(' · ');
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export const TIER_LABEL: Record<string, string> = {
  MEMBER: 'Thành viên',
  SILVER: 'Bạc',
  GOLD: 'Vàng',
  DIAMOND: 'Kim cương',
};

export const TIER_MIN_POINTS: Record<string, number> = { MEMBER: 0, SILVER: 500, GOLD: 1500, DIAMOND: 4000 };

export const PROMO_STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'Đang diễn ra',
  UPCOMING: 'Sắp diễn ra',
  EXPIRED: 'Đã hết hạn',
  EXHAUSTED: 'Hết lượt',
};

export const DELIVERY_LABEL: Record<string, string> = {
  UNASSIGNED: 'Đang tìm tài xế',
  ASSIGNED: 'Tài xế đang đến quán',
  PICKED_UP: 'Tài xế đang giao hàng',
  DELIVERED: 'Đã giao hàng',
  FAILED: 'Giao hàng không thành công',
};
