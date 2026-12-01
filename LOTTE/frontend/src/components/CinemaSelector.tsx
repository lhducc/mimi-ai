import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useMatch, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, type CinemaSummary } from '../api/client';
import { fmtKm, hasCoords, haversineKm, useUserLocation } from '../lib/geo';

const PREF_KEY = 'nema.cinema';

/** Remembered cinema (per browser, convenience only; the URL stays authoritative on cinema pages). */
export function readCinemaPref(): number | null {
  try { const v = localStorage.getItem(PREF_KEY); return v ? Number(v) : null; } catch { return null; }
}
export function writeCinemaPref(id: number) {
  try { localStorage.setItem(PREF_KEY, String(id)); } catch { /* storage unavailable */ }
}

export const cinemaOverviewQuery = {
  queryKey: ['cinemas', 'overview'] as const,
  queryFn: ({ signal }: { signal: AbortSignal }) => api<CinemaSummary[]>('/api/cinemas/overview', { signal }),
};

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();

/** Header cinema picker: listbox with search, keyboard navigation and real availability badges. */
export function CinemaSelector({ onPicked, className = '' }: { onPicked?: () => void; className?: string }) {
  const cinemas = useQuery(cinemaOverviewQuery);
  const nav = useNavigate();
  const match = useMatch('/cinemas/:cinemaId');
  const routeKey = match?.params.cinemaId ?? null;
  const routeId = routeKey == null ? null : /^[0-9]+$/.test(routeKey) ? Number(routeKey) : cinemas.data?.find((c) => c.slug === routeKey)?.id ?? null;
  const selectedId = routeId ?? readCinemaPref();
  const selected = cinemas.data?.find((c) => c.id === selectedId);

  const { position } = useUserLocation();
  const dist = (c: CinemaSummary) => (position && hasCoords(c) ? haversineKm(position, { lat: c.latitude, lng: c.longitude }) : null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  const list = useMemo(() => {
    const l = (cinemas.data ?? []).filter((c) => !q || norm(`${c.name} ${c.city} ${c.address}`).includes(norm(q)));
    return position ? [...l].sort((a, b) => (dist(a) ?? Infinity) - (dist(b) ?? Infinity)) : l;
  }, [cinemas.data, q, position]); // eslint-disable-line react-hooks/exhaustive-deps
  const searchable = (cinemas.data?.length ?? 0) > 5;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    const idx = Math.max(0, list.findIndex((c) => c.id === selectedId));
    setActive(idx);
    requestAnimationFrame(() => (searchable ? searchRef.current : listRef.current)?.focus());
    return () => document.removeEventListener('mousedown', close);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => { listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' }); }, [active]);
  useEffect(() => { setActive(0); }, [q]);

  const choose = (c: CinemaSummary) => {
    writeCinemaPref(c.id);
    setOpen(false); setQ('');
    buttonRef.current?.focus();
    nav(`/cinemas/${c.slug}`);
    onPicked?.();
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); setOpen(false); buttonRef.current?.focus(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(list.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(list.length - 1); }
    else if (e.key === 'Enter' && list[active]) { e.preventDefault(); choose(list[active]); }
  };

  return (
    <div ref={root} className={`relative ${className}`} onKeyDown={open ? onKey : undefined}>
      <button ref={buttonRef} type="button" aria-haspopup="listbox" aria-expanded={open} aria-controls={listId}
        aria-label={selected ? `Rạp đang chọn: ${selected.name}. Đổi rạp` : 'Chọn rạp'} data-testid="cilt-selector"
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => { if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setOpen(true); } }}
        className={`flex h-9 w-full items-center gap-2 rounded-md border px-3 text-left text-sm transition md:w-[280px]
          ${open ? 'border-signal bg-ink-900' : 'border-line bg-ink-900 hover:border-fg/40'}`}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#f6e04b" strokeWidth="2" aria-hidden="true" className="shrink-0"><path d="M12 22s7-7.5 7-13a7 7 0 0 0-14 0c0 5.5 7 13 7 13Z" /><circle cx="12" cy="9" r="2.5" /></svg>
        <span className={`min-w-0 flex-1 truncate ${selected ? 'font-semibold text-fg' : 'text-fg/80'}`}>{selected?.name ?? 'Chọn rạp'}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true" className={`shrink-0 transition ${open ? 'rotate-180' : ''}`}><path d="m6 9 6 6 6-6" /></svg>
      </button>

      {open && (
        <div className="cilt-pop absolute left-0 top-[calc(100%+6px)] z-50 w-full min-w-[300px] overflow-hidden rounded-xl border border-fg/15 bg-ink-850 shadow-2xl shadow-black/50 md:w-[360px]">
          {searchable && (
            <div className="border-b border-fg/10 p-2">
              <label htmlFor={`${listId}-q`} className="sr-only">Tìm rạp</label>
              <input id={`${listId}-q`} ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên rạp, thành phố"
                role="combobox" aria-controls={listId} aria-expanded="true" aria-activedescendant={list[active] ? `${listId}-${list[active].id}` : undefined}
                className="h-9 w-full rounded-md border border-line bg-ink-950 px-3 text-sm placeholder:text-fg/40" />
            </div>
          )}
          {cinemas.isLoading ? <p className="p-4 text-sm text-mute" role="status">Đang tải danh sách rạp…</p>
            : cinemas.error ? (
              <div className="p-4 text-sm" role="alert">
                Không tải được danh sách rạp. <button className="font-semibold text-signal underline" onClick={() => cinemas.refetch()}>Thử lại</button>
              </div>
            ) : list.length === 0 ? <p className="p-4 text-sm text-mute">Không có rạp phù hợp “{q}”.</p> : (
              <ul ref={listRef} id={listId} role="listbox" aria-label="Danh sách rạp" tabIndex={-1}
                aria-activedescendant={list[active] ? `${listId}-${list[active].id}` : undefined}
                className="max-h-[min(60vh,380px)] overflow-y-auto overscroll-contain p-1.5 outline-none">
                {list.map((c, i) => {
                  const isSel = c.id === selectedId;
                  return (
                    <li key={c.id} id={`${listId}-${c.id}`} role="option" aria-selected={isSel} data-index={i} data-testid="cilt-option"
                      onMouseEnter={() => setActive(i)} onClick={() => choose(c)}
                      className={`flex cursor-pointer items-start gap-3 rounded-lg px-3 py-2.5 transition-colors
                        ${i === active ? 'bg-fg/10' : ''} ${isSel ? 'ring-1 ring-signal/70' : ''}`}>
                      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${isSel ? 'bg-signal' : 'bg-fg/20'}`} aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-[15px] font-semibold ${isSel ? 'text-signal' : 'text-fg'}`}>{c.name}</span>
                        <span className="block truncate text-xs text-fg/60">{c.city}{dist(c) != null && <> · {fmtKm(dist(c)!)}</>}</span>
                      </span>
                      <span className={`mt-0.5 shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold
                        ${c.hasSchedule ? 'border-ok/40 bg-ok/10 text-ok' : 'border-fg/15 text-fg/55'}`}>
                        {c.hasSchedule ? 'Có lịch chiếu' : 'Chưa có lịch'}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          <div className="grid grid-cols-2 gap-1.5 border-t border-fg/10 p-2 text-[13px] font-semibold">
            <button type="button" className="rounded-md bg-fg/5 px-2 py-2 hover:bg-fg/10" data-testid="selector-near-me"
              onClick={() => { setOpen(false); nav('/cinemas?near=1'); onPicked?.(); }}>◎ Tìm rạp gần tôi</button>
            <button type="button" className="rounded-md bg-fg/5 px-2 py-2 hover:bg-fg/10"
              onClick={() => { setOpen(false); nav('/cinemas'); onPicked?.(); }}>Xem tất cả trên bản đồ</button>
          </div>
        </div>
      )}
    </div>
  );
}
