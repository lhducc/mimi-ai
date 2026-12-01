/** Mảnh dùng chung cho admin, quầy vé và tài xế (cả ba đều thuộc worker C). */
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { api, ApiError } from '../api/client';
import { ERROR_LABELS } from '../components/Shared';
import type { Deck, Seat } from '../api/types';

/** Hiện lỗi theo `code` + ERROR_LABELS, không có thì dùng câu của server. */
export function errMsg(e: unknown): string {
  if (e instanceof ApiError) return ERROR_LABELS[e.code] ?? e.message;
  if (e instanceof Error) return e.message;
  return 'Có lỗi xảy ra. Thử lại giúp mình.';
}

export const errCode = (e: unknown): string => (e instanceof ApiError ? e.code : '');

/** Gọi API tự do, có kiểu. */
export const raw = <T,>(path: string, method = 'GET', body?: unknown, params?: Record<string, unknown>) =>
  api.raw<T>(path, { method, body, params });

/** Danh sách có thể là mảng trần, `{items}` hoặc một khóa khác. */
export function listOf<T = Record<string, any>>(r: unknown, ...keys: string[]): T[] {
  if (Array.isArray(r)) return r as T[];
  if (r && typeof r === 'object') {
    const o = r as Record<string, unknown>;
    for (const k of ['items', ...keys]) if (Array.isArray(o[k])) return o[k] as T[];
  }
  return [];
}

export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);
  useEffect(() => {
    let live = true;
    setLoading(true);
    run()
      .then((d) => live && (setData(d), setError('')))
      .catch((e) => live && setError(errMsg(e)))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [run, tick]);
  return { data, error, loading, reload: () => setTick((n) => n + 1) };
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'modal' + (wide ? ' wide' : '')} role="dialog" aria-label={title}>
        <div className="row spread">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Đóng">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Pager({ page, size, total, onPage }: { page: number; size: number; total: number; onPage: (p: number) => void }) {
  const last = Math.max(0, Math.ceil(total / size) - 1);
  return (
    <div className="row spread pager">
      <span className="muted small">Tổng {total.toLocaleString('vi-VN')} dòng</span>
      <div className="row">
        <button className="btn small" disabled={page <= 0} onClick={() => onPage(page - 1)}>
          ‹ Trước
        </button>
        <span className="small">
          {page + 1} / {last + 1}
        </span>
        <button className="btn small" disabled={page >= last} onClick={() => onPage(page + 1)}>
          Sau ›
        </button>
      </div>
    </div>
  );
}

// ---------- Sơ đồ chỗ dùng chung (quầy vé, admin) ----------

export interface SeatCell extends Seat {
  deck: number;
}

/** Chuẩn hóa mọi dạng trả về (decks[] hoặc mảng chỗ phẳng) thành decks. */
export function toDecks(r: unknown): Deck[] {
  const o = r as { decks?: Deck[] } | null;
  if (o?.decks?.length) return o.decks;
  const flat = listOf<SeatCell>(r, 'seats');
  const by = new Map<number, SeatCell[]>();
  for (const s of flat) by.set(s.deck ?? 1, [...(by.get(s.deck ?? 1) ?? []), s]);
  return [...by.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([deck, seats]) => ({
      deck,
      label: deck === 1 ? 'Tầng dưới' : 'Tầng trên',
      rows: Math.max(...seats.map((s) => s.row)),
      cols: Math.max(...seats.map((s) => s.col)),
      seats,
    }));
}

const SEAT_LABEL: Record<string, string> = { AVAILABLE: 'Còn trống', HELD: 'Đang giữ', SOLD: 'Đã bán', BLOCKED: 'Bị chặn' };

