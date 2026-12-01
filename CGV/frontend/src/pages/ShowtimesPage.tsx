import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, type Movie, type Showtime } from '../api/client';
import { cinemaOverviewQuery } from '../components/CinemaSelector';
import { Poster, Loading, ErrorBox, Empty } from '../components/ui';
import { nextDays, AGE_LABEL, time } from '../lib/format';
import { ShowtimeButton } from './CinemaPage';

/**
 * Showtimes by area (master–detail): the left column lists every cinema in the chosen province with its next show,
 * filtered by movie and format; the right column shows the chosen cinema's movies and times for the chosen date.
 */
export function ShowtimesPage() {
  const [params, setParams] = useSearchParams();
  const days = useMemo(() => nextDays(14), []);
  // Today's list doubles as the default-day probe: once today's last show has started, open tomorrow instead.
  const today = useQuery({ queryKey: ['showtimes', 'day', days[0].key], queryFn: ({ signal }) => api<Showtime[]>(`/api/showtimes?date=${days[0].key}`, { signal }) });
  const day = params.get('date') ?? (today.data && today.data.length === 0 ? days[1].key : days[0].key);
  const movieFilter = params.get('movie') ? Number(params.get('movie')) : null;
  const format = params.get('format') ?? '';
  const set = (k: string, v: string | null) => setParams((p) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); return n; }, { replace: true });

  const cinemas = useQuery(cinemaOverviewQuery);
  const cities = useMemo(() => {
    const n = new Map<string, number>();
    (cinemas.data ?? []).filter((c) => c.active).forEach((c) => n.set(c.city, (n.get(c.city) ?? 0) + 1));
    return [...n.entries()].sort((a, b) => b[1] - a[1]);
  }, [cinemas.data]);
  const city = params.get('city') ?? cities[0]?.[0] ?? '';

  const shows = useQuery({ queryKey: ['showtimes', 'day', day], queryFn: ({ signal }) => api<Showtime[]>(`/api/showtimes?date=${day}`, { signal }), enabled: !today.isLoading });
  const movies = useQuery({ queryKey: ['movies', '', ''], queryFn: ({ signal }) => api<Movie[]>('/api/movies', { signal }), staleTime: 60_000 });
  const movieById = useMemo(() => new Map((movies.data ?? []).map((m) => [m.id, m])), [movies.data]);

  const inCity = useMemo(() => (cinemas.data ?? []).filter((c) => c.active && c.city === city).sort((a, b) => a.name.localeCompare(b.name, 'vi')), [cinemas.data, city]);
  const visible = useMemo(() => (shows.data ?? []).filter((s) => (movieFilter == null || s.movieId === movieFilter) && (!format || s.hallType === format)), [shows.data, movieFilter, format]);
  const now = Date.now();
  const byCinema = useMemo(() => {
    const m = new Map<number, Showtime[]>();
    visible.forEach((s) => m.set(s.cinemaId, [...(m.get(s.cinemaId) ?? []), s]));
    return m;
  }, [visible]);
  const moviesToday = useMemo(() => {
    const ids = new Set((shows.data ?? []).filter((s) => inCity.some((c) => c.id === s.cinemaId)).map((s) => s.movieId));
    return [...ids].map((id) => movieById.get(id)).filter(Boolean) as Movie[];
  }, [shows.data, inCity, movieById]);
  const formats = useMemo(() => [...new Set((shows.data ?? []).map((s) => s.hallType))].sort(), [shows.data]);

  const listed = inCity.filter((c) => byCinema.has(c.id));
  const selectedId = params.get('cinema') ? Number(params.get('cinema')) : listed[0]?.id ?? null;
  const selected = inCity.find((c) => c.id === selectedId) ?? null;
  const selShows = selected ? byCinema.get(selected.id) ?? [] : [];
  const selByMovie = new Map<number, Showtime[]>();
  selShows.forEach((s) => selByMovie.set(s.movieId, [...(selByMovie.get(s.movieId) ?? []), s]));

  return (
    <>
      <div className="hero-gradient">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-4 px-4 py-6 xl:px-0">
          <h1 className="display text-3xl sm:text-4xl">Lịch chiếu khu vực</h1>
          <label className="sr-only" htmlFor="city">Tỉnh/thành</label>
          <select id="city" className="field w-auto bg-white text-[#10272a]" value={city} disabled={!cities.length}
            onChange={(e) => setParams((p) => { const n = new URLSearchParams(p); n.set('city', e.target.value); n.delete('cinema'); return n; }, { replace: true })}>
            {cities.map(([c, n]) => <option key={c} value={c}>{c} ({n} rạp)</option>)}
          </select>
        </div>
      </div>

      <div className="mx-auto max-w-[1200px] px-4 py-6 xl:px-0">
        {cinemas.isLoading || today.isLoading || shows.isLoading ? <Loading label="Đang tải lịch chiếu…" />
          : cinemas.error || shows.error ? <ErrorBox error={cinemas.error ?? shows.error} onRetry={() => { cinemas.refetch(); shows.refetch(); }} />
          : (
            <div className="grid items-start gap-5 lg:grid-cols-[360px_1fr]">
              <aside className="card overflow-hidden lg:sticky lg:top-[140px]" aria-label="Rạp trong khu vực">
                <div className="grid grid-cols-2 gap-2 border-b border-line p-3">
                  <label className="sr-only" htmlFor="f-movie">Lọc theo phim</label>
                  <select id="f-movie" className="field h-9 py-1" value={movieFilter ?? ''} onChange={(e) => set('movie', e.target.value || null)}>
                    <option value="">Tất cả phim</option>
                    {moviesToday.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
                  </select>
                  <label className="sr-only" htmlFor="f-format">Định dạng</label>
                  <select id="f-format" className="field h-9 py-1" value={format} onChange={(e) => set('format', e.target.value || null)}>
                    <option value="">Mọi định dạng</option>
                    {formats.map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
                {listed.length === 0 ? <p className="p-4 text-sm text-mute">Không có rạp nào phù hợp vào ngày này.</p> : (
                  <ul className="max-h-[60vh] overflow-y-auto lg:max-h-[calc(100dvh-260px)]" data-testid="area-cinemas">
                    {listed.map((c) => {
                      const next = (byCinema.get(c.id) ?? []).map((s) => s.startsAt).filter((t) => new Date(t).getTime() > now).sort()[0];
                      const active = c.id === selected?.id;
                      return (
                        <li key={c.id}>
                          <button onClick={() => set('cinema', String(c.id))} aria-pressed={active}
                            className={`flex w-full items-center gap-3 border-b border-line px-4 py-3 text-left transition ${active ? 'bg-signal/10' : 'hover:bg-ink-800'}`}>
                            <span className={`h-9 w-1 shrink-0 rounded-full ${active ? 'bg-signal' : 'bg-transparent'}`} aria-hidden="true" />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-semibold">{c.name}</span>
                              <span className="block truncate text-xs text-mute">{c.address}</span>
                            </span>
                            <span className="shrink-0 text-xs text-mute">{next ? <>Tiếp <b className="text-fg">{time(next)}</b></> : 'Hết suất'}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <p className="border-t border-line px-4 py-2 text-center text-xs text-mute">{listed.length}/{inCity.length} rạp ở {city} có suất chiếu</p>
              </aside>

              <section className="card min-w-0 p-4 sm:p-5" aria-label="Lịch chiếu của rạp">
                <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Chọn ngày">
                  {days.map((d) => (
                    <button key={d.key} onClick={() => set('date', d.key)} aria-pressed={day === d.key}
                      className={`flex h-14 w-16 shrink-0 flex-col items-center justify-center rounded-lg border text-sm ${day === d.key ? 'border-signal bg-signal text-signal-ink' : 'border-line bg-ink-900 hover:border-signal'}`}>
                      <span className="text-[11px] capitalize">{d.dow}</span><span className="font-bold">{d.dm}</span>
                    </button>
                  ))}
                </div>
                {!selected || selShows.length === 0 ? (
                  <div className="mt-4"><Empty title="Chưa có suất chiếu">Chọn một rạp ở danh sách bên trái, hoặc đổi ngày / bộ lọc.</Empty></div>
                ) : (
                  <>
                    <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
                      <div>
                        <h2 className="text-lg font-bold">{selected.name}</h2>
                        <p className="text-xs text-mute">{selected.address}</p>
                      </div>
                      <Link to={`/cinemas/${selected.id}?date=${day}`} className="text-sm font-semibold text-signal">Bản đồ &amp; thông tin rạp →</Link>
                    </div>
                    <ul className="divide-y divide-line">
                      {[...selByMovie.entries()].map(([movieId, ss]) => {
                        const m = movieById.get(movieId);
                        return (
                          <li key={movieId} className="grid grid-cols-[60px_1fr] gap-4 py-4 sm:grid-cols-[72px_1fr]">
                            <Link to={`/movies/${movieId}`}>{m ? <Poster movie={m} bare /> : <div className="aspect-[2/3] rounded bg-ink-800" />}</Link>
                            <div>
                              <Link to={`/movies/${movieId}`} className="font-semibold hover:text-signal">{ss[0].movieTitle}</Link>
                              {m && <p className="text-xs text-mute">{AGE_LABEL[m.ageRating] ?? m.ageRating}{m.durationMinutes ? ` · ${m.durationMinutes} phút` : ''}{m.genres ? ` · ${m.genres}` : ''}</p>}
                              {[...new Set(ss.map((s) => s.hallType))].map((ht) => (
                                <div key={ht} className="mt-2">
                                  <p className="text-[11px] font-semibold uppercase tracking-wide text-mute">{ht}</p>
                                  <div className="mt-1 flex flex-wrap gap-2">
                                    {ss.filter((s) => s.hallType === ht).sort((a, b) => a.startsAt.localeCompare(b.startsAt)).map((s) => <span key={s.id} className="w-20"><ShowtimeButton s={s} /></span>)}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
              </section>
            </div>
          )}
      </div>
    </>
  );
}
