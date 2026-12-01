import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ApiError, type Movie } from '../api/client';
import { STATUS_LABEL } from '../lib/format';

/** Poster: generated image when available, otherwise original gradient artwork. */
/** Vietnamese age-rating colours (P green, K blue, T13 amber, T16 orange, T18 red). */
const AGE_TONE: Record<string, string> = { P: 'bg-emerald-700', K: 'bg-sky-700', T13: 'bg-amber-700', T16: 'bg-orange-700', T18: 'bg-red-700' };

export function Poster({ movie, className = '', bare = false }: { movie: Pick<Movie, 'title' | 'posterHue' | 'ageRating' | 'format'> & { posterUrl?: string | null }; className?: string; bare?: boolean }) {
  const h = movie.posterHue;
  const img = movie.posterUrl || undefined; // link to the cinema's public poster (not stored locally)
  return (
    <div
      className={`relative aspect-[2/3] overflow-hidden rounded-lg border border-fg/10 ${className}`}
      style={{ background: `radial-gradient(120% 80% at 20% 10%, hsl(${h} 85% 62%) 0%, hsl(${h + 30} 70% 32%) 45%, hsl(${h + 60} 60% 10%) 100%)` }}
      role="img"
      aria-label={`Poster phim ${movie.title}`}
    >
      {img && <img src={img} alt="" referrerPolicy="no-referrer" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />}
      {img && <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" aria-hidden="true" />}
      {!img && <svg className="absolute inset-0 h-full w-full opacity-30" viewBox="0 0 200 300" aria-hidden="true">
        <circle cx="150" cy="70" r="60" fill="none" stroke="white" strokeWidth="1" />
        <circle cx="150" cy="70" r="90" fill="none" stroke="white" strokeWidth="0.6" />
        <path d="M0 230 Q50 200 100 230 T200 230" fill="none" stroke="white" strokeWidth="1.2" />
        <path d="M0 250 Q50 220 100 250 T200 250" fill="none" stroke="white" strokeWidth="0.8" />
      </svg>}
      {!bare && <span className={`absolute left-2 top-2 rounded px-1.5 py-0.5 text-[11px] font-black text-white shadow ${AGE_TONE[movie.ageRating] ?? 'bg-black/70'}`}>{movie.ageRating}</span>}
      {!bare && movie.format && <span className="absolute right-2 top-2 rounded bg-black/70 px-1.5 py-0.5 text-[11px] font-bold text-white">{movie.format}</span>}
      {!movie.posterUrl && <span className="display absolute inset-x-3 bottom-3 text-[clamp(14px,2.2vw,22px)] text-paper drop-shadow-[0_2px_6px_rgba(0,0,0,.6)]">{movie.title}</span>}
    </div>
  );
}

const BADGE: Record<string, string> = {
  CONFIRMED: 'bg-ok/15 text-ok border-ok/40', VALID: 'bg-ok/15 text-ok border-ok/40', REDEEMED: 'bg-ok/15 text-ok border-ok/40',
  PENDING_PAYMENT: 'bg-warn/15 text-warn border-warn/40', USED: 'bg-indigo/20 text-[#aab6ff] border-indigo/50', ALREADY_USED: 'bg-warn/15 text-warn border-warn/40',
  CANCELLED: 'bg-bad/15 text-bad border-bad/40', EXPIRED: 'bg-fg/5 text-mute border-line', NOT_FOUND: 'bg-bad/15 text-bad border-bad/40',
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${BADGE[status] ?? 'border-line text-mute'}`}>
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function Loading({ label = 'Đang tải…' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-10 text-mute" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-mute border-t-transparent" aria-hidden="true" />
      {label}
    </div>
  );
}

export function ErrorBox({ error, onRetry, message }: { error: unknown; onRetry?: () => void; message?: string }) {
  const msg = message ?? (error instanceof ApiError ? error.message : 'Không kết nối được máy chủ local. Backend đã chạy chưa?');
  return (
    <div className="my-6 rounded-lg border border-bad/40 bg-bad/10 p-4 text-sm" role="alert">
      <p>{msg}</p>
      {onRetry && <button className="btn-ghost mt-3" onClick={onRetry}>Thử lại</button>}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-line p-10 text-center">
      <p className="font-semibold">{title}</p>
      {children && <div className="mt-2 text-sm text-mute">{children}</div>}
    </div>
  );
}

export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="display text-3xl sm:text-4xl">{children}</h1>
      {sub && <p className="mt-2 text-mute">{sub}</p>}
    </div>
  );
}

export function DemoNotice({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-md border border-signal/40 bg-signal/10 px-3 py-2 text-xs text-signal">
      <strong>Lưu ý · </strong>{children}
    </p>
  );
}

export function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-xs text-bad">{msg}</p> : null;
}

export function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="display text-5xl text-signal">404</h1>
      <p className="mt-3 text-mute">Không tìm thấy trang.</p>
      <Link className="btn-signal mt-6" to="/">Về trang chủ</Link>
    </div>
  );
}