export function SeatMap({
  decks,
  selected,
  onToggle,
  selectable = (s) => s.status === 'AVAILABLE',
}: {
  decks: Deck[];
  selected: string[];
  onToggle?: (code: string) => void;
  selectable?: (s: Seat) => boolean;
}) {
  const [d, setD] = useState(0);
  const deck = decks[Math.min(d, decks.length - 1)];
  if (!deck) return <p className="empty">Chưa có sơ đồ chỗ.</p>;
  const cols = deck.cols || Math.max(...deck.seats.map((s) => s.col));
  const aisleAfter = cols === 4 ? 2 : 0; // ghế ngồi 45 chỗ: 2 + lối đi + 2
  return (
    <div className="seatmap">
      {decks.length > 1 && (
        <div className="chips">
          {decks.map((x, i) => (
            <button key={x.deck} className={'chip' + (i === d ? ' active' : '')} onClick={() => setD(i)}>
              {x.label}
            </button>
          ))}
        </div>
      )}
      <div className="seat-grid" style={{ gridTemplateColumns: `repeat(${cols + (aisleAfter ? 1 : 0)}, 64px)` }}>
        {deck.seats.map((s) => {
          const on = selected.includes(s.code);
          const ok = selectable(s);
          const col = s.col + (aisleAfter && s.col > aisleAfter ? 1 : 0);
          return (
            <button
              key={s.code}
              type="button"
              disabled={!ok && !on}
              title={`${s.code} · ${SEAT_LABEL[s.status] ?? s.status}`}
              className={`seat ${s.status.toLowerCase()}${on ? ' picked' : ''}`}
              style={{ gridRow: s.row, gridColumn: col }}
              onClick={() => onToggle?.(s.code)}
            >
              {s.code}
            </button>
          );
        })}
      </div>
      <div className="legend small">
        <span><i className="seat available" /> Còn trống</span>
        <span><i className="seat available picked" /> Đang chọn</span>
        <span><i className="seat sold" /> Đã bán</span>
        <span><i className="seat blocked" /> Bị chặn</span>
        <span><i className="seat held" /> Đang giữ</span>
      </div>
    </div>
  );
}

export const STATUS_VI: Record<string, string> = {
  SCHEDULED: 'Chờ chạy',
  BOARDING: 'Đang lên xe',
  DEPARTED: 'Đã xuất bến',
  ARRIVED: 'Đã đến',
  CANCELLED: 'Đã hủy',
  PENDING_PAYMENT: 'Chờ thanh toán',
  CONFIRMED: 'Đã xác nhận',
  CHECKED_IN: 'Đã soát vé',
  BOARDED: 'Đã lên xe',
  COMPLETED: 'Hoàn tất',
  EXPIRED: 'Hết hạn',
  PENDING: 'Chờ',
  SUCCESS: 'Thành công',
  FAILED: 'Thất bại',
  REFUND_PENDING: 'Chờ hoàn tiền',
  REFUNDED: 'Đã hoàn tiền',
  ACTIVE: 'Đang chạy',
  UPCOMING: 'Sắp diễn ra',
  EXHAUSTED: 'Hết lượt',
};

export const statusTagClass = (s: string) =>
  ['CONFIRMED', 'COMPLETED', 'SUCCESS', 'ACTIVE', 'ARRIVED', 'CHECKED_IN', 'BOARDED'].includes(s)
    ? 'ok'
    : ['CANCELLED', 'EXPIRED', 'FAILED', 'EXHAUSTED'].includes(s)
      ? 'danger'
      : ['PENDING_PAYMENT', 'PENDING', 'REFUND_PENDING', 'UPCOMING', 'BOARDING', 'DEPARTED'].includes(s)
        ? 'warn'
        : '';

export const StatusTag = ({ s }: { s?: string }) => (s ? <span className={'tag ' + statusTagClass(s)}>{STATUS_VI[s] ?? s}</span> : null);

/** Tên tuyến từ nhiều dạng dữ liệu khác nhau. */
export function routeName(t: Record<string, any> | undefined | null): string {
  if (!t) return '';
  const r = t.route ?? t;
  if (r.origin_city && r.dest_city) return `${r.origin_city} → ${r.dest_city}`;
  return t.route_name ?? r.name ?? t.route_id ?? '';
}

export const dt = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })
    : '';

/** Ngày yyyy-mm-dd theo giờ máy. */
export const ymd = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const AMENITIES: Record<string, string> = {
  wifi: 'Wi-Fi',
  water: 'Nước uống',
  blanket: 'Chăn',
  usb: 'Cổng USB',
  toilet: 'Nhà vệ sinh',
  tv: 'TV',
};

/** Trích số/chuỗi theo danh sách tên khóa có thể có. */
export function pick<T = any>(o: Record<string, any> | null | undefined, ...keys: string[]): T | undefined {
  if (!o) return undefined;
  for (const k of keys) if (o[k] !== undefined && o[k] !== null) return o[k] as T;
  return undefined;
}
