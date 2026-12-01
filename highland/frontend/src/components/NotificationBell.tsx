import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import type { AppNotification } from '../api/types';
import { formatTime } from '../format';

const POLL_MS = 10_000;

/** Chuông thông báo: số chưa đọc, danh sách thả xuống, đánh dấu đã đọc, thăm dò 10 giây. Chỉ dùng cho khách đã đăng nhập. */
export default function NotificationBell() {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [open, setOpen] = useState(false);
  const [missing, setMissing] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      setItems(await api.notifications(20));
      setMissing(false);
    } catch (e) {
      // Endpoint chưa có (404/501): ẩn chuông; lỗi tạm thời khác: giữ danh sách cũ.
      if (e instanceof ApiError && (e.status === 404 || e.status === 501)) setMissing(true);
    }
  }, []);

  useEffect(() => {
    void load();
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);

  if (missing) return null;
  const unread = items.filter((n) => !n.read).length;

  async function markRead(n: AppNotification) {
    setItems((list) => list.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    try {
      await api.markNotificationRead(n.id);
    } catch {
      void load();
    }
  }

  async function markAll() {
    setItems((list) => list.map((x) => ({ ...x, read: true })));
    try {
      await api.markAllNotificationsRead();
    } catch {
      void load();
    }
  }

  return (
    <div className="bell" ref={box}>
      <button type="button" className="bell-btn" aria-label="Thông báo" aria-expanded={open} data-testid="bell" onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 8H4c0-1 2-2 2-8" />
          <path d="M10 20a2 2 0 0 0 4 0" />
        </svg>
        {unread > 0 && (
          <span className="bell-count" data-testid="bell-count">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="bell-menu" data-testid="bell-menu">
          <div className="bell-head">
            <strong>Thông báo</strong>
            <button type="button" className="link" disabled={unread === 0} onClick={markAll} data-testid="bell-read-all">
              Đánh dấu đã đọc tất cả
            </button>
          </div>
          {items.length === 0 ? (
            <p className="muted small bell-empty">Chưa có thông báo nào.</p>
          ) : (
            <ul>
              {items.map((n) => (
                <li key={n.id} className={n.read ? '' : 'unread'} data-testid="bell-item">
                  <div className="bell-main">
                    <strong>{n.title}</strong>
                    {n.body && <div className="small">{n.body}</div>}
                    <div className="small muted">
                      {formatTime(n.created_at)}
                      {n.order_id && (
                        <>
                          {' · '}
                          <Link
                            to={`/don-hang/${n.order_id}`}
                            onClick={() => {
                              if (!n.read) void markRead(n);
                              setOpen(false);
                            }}
                          >
                            Xem đơn {n.order_code ?? ''}
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                  {!n.read && (
                    <button type="button" className="link small" onClick={() => markRead(n)} data-testid="bell-read-one">
                      Đã đọc
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
