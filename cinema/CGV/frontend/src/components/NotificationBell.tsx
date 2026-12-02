import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type AppNotification } from '../api/client';
import { useAuth } from '../auth/auth';
import { dateTime } from '../lib/format';

export function NotificationBell() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['notifications'], queryFn: () => api<AppNotification[]>('/api/me/notifications'), enabled: !!user, refetchInterval: 60_000 });
  const read = useMutation({ mutationFn: () => api('/api/me/notifications/read', { method: 'POST' }), onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) });
  if (!user) return null;
  const unread = (q.data ?? []).filter((n) => !n.readAt).length;
  return (
    <details className="relative" onToggle={(e) => { if ((e.target as HTMLDetailsElement).open && unread) read.mutate(); }}>
      <summary className="relative grid h-9 w-9 cursor-pointer list-none place-items-center rounded-full hover:bg-ink-800" aria-label={`Thông báo, ${unread} chưa đọc`}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
        {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-signal px-1 text-[10px] font-bold text-signal-ink">{unread}</span>}
      </summary>
      <div className="absolute right-0 z-30 mt-2 max-h-96 w-80 overflow-y-auto rounded-lg border border-line bg-ink-850 p-1 text-sm shadow-xl">
        {(q.data ?? []).length === 0 ? <p className="p-3 text-mute">Chưa có thông báo.</p> : q.data!.map((n) => (
          <Link key={n.id} to={n.link ?? '#'} className="block rounded px-3 py-2 hover:bg-ink-800">
            <p className="font-semibold">{n.title}</p>
            <p className="text-xs text-mute">{n.body}</p>
            <p className="mt-0.5 text-[10px] text-mute">{dateTime(n.createdAt)}</p>
          </Link>
        ))}
      </div>
    </details>
  );
}
