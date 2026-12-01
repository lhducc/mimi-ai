/**
 * Các trường mới của mục 15 (nhà xe, điểm đón, nhãn...). types.ts dùng chung nên không sửa:
 * mọi trường ở đây đều TÙY CHỌN để trang vẫn chạy khi backend chưa trả đủ.
 */
import type { StopPoint, TripDetail, TripLeg, TripSummary } from '../api/types';

export interface OperatorLite {
  id: string;
  name: string;
  short_name?: string;
  logo_url?: string;
  rating?: number;
  review_count?: number;
  is_featured?: boolean;
  gallery?: string[];
  boarding_guide?: string[];
  cancel_policy?: string;
  hotline?: string;
}

export interface TripExtra {
  operator?: OperatorLite;
  pickup_name?: string;
  dropoff_name?: string;
  points_earn?: number;
  refund_badge?: string;
  promo_badge?: { code: string; label: string };
  tags?: string[];
  is_top_pick?: boolean;
}

export type CardTrip = TripSummary & TripExtra;
export type DetailTrip = TripDetail & TripExtra;
export type LegWithTop = TripLeg & { top_picks?: string[] };

export interface StopExtra {
  full_address?: string;
  note?: string;
  fee?: number;
  fee_label?: string;
  min_passengers?: number;
  min_passengers_label?: string;
}
export type Stop = StopPoint & StopExtra;

export interface AmenityDef {
  code: string;
  label: string;
  icon: string;
}

export interface OperatorDetail extends OperatorLite {
  amenities?: AmenityDef[];
}

export const TAG_LABEL: Record<string, string> = {
  FEATURED: 'Nhà xe tuyển chọn',
  LAST_MINUTE: 'Ưu đãi giờ chót',
  CHEAPEST: 'Giá tốt nhất',
  FASTEST: 'Nhanh nhất',
};

/** Nhãn dự phòng khi /bus/amenities chưa có. */
export const AMENITY_FALLBACK: AmenityDef[] = [
  { code: 'curtain', label: 'Rèm kéo', icon: 'curtain' },
  { code: 'tv', label: 'Ti vi', icon: 'tv' },
  { code: 'charger', label: 'Cáp sạc điện thoại', icon: 'plug' },
  { code: 'headphone', label: 'Jack cắm tai nghe nhạc riêng mỗi giường', icon: 'headphone' },
  { code: 'wifi', label: 'Wifi miễn phí', icon: 'wifi' },
  { code: 'water', label: 'Nước uống miễn phí', icon: 'water' },
  { code: 'blanket', label: 'Chăn đắp', icon: 'blanket' },
  { code: 'toilet', label: 'Nhà vệ sinh trên xe', icon: 'toilet' },
  { code: 'usb', label: 'Cổng sạc USB', icon: 'usb' },
  { code: 'pillow', label: 'Gối nằm', icon: 'pillow' },
];

export const REFUND_TABLE: [string, string][] = [
  ['Hủy trước giờ xuất bến hơn 24 giờ', 'Hoàn 90%'],
  ['Hủy từ 12 đến 24 giờ', 'Hoàn 70%'],
  ['Hủy dưới 12 giờ', 'Không hoàn tiền'],
];

const p2 = (n: number) => String(n).padStart(2, '0');
const parse = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
/** "2026-12-03" -> "Thứ 5, 03/12/2026" (CN = Chủ nhật). */
export function dateMomo(s: string | undefined): string {
  if (!s) return '';
  const d = parse(s.slice(0, 10));
  const wd = d.getDay() === 0 ? 'CN' : `Thứ ${d.getDay() + 1}`;
  return `${wd}, ${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`;
}
/** "2026-12-02" -> "T4 - 02/12" */
export function dayTab(s: string): string {
  const d = parse(s);
  const wd = d.getDay() === 0 ? 'CN' : `T${d.getDay() + 1}`;
  return `${wd} - ${p2(d.getDate())}/${p2(d.getMonth() + 1)}`;
}
/** ISO instant -> "YYYY-MM-DD" theo giờ máy. */
export function isoDay(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}
/** 300 -> "5 tiếng 00 phút" */
export function durationMomo(minutes: number): string {
  return `${Math.floor(minutes / 60)} tiếng ${p2(minutes % 60)} phút`;
}

/** Thứ tự điểm ưu tiên trong tag: chỉ lấy tag đã biết. */
export const knownTags = (t: TripExtra) => (t.tags ?? []).filter((x) => TAG_LABEL[x]);
