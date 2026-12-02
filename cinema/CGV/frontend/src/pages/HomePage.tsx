import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, type Movie, type Showtime } from '../api/client';
import { Poster, Loading, ErrorBox } from '../components/ui';
import { AGE_LABEL, localDay, time, vnd } from '../lib/format';

const moviesQuery = (status: string) => ({
  queryKey: ['movies', status, ''],
  queryFn: ({ signal }: { signal: AbortSignal }) => api<Movie[]>(`/api/movies?status=${status}`, { signal }),
  staleTime: 60_000,
});

const fmtDate = (d: string | null) => (d ? d.split('-').reverse().join('/') : 'Chưa công bố');

/** Large rotating feature: blurred poster backdrop, poster, facts and the two main actions. */
export function Featured({ movies, label }: { movies: Movie[]; label?: string }) {
  const list = movies.slice(0, 6);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (list.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % list.length), 6000);
    return () => clearInterval(t);
  }, [list.length]);
  const m = list[i];
  if (!m) return null;
  return (
    <section className="relative overflow-hidden" aria-roledescription="carousel" aria-label="Phim nổi bật">
      {/* Backdrop: the poster, sharp, on the right half, fading into the page colour. */}
      {list.map((x, k) => x.posterUrl && <img key={x.id} src={x.posterUrl} alt="" referrerPolicy="no-referrer" aria-hidden="true"
        className={`absolute inset-y-0 right-0 h-full w-full object-cover object-[center_25%] transition-opacity duration-700 md:w-[70%] ${k === i ? 'opacity-40' : 'opacity-0'}`} />)}
      <div className="absolute inset-0 bg-gradient-to-r from-[#081a1c] via-[#081a1c]/90 to-[#081a1c]/30" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#081a1c] to-transparent" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-[1200px] items-center gap-6 px-4 py-8 sm:grid-cols-[180px_1fr] sm:py-14 md:grid-cols-[180px_1fr] lg:min-h-[460px] lg:grid-cols-[180px_1fr_250px] xl:px-0">
        <Link to={`/movies/${m.id}`} className="mx-auto w-36 sm:w-full"><Poster movie={m} className="shadow-2xl" bare /></Link>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-signal">{label ?? (m.status === 'COMING_SOON' ? 'Sắp chiếu' : 'Đang chiếu')}</p>
          {(() => { const H = label ? 'h2' : 'h1'; return <H className="display mt-2 text-3xl sm:text-5xl lg:text-6xl">{m.title}</H>; })()}
          <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-fg/85">
            <span className="rounded bg-warn px-1.5 py-0.5 text-xs font-bold text-[#10272a]" title={AGE_LABEL[m.ageRating]}>{m.ageRating}</span>
            {m.durationMinutes && <span>{m.durationMinutes} phút</span>}
            <span>{m.genres ?? 'Đang cập nhật'}</span>
          </p>
          {m.synopsis && <p className="mt-4 line-clamp-3 max-w-2xl text-fg/85">{m.synopsis}</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to={`/movies/${m.id}#lich-chieu`} className="btn-signal h-12 rounded-full px-7 text-base">Mua vé</Link>
            {m.trailerUrl
              ? <a href={m.trailerUrl} target="_blank" rel="noreferrer" className="btn-ghost h-12 rounded-full bg-fg/10 px-7 text-base">▶ Trailer</a>
              : <Link to={`/movies/${m.id}`} className="btn-ghost h-12 rounded-full bg-fg/10 px-7 text-base">Chi tiết</Link>}
          </div>
          <div className="mt-4 flex gap-1 lg:hidden" role="group" aria-label="Chọn phim nổi bật">
            {list.map((x, k) => (
              <button key={x.id} onClick={() => setI(k)} aria-label={x.title} aria-current={k === i}
                className="grid h-9 min-w-9 place-items-center rounded-full">
                <span className={`block h-1.5 rounded-full transition-all ${k === i ? 'w-8 bg-signal' : 'w-4 bg-fg/40 hover:bg-fg/65'}`} />
              </button>
            ))}
          </div>
        </div>
        <ul className="hidden space-y-1 lg:block" aria-label="Phim nổi bật khác">
          {list.map((x, k) => (
            <li key={x.id}>
              <button onClick={() => setI(k)} aria-current={k === i}
                className={`flex w-full items-center gap-3 rounded-xl border p-2 text-left text-sm transition ${k === i ? 'border-fg/25 bg-fg/10 backdrop-blur' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                <span className="w-10 shrink-0"><Poster movie={x} className="rounded" bare /></span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 font-semibold">{x.title}</span>
                  {k === i && <span className="mt-1.5 block h-0.5 overflow-hidden rounded bg-fg/20"><span key={i} className="banner-progress block h-full bg-signal" /></span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Compact poster card used in the home grids. */
export function MovieTile({ m }: { m: Movie }) {
  return (
    <li className="group flex h-full flex-col">
      <Link to={`/movies/${m.id}`} className="block">
        <Poster movie={m} bare className="rounded-xl transition group-hover:-translate-y-1 group-hover:shadow-lg" />
        <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug group-hover:text-signal">{m.title}</p>
      </Link>
      <p className="mt-0.5 text-xs text-mute">{fmtDate(m.releaseDate)}{m.durationMinutes ? ` · ${m.durationMinutes}′` : ''}</p>
    </li>
  );
}

/** The next shows starting soon (today), with a countdown — a quick "what can I still catch" list. */
function StartingSoon({ movies }: { movies: Movie[] }) {
  const today = localDay(new Date());
  const tomorrow = localDay(new Date(Date.now() + 86_400_000));
  const shows = useQuery({
    queryKey: ['showtimes', 'soon', today],
    queryFn: async ({ signal }) => {
      const a = await api<Showtime[]>(`/api/showtimes?date=${today}`, { signal });
      return a.length >= 8 ? a : [...a, ...await api<Showtime[]>(`/api/showtimes?date=${tomorrow}`, { signal })];
    },
    refetchInterval: 60_000,
  });
  const byId = new Map(movies.map((m) => [m.id, m]));
  const now = Date.now();
  const next = (shows.data ?? []).filter((s) => new Date(s.startsAt).getTime() > now + 10 * 60_000)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt)).slice(0, 8);
  if (!next.length) return null;
  return (
    <section className="relative mx-auto max-w-[1200px] px-4 pb-10 pt-2 xl:px-0" aria-labelledby="soon-h">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id="soon-h" className="text-xl font-bold">Suất sắp chiếu</h2>
          <p className="text-sm text-mute">Những suất bắt đầu sớm nhất, còn đặt được vé.</p>
        </div>
        <Link to="/showtimes" className="shrink-0 whitespace-nowrap rounded-full border border-fg/20 px-4 py-2 text-sm font-semibold hover:bg-fg/10">Tất cả suất</Link>
      </div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {next.map((s, idx) => {
          const m = byId.get(s.movieId);
          const mins = Math.round((new Date(s.startsAt).getTime() - now) / 60_000);
          return (
            <li key={s.id} className={`min-w-0 ${idx >= 4 ? 'hidden sm:block' : ''}`}>
              <Link to={`/showtimes/${s.id}/seats`} className="flex h-full items-start gap-3 rounded-xl border border-fg/10 bg-fg/5 p-3 transition hover:border-signal hover:bg-fg/10">
                <span className="w-11 shrink-0">{m ? <Poster movie={m} className="rounded" bare /> : null}</span>
                <span className="min-w-0 flex-1 overflow-hidden">
                  <span className="block"><b className="text-lg">{time(s.startsAt)}</b> <span className="text-xs font-semibold text-signal">còn {mins < 60 ? `${mins} phút` : mins < 1440 ? `${Math.floor(mins / 60)} giờ ${mins % 60} phút` : 'ngày mai'}</span></span>
                  <span className="block truncate text-sm font-semibold">{s.movieTitle}</span>
                  <span className="block truncate text-xs text-mute">{s.cinemaName}</span>
                  {s.minPrice != null && <span className="block text-sm font-bold">{vnd(s.minPrice)}</span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Titles with the most showtimes across today's and tomorrow's shows (CGV data), with big outlined rank numbers. */
function TopBooked({ movies }: { movies: Movie[] }) {
  const today = localDay(new Date());
  const tomorrow = localDay(new Date(Date.now() + 86_400_000));
  const shows = useQuery({
    queryKey: ['showtimes', 'top', today],
    queryFn: async ({ signal }) => [
      ...await api<Showtime[]>(`/api/showtimes?date=${today}`, { signal }),
      ...await api<Showtime[]>(`/api/showtimes?date=${tomorrow}`, { signal }),
    ],
    staleTime: 300_000,
  });
  const byId = new Map(movies.map((m) => [m.id, m]));
  const sold = new Map<number, number>();
  (shows.data ?? []).forEach((s) => sold.set(s.movieId, (sold.get(s.movieId) ?? 0) + 1));
  const top = [...sold.entries()].filter(([id, n]) => n > 0 && byId.has(id)).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (top.length < 3) return null;
  return (
    <section className="mx-auto max-w-[1200px] px-4 pb-6 xl:px-0" aria-labelledby="top-h">
      <h2 id="top-h" className="display text-2xl">Nhiều suất chiếu nhất</h2>
      <p className="text-sm text-mute">Theo số suất chiếu hôm nay và ngày mai trên toàn hệ thống CGV.</p>
      <ol className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
        {top.map(([id], k) => {
          const m = byId.get(id)!;
          return (
            <li key={id}>
              <Link to={`/movies/${id}`} className="group flex items-end" aria-label={`Hạng ${k + 1}: ${m.title}`}>
                <span className="rank-num -mr-4 select-none font-sans text-[110px] font-black leading-[.8] sm:text-[140px]" aria-hidden="true">{k + 1}</span>
                <span className="relative w-full max-w-[150px]"><Poster movie={m} bare className="shadow-lg transition group-hover:-translate-y-1" /></span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Coming-soon titles grouped by release month. */
function ByMonth({ movies }: { movies: Movie[] }) {
  const groups = new Map<string, Movie[]>();
  [...movies].sort((a, b) => (a.releaseDate ?? '9999').localeCompare(b.releaseDate ?? '9999'))
    .forEach((m) => { const k = m.releaseDate ? m.releaseDate.slice(0, 7) : 'tbd'; groups.set(k, [...(groups.get(k) ?? []), m]); });
  return (
    <div className="mt-6 space-y-8">
      {[...groups.entries()].map(([k, list]) => (
        <div key={k}>
          <h3 className="flex items-center gap-3 text-sm font-bold uppercase tracking-wide text-mute">
            {k === 'tbd' ? 'Chưa có ngày chiếu' : `Tháng ${Number(k.slice(5))}/${k.slice(0, 4)}`}
            <span className="h-px flex-1 bg-line" aria-hidden="true" /><span className="font-normal normal-case">{list.length} phim</span>
          </h3>
          <ul className="mt-3 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
            {list.map((m) => <MovieTile key={m.id} m={m} />)}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function HomePage() {
  const [tab, setTab] = useState<'NOW_SHOWING' | 'COMING_SOON'>('NOW_SHOWING');
  const now = useQuery(moviesQuery('NOW_SHOWING'));
  const soon = useQuery(moviesQuery('COMING_SOON'));
  const list = (tab === 'NOW_SHOWING' ? now : soon);
  const featured = (now.data ?? []).filter((m) => m.posterUrl);
  return (
    <>
      <div className="on-dark bg-[#081a1c]">
        {now.isLoading ? <div className="mx-auto max-w-[1200px] px-4 py-10"><Loading /></div> : <Featured movies={featured.length ? featured : now.data ?? []} />}
        <StartingSoon movies={now.data ?? []} />
      </div>

      <section className="mx-auto max-w-[1200px] px-4 py-10 xl:px-0" aria-labelledby="movies-h">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line">
          <h2 id="movies-h" className="sr-only">Danh sách phim</h2>
          <div role="tablist" aria-label="Danh sách phim" className="flex gap-6">
            {([['NOW_SHOWING', 'Đang chiếu', now.data?.length], ['COMING_SOON', 'Sắp chiếu', soon.data?.length]] as const).map(([k, l, n]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                className={`display -mb-px border-b-[3px] pb-2 text-2xl transition ${tab === k ? 'border-signal text-fg' : 'border-transparent text-mute hover:text-fg'}`}>
                {l}{n != null && <span className="ml-1.5 align-top font-sans text-xs font-semibold text-mute">{n}</span>}
              </button>
            ))}
          </div>
          <Link to={`/movies?status=${tab}`} className="pb-2 text-sm font-semibold text-signal">Xem tất cả →</Link>
        </div>
        {list.isLoading ? <Loading /> : list.error ? <ErrorBox error={list.error} /> : tab === 'COMING_SOON' ? <ByMonth movies={list.data ?? []} /> : (
          <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-6">
            {(list.data ?? []).slice(0, 12).map((m) => <MovieTile key={m.id} m={m} />)}
          </ul>
        )}
        {tab === 'NOW_SHOWING' && (now.data?.length ?? 0) > 12 && (
          <div className="mt-8 text-center"><Link to="/movies?status=NOW_SHOWING" className="btn-ghost h-11 px-6">Xem tất cả đang chiếu</Link></div>
        )}
      </section>

      <TopBooked movies={now.data ?? []} />

      <section className="mx-auto mb-4 max-w-[1200px] px-4 xl:px-0">
        <div className="hero-gradient flex flex-col items-start justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="display text-2xl sm:text-3xl">Lịch chiếu hôm nay</h2>
            <p className="mt-1 text-fg/80">Chọn tỉnh/thành và ngày, xem mọi rạp đang chiếu gì, mấy giờ.</p>
          </div>
          <div className="flex gap-3">
            <Link to="/showtimes" className="btn-signal h-11 px-6">Xem lịch chiếu</Link>
            <Link to="/cinemas" className="btn-ghost h-11 px-6">Tìm rạp gần bạn</Link>
          </div>
        </div>
      </section>
    </>
  );
}
