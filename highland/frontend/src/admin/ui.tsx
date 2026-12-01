import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { ApiError } from './api';

// ---------- Định dạng ----------
export const vnd = (n?: number | null) => (n == null ? '—' : new Intl.NumberFormat('vi-VN').format(Math.round(n)) + '₫');
export const num = (n?: number | null) => (n == null ? '—' : new Intl.NumberFormat('vi-VN').format(n));
export function dt(s?: string | null) {
  if (!s) return '—';
  const d = new Date(s);
  if (isNaN(d.getTime())) return s;
  return d.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
export function dshort(s?: string | null) {
  if (!s) return '';
  const d = new Date(s);
  return isNaN(d.getTime()) ? s : d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}
export const errMsg = (e: unknown) => (e instanceof ApiError ? e.message : e instanceof Error ? e.message : 'Đã có lỗi xảy ra');

export const ORDER_STATUS: Record<string, { label: string; tone: string }> = {
  PENDING_PAYMENT: { label: 'Chờ thanh toán', tone: 'amber' },
  CONFIRMED: { label: 'Đã xác nhận', tone: 'blue' },
  PREPARING: { label: 'Đang pha chế', tone: 'violet' },
  READY_FOR_PICKUP: { label: 'Sẵn sàng', tone: 'teal' },
  DELIVERING: { label: 'Đang giao', tone: 'indigo' },
  COMPLETED: { label: 'Hoàn tất', tone: 'green' },
  CANCELLED: { label: 'Đã hủy', tone: 'red' },
};
export const ORDER_FLOW = ['PENDING_PAYMENT', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'DELIVERING', 'COMPLETED'];
export const DELIVERY_STATUS: Record<string, { label: string; tone: string }> = {
  UNASSIGNED: { label: 'Chưa có shipper', tone: 'amber' },
  ASSIGNED: { label: 'Đã nhận đơn', tone: 'blue' },
  PICKED_UP: { label: 'Đã lấy hàng', tone: 'indigo' },
  DELIVERED: { label: 'Đã giao', tone: 'green' },
  FAILED: { label: 'Giao thất bại', tone: 'red' },
};
export const PAY_STATUS: Record<string, { label: string; tone: string }> = {
  UNPAID: { label: 'Chưa thanh toán', tone: 'gray' },
  PENDING: { label: 'Đang chờ', tone: 'amber' },
  PAID: { label: 'Đã thanh toán', tone: 'green' },
  SUCCESS: { label: 'Thành công', tone: 'green' },
  FAILED: { label: 'Thất bại', tone: 'red' },
  CANCELLED: { label: 'Đã hủy', tone: 'gray' },
  EXPIRED: { label: 'Hết hạn', tone: 'gray' },
  REFUND_PENDING: { label: 'Chờ hoàn tiền', tone: 'amber' },
};

export function Chip({ tone = 'gray', children }: { tone?: string; children: ReactNode }) {
  return <span className={`chip chip-${tone}`}>{children}</span>;
}
export function StatusChip({ map, value }: { map: Record<string, { label: string; tone: string }>; value?: string | null }) {
  if (!value) return <span className="muted">—</span>;
  const m = map[value] ?? { label: value, tone: 'gray' };
  return <Chip tone={m.tone}>{m.label}</Chip>;
}

// ---------- Toast ----------
interface ToastItem { id: number; kind: 'ok' | 'err' | 'info'; text: string }
interface Ctx {
  toast: (text: string, kind?: ToastItem['kind']) => void;
  confirm: (o: { title: string; message?: ReactNode; confirmLabel?: string; danger?: boolean }) => Promise<boolean>;
}
const UiCtx = createContext<Ctx>({ toast: () => {}, confirm: async () => false });
export const useUi = () => useContext(UiCtx);

export function UiProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [dlg, setDlg] = useState<{ o: Parameters<Ctx['confirm']>[0]; res: (v: boolean) => void } | null>(null);
  const seq = useRef(0);
  const toast = useCallback((text: string, kind: ToastItem['kind'] = 'ok') => {
    const id = ++seq.current;
    setToasts((t) => [...t, { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'err' ? 6000 : 3500);
  }, []);
  const confirm = useCallback<Ctx['confirm']>((o) => new Promise((res) => setDlg({ o, res })), []);
  const close = (v: boolean) => {
    dlg?.res(v);
    setDlg(null);
  };
  return (
    <UiCtx.Provider value={{ toast, confirm }}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.kind}`} role="status">
            {t.text}
          </div>
        ))}
      </div>
      {dlg && (
        <div className="overlay" onClick={() => close(false)}>
          <div className="modal modal-sm" role="alertdialog" aria-label={dlg.o.title} onClick={(e) => e.stopPropagation()}>
            <h3>{dlg.o.title}</h3>
            {dlg.o.message && <div className="modal-body">{dlg.o.message}</div>}
            <div className="modal-actions">
              <button className="btn" onClick={() => close(false)}>Hủy bỏ</button>
              <button className={`btn ${dlg.o.danger === false ? 'btn-primary' : 'btn-danger'}`} data-testid="confirm-ok" onClick={() => close(true)}>
                {dlg.o.confirmLabel ?? 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      )}
    </UiCtx.Provider>
  );
}

// ---------- Modal / Drawer ----------
export function Modal({ title, onClose, children, wide, footer }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; footer?: ReactNode }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" aria-label="Đóng" onClick={onClose}>✕</button>
        </div>
        <div className="modal-scroll">{children}</div>
        {footer && <div className="modal-actions">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({ title, onClose, children }: { title: ReactNode; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  return (
    <div className="overlay overlay-right" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="drawer" role="dialog" aria-label="Chi tiết">
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" aria-label="Đóng" onClick={onClose}>✕</button>
        </div>
        <div className="drawer-body">{children}</div>
      </aside>
    </div>
  );
}

// ---------- Trạng thái chung ----------
export const Spinner = () => <div className="spinner" role="progressbar" aria-label="Đang tải" />;
export function Loading({ text = 'Đang tải dữ liệu…' }: { text?: string }) {
  return (
    <div className="state"><Spinner /><span>{text}</span></div>
  );
}
export function Empty({ text = 'Chưa có dữ liệu', hint }: { text?: string; hint?: string }) {
  return (
    <div className="state" data-testid="empty"><div className="state-icon">☕</div><strong>{text}</strong>{hint && <span className="muted">{hint}</span>}</div>
  );
}
export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div className="state state-error" role="alert">
      <div className="state-icon">⚠️</div>
      <strong>Không tải được dữ liệu</strong>
      <span className="muted">{errMsg(error)}</span>
      {onRetry && <button className="btn" onClick={onRetry}>Thử lại</button>}
    </div>
  );
}

/** Hook tải dữ liệu, có refetch và tự làm mới tùy chọn (không nhấp nháy loading khi làm mới). */
export function useFetch<T>(fn: () => Promise<T>, deps: unknown[], refreshMs = 0) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const first = useRef(true);
  useEffect(() => {
    let alive = true;
    if (first.current || tick === 0) setLoading(true);
    first.current = false;
    fnRef.current()
      .then((d) => alive && (setData(d), setError(null)))
      .catch((e) => alive && setError(e))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  useEffect(() => {
    if (!refreshMs) return;
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fnRef.current().then((d) => { setData(d); setError(null); }).catch(() => {});
      }
    }, refreshMs);
    return () => clearInterval(t);
  }, [refreshMs]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, error, loading, reload, setData };
}

// ---------- Form ----------
export function Field({ label, error, hint, children, className = '' }: { label: string; error?: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`field ${error ? 'has-error' : ''} ${className}`}>
      <span className="field-label">{label}</span>
      {children}
      {hint && !error && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}

export function Toggle({ checked, onChange, label, testId }: { checked: boolean; onChange: (v: boolean) => void; label?: string; testId?: string }) {
  return (
    <label className="toggle">
      <input type="checkbox" data-testid={testId} checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle-track"><span className="toggle-thumb" /></span>
      {label && <span>{label}</span>}
    </label>
  );
}

export function PageHead({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      <div className="page-actions">{actions}</div>
    </div>
  );
}

export function Pager({ page, size, total, onPage }: { page: number; size: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / size));
  return (
    <div className="pager">
      <span className="muted">{total} bản ghi · Trang {page + 1}/{pages}</span>
      <div>
        <button className="btn btn-sm" disabled={page <= 0} onClick={() => onPage(page - 1)}>‹ Trước</button>
        <button className="btn btn-sm" disabled={page + 1 >= pages} onClick={() => onPage(page + 1)}>Sau ›</button>
      </div>
    </div>
  );
}

export function Thumb({ src, name, size = 44 }: { src?: string | null; name?: string; size?: number }) {
  const [bad, setBad] = useState(false);
  if (!src || bad) {
    return <span className="thumb thumb-ph" style={{ width: size, height: size }}>{(name || '?').slice(0, 1).toUpperCase()}</span>;
  }
  return <img className="thumb" style={{ width: size, height: size }} src={src} alt={name ?? ''} loading="lazy" onError={() => setBad(true)} />;
}

export function Stars({ value }: { value?: number | null }) {
  if (value == null) return <span className="muted">—</span>;
  return <span className="stars" title={`${value}`}>{'★'.repeat(Math.round(value))}<span className="stars-off">{'★'.repeat(5 - Math.round(value))}</span> <small>{Number(value).toFixed(1)}</small></span>;
}

export function slugify(s: string) {
  return s
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/** Ngày yyyy-mm-dd (múi giờ local) */
export const isoDay = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
/** Chuyển ISO UTC → giá trị cho input datetime-local và ngược lại */
export function toLocalInput(s?: string | null) {
  if (!s) return '';
  const d = new Date(s);
  if (isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
export const fromLocalInput = (s: string) => (s ? new Date(s).toISOString() : null);

export function useDebounced<T>(v: T, ms = 350) {
  const [d, setD] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => setD(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return d;
}
