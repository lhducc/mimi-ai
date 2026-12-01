import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, ApiError, type Cinema, type CinemaMovie, type CinemaSummary, type Movie, type Showtime } from '../api/client';
import { cinemaOverviewQuery, readCinemaPref, writeCinemaPref } from '../components/CinemaSelector';
import { Empty, ErrorBox, Loading, Poster } from '../components/ui';
import { LazyCinemaMap } from '../components/map/LazyMap';
import { hasCoords, osmPlaceUrl } from '../lib/geo';
import { AGE_LABEL, localDay, nextDays, time, vnd } from '../lib/format';
import { Featured } from './HomePage';

type Tab = 'now' | 'soon' | 'special' | 'prices';
const TABS: [Tab, string][] = [['now', 'Phim đang chiếu'], ['soon', 'Phim sắp chiếu'], ['special', 'Suất chiếu đặc biệt'], ['prices', 'Bảng giá vé']];

/** Original illustration standing in for a venue photo (no third-party imagery). */
function VenueArt() {
  return (
    <svg viewBox="0 0 420 172" className="h-full w-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Minh hoạ toà nhà rạp vào ban đêm">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1030" /><stop offset="1" stopColor="#2a1a5e" /></linearGradient>
        <linearGradient id="bld" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6d38a" /><stop offset="1" stopColor="#b9773a" /></linearGradient>
      </defs>
      <rect width="420" height="172" fill="url(#sky)" />
      {[[60, -10, 200, 120], [150, -10, 230, 110], [330, -10, 260, 110]].map(([x1, y1, x2, y2], i) => (
        <path key={i} d={`M${x1} ${y1} L${x2} ${y2}`} stroke="#9fd3ff" strokeOpacity=".35" strokeWidth="3" />
      ))}
      <path d="M90 150 L110 60 Q210 40 310 60 L330 150 Z" fill="url(#bld)" />
      {Array.from({ length: 6 }).map((_, r) => (
        <path key={r} d={`M${104 - r} ${72 + r * 13} Q210 ${56 + r * 13} ${316 + r} ${72 + r * 13}`} stroke="#6b3b12" strokeOpacity=".45" strokeWidth="2" fill="none" />
      ))}
      <rect x="185" y="118" width="50" height="32" fill="#ffefb0" opacity=".9" />
      <path d="M0 150 Q60 120 120 150 T240 150 T360 150 T480 150 V172 H0 Z" fill="#0d2a1c" />
      {[20, 70, 340, 395].map((x) => <circle key={x} cx={x} cy="138" r="22" fill="#12361f" />)}
    </svg>
  );
}

function CopyAddress({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="font-semibold text-signal underline underline-offset-4" data-testid="copy-address"
      onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 2000); } catch { /* clipboard blocked */ } }}>
      {done ? 'Đã sao chép' : 'Sao chép địa chỉ'}
    </button>
  );
}

export function CinemaHero({ cinema }: { cinema: Cinema & Partial<Pick<CinemaSummary, 'hasSchedule'>> }) {
  const located = hasCoords(cinema);
  return (
    <section className="on-dark bg-[#081a1c]">
      <div className="mx-auto grid max-w-[1200px] items-center gap-6 px-4 py-8 md:grid-cols-[1fr_380px] xl:px-0">
        <div className="order-2 h-44 overflow-hidden rounded-xl border border-fg/15 md:order-none md:col-start-2 md:row-start-1">
          {located ? (
            <LazyCinemaMap className="h-full w-full" interactive={false} label={`Bản đồ vị trí ${cinema.name}`}
              cinemas={[{ id: cinema.id, name: cinema.name, address: cinema.address, latitude: cinema.latitude, longitude: cinema.longitude, hasShowtimes: !!cinema.hasSchedule }]}
              selectedId={cinema.id} />
          ) : <VenueArt />}
        </div>
        <div className="flex flex-col justify-center md:col-start-1 md:row-start-1">
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-signal">Rạp chiếu · {cinema.city}</p>
          <h1 className="display mt-1 text-3xl sm:text-5xl" data-testid="cinema-name">{cinema.name}</h1>
          <p className="mt-3 flex items-start gap-2 text-sm text-fg/90 sm:text-[17px]">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#e85a3c" strokeWidth="2" className="mt-0.5 shrink-0" aria-hidden="true"><path d="M12 22s7-7.5 7-13a7 7 0 0 0-14 0c0 5.5 7 13 7 13Z" /><circle cx="12" cy="9" r="2.5" /></svg>
            <span data-testid="cinema-address">{cinema.address}</span>
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 pl-6 text-sm">
            <CopyAddress text={cinema.address} />
            {located && cinema.active && <Link to={`/cinemas?cinemaId=${cinema.id}&route=1`} className="font-semibold text-signal underline underline-offset-4" data-testid="hero-directions">Chỉ đường</Link>}
            {located && <a href={osmPlaceUrl({ lat: cinema.latitude, lng: cinema.longitude })} target="_blank" rel="noopener noreferrer" className="text-fg/75 underline underline-offset-4">Xem trên OpenStreetMap ↗</a>}
            {!located && <span className="text-fg/60">Vị trí trên bản đồ đang được cập nhật.</span>}
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-fg/75">
            {cinema.description && <span>{cinema.description}</span>}
            {cinema.hotline && <span>Hotline {cinema.hotline}</span>}
            {!cinema.active && <span className="rounded-full border border-warn/50 bg-warn/15 px-2 py-0.5 text-xs font-semibold text-warn">Tạm ngưng hoạt động</span>}
          </p>
        </div>
      </div>
    </section>
  );
}

function MovieMetadata({ movie }: { movie: Movie }) {
  return (
    <p className="mt-1 text-sm text-mute">
      {[movie.durationMinutes ? `${movie.durationMinutes} phút` : null, movie.genres, movie.country, movie.language, AGE_LABEL[movie.ageRating]].filter(Boolean).join(' · ')}
    </p>
  );
}

export function ShowtimeButton({ s }: { s: Showtime }) {
  const left = s.capacity - s.booked - s.held;
  const full = left <= 0;
  const started = new Date(s.startsAt).getTime() <= Date.now();
  const off = full || started;
  return (
    <Link to={off ? '#' : `/showtimes/${s.id}/seats?cinema=${s.cinemaId}`} aria-disabled={off} tabIndex={off ? -1 : undefined}
      data-testid="showtime-button"
      className={`inline-flex h-[38px] w-full flex-col items-center justify-center rounded border text-[14px] font-semibold leading-none transition
        ${off ? 'pointer-events-none border-fg/15 text-fg/35' : 'border-fg/70 text-fg hover:border-signal hover:bg-signal hover:text-signal-ink focus-visible:bg-signal focus-visible:text-signal-ink'}`}
      aria-label={`Suất ${time(s.startsAt)}, ${s.hallName}, ${full ? 'hết vé' : started ? 'đã bắt đầu' : `còn ${left} ghế`}`}>
      {time(s.startsAt)}
      {full && <span className="mt-0.5 text-[10px] font-normal">Hết vé</span>}
    </Link>
  );
}

const hallLabel = (type: string) => (type === 'PREMIUM' ? 'Premium' : type === '2D' ? 'Standard' : `Standard ${type}`);

function HallGroups({ list }: { list: Showtime[] }) {
  const byHall = new Map<string, Showtime[]>();
  list.forEach((s) => byHall.set(s.hallType, [...(byHall.get(s.hallType) ?? []), s]));
  return (
    <div className="space-y-2" data-testid="date-group">
      {[...byHall.entries()].map(([type, ss]) => (
        <div key={type}>
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-mute">{hallLabel(type)}</p>
          <div className="flex flex-wrap gap-2">{ss.map((s) => <span key={s.id} className="w-[76px]"><ShowtimeButton s={s} /></span>)}</div>
        </div>
      ))}
    </div>
  );
}

function MoviePosterCard({ movie, showtimes, index }: { movie: Movie; showtimes: Showtime[]; index: number }) {
  return (
    <article className="rise-in grid grid-cols-[72px_1fr] gap-4 px-4 py-5 sm:grid-cols-[96px_1fr] sm:px-5"
      style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }} data-testid="movie-showtimes" data-movie-id={movie.id}>
      <Link to={`/movies/${movie.id}`} className="self-start"><Poster movie={movie} className="rounded-md" bare /></Link>
      <div className="min-w-0">
        <Link to={`/movies/${movie.id}`} className="inline-flex flex-wrap items-center gap-2"><span className="rounded bg-warn px-1.5 py-0.5 text-[11px] font-bold text-[#10272a]">{movie.ageRating}</span><h3 className="text-lg font-bold hover:text-signal">{movie.title}</h3></Link>
        <MovieMetadata movie={movie} />
        <div className="mt-3"><HallGroups list={showtimes} /></div>
      </div>
    </article>
  );
}

function CardSkeleton() {
  return (
    <div className="grid gap-x-6 gap-y-12 lg:grid-cols-2" role="status" aria-label="Đang tải lịch chiếu">
      {[0, 1].map((i) => (
        <div key={i} className="grid grid-cols-[minmax(0,140px)_1fr] gap-3 sm:grid-cols-[minmax(0,313px)_1fr] sm:gap-[10px]">
          <div className="aspect-[2/3] animate-pulse rounded-md bg-fg/10" />
          <div className="space-y-3">
            <div className="h-7 w-3/4 animate-pulse rounded bg-fg/10" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-fg/10" />
            <div className="h-28 animate-pulse rounded-md bg-fg/[.07]" />
          </div>
        </div>
      ))}
    </div>
  );
}

function PriceTable({ cinemaId }: { cinemaId: number }) {
  // Real prices are per showtime; show the range found in this cinema's upcoming schedule.
  const shows = useQuery({
    queryKey: ['showtimes', 'cinema', cinemaId],
    queryFn: ({ signal }) => api<Showtime[]>(`/api/showtimes?cinemaId=${cinemaId}`, { signal }),
  });
  const prices = shows.data?.map((s) => s.minPrice).filter((p): p is number => p != null) ?? [];
  return (
    <div className="mx-auto max-w-3xl overflow-x-auto rounded-md border border-fg/15 bg-white p-5">
      <table className="w-full min-w-[480px] text-left text-[15px]">
        <thead className="text-mute"><tr><th className="py-2">Loại ghế</th><th>Suất trước 18:00</th><th>Suất từ 18:00</th></tr></thead>
        <tbody>
          {[['Ghế thường', 75000], ['Ghế VIP', 95000], ['Ghế đôi (2 người)', 180000]].map(([l, p]) => (
            <tr key={l as string} className="border-t border-fg/10"><td className="py-3">{l}</td><td>{vnd(p as number)}</td><td className="text-signal">{vnd((p as number) + 10000)}</td></tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-mute">
        Bảng giá cơ bản. Giá thực tế theo từng suất (phòng 3D/Premium, cuối tuần có phụ thu) và được chốt khi giữ ghế.
        {prices.length > 0 && <> Vé thường tại rạp này đang từ {vnd(Math.min(...prices))} đến {vnd(Math.max(...prices))}.</>}
      </p>
    </div>
  );
}

const TAB_KEYS: Record<string, Tab> = { 'dang-chieu': 'now', 'sap-chieu': 'soon', 'dac-biet': 'special', 'gia-ve': 'prices' };
const TAB_SLUG: Record<Tab, string> = { now: 'dang-chieu', soon: 'sap-chieu', special: 'dac-biet', prices: 'gia-ve' };

export function CinemaTabs({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  return (
    <div role="tablist" aria-label="Danh mục" className="mx-auto flex max-w-[1200px] gap-6 overflow-x-auto border-b border-line">
      {TABS.map(([k, l]) => (
        <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
          className={`-mb-px h-14 shrink-0 border-b-[3px] text-[15px] font-semibold transition ${tab === k ? 'border-signal text-fg' : 'border-transparent text-mute hover:text-fg'}`}>
          {l}
        </button>
      ))}
    </div>
  );
}

const chipLabel = (key: string, today: string) => {
  const d = new Date(`${key}T12:00:00+07:00`);
  return {
    dm: new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }).format(d),
    dow: key === today ? 'Hôm nay' : new Intl.DateTimeFormat('vi-VN', { weekday: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(d),
  };
};

function DateChips({ dates, value, onChange, available }: { dates: string[]; value: string; onChange: (d: string) => void; available: Set<string> }) {
  const today = localDay(new Date());
  return (
    <div className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0" role="group" aria-label="Chọn ngày chiếu">
      {dates.map((d) => {
        const { dm, dow } = chipLabel(d, today);
        const has = available.has(d);
        return (
          <button key={d} onClick={() => onChange(d)} aria-pressed={value === d} data-testid="cinema-day" data-day={d}
            className={`flex h-12 w-[72px] shrink-0 flex-col items-center justify-center rounded-lg border text-sm transition
              ${value === d ? 'border-signal bg-signal text-signal-ink' : has ? 'border-fg/40 bg-ink-900 hover:border-signal' : 'border-fg/10 bg-ink-900/60 text-fg/40'}`}>
            <span className="text-[11px] capitalize">{dow}</span><span className="font-bold leading-tight">{dm}</span>
          </button>
        );
      })}
    </div>
  );
}

function StateCard({ title, children, actions, testId }: { title: string; children?: ReactNode; actions?: ReactNode; testId: string }) {
  return (
    <div className="rise-in mx-auto max-w-2xl rounded-2xl border border-fg/15 bg-gradient-to-b from-violet/10 to-transparent px-6 py-10 text-center" data-testid={testId}>
      <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden="true" className="mx-auto mb-4 text-signal">
        <rect x="6" y="12" width="36" height="26" rx="4" stroke="currentColor" strokeWidth="2.5" />
        <path d="M6 20h36M14 12l4 8M24 12l4 8M34 12l4 8" stroke="currentColor" strokeWidth="2.5" />
      </svg>
      <p className="display text-2xl">{title}</p>
      {children && <div className="mt-2 text-fg/75">{children}</div>}
      {actions && <div className="mt-6 flex flex-wrap justify-center gap-3">{actions}</div>}
    </div>
  );
}

const DAYS_AHEAD = 14;

export function CinemaShowtimes({ cinema }: { cinema: CinemaSummary }) {
  const [params, setParams] = useSearchParams();
  const tab = TAB_KEYS[params.get('tab') ?? ''] ?? 'now';
  const movieFilter = params.get('movie') ? Number(params.get('movie')) : null;
  const setTab = (t: Tab) => setParams((p) => { const n = new URLSearchParams(p); n.set('tab', TAB_SLUG[t]); n.delete('date'); return n; });
  const setDate = (d: string) => setParams((p) => { const n = new URLSearchParams(p); n.set('date', d); return n; }, { replace: true });
  const title = TABS.find(([k]) => k === tab)![1];
  const apiTab = tab === 'soon' ? 'coming-soon' : tab === 'special' ? 'special' : 'now-showing';

  // Keyed by cinema: switching cinema never shows the previous cinema's cards; react-query aborts stale requests.
  const movies = useQuery({
    queryKey: ['cinema-movies', cinema.id, apiTab],
    queryFn: ({ signal }) => api<CinemaMovie[]>(`/api/cinemas/${cinema.id}/movies?tab=${apiTab}`, { signal }),
    enabled: tab !== 'prices' && cinema.active,
  });
  const dated = (movies.data ?? []).filter((m) => m.scheduled);
  const available = useMemo(() => new Set(dated.flatMap((m) => m.dates)), [dated]);
  const range = useMemo(() => nextDays(DAYS_AHEAD).map((d) => d.key), []);
  const chips = useMemo(() => [...new Set([...range, ...available])].sort().slice(0, DAYS_AHEAD), [range, available]);
  const firstAvailable = chips.find((d) => available.has(d));
  const date = params.get('date') ?? firstAvailable ?? chips[0];

  const shows = useQuery({
    queryKey: ['showtimes', 'cinema', cinema.id, date],
    queryFn: ({ signal }) => api<Showtime[]>(`/api/showtimes?cinemaId=${cinema.id}&date=${date}`, { signal }),
    enabled: (tab === 'now' || tab === 'special') && cinema.active && !!movies.data && dated.length > 0,
    refetchInterval: 30_000,
  });

  const otherCinemas = <Link to="/cinemas" className="btn-ghost">Chọn rạp khác</Link>;
  const allMovies = <Link to="/movies" className="btn-signal">Xem tất cả phim</Link>;
  const filteredMovie = movieFilter != null ? dated.find((m) => m.movie.id === movieFilter) : undefined;

  let body: ReactNode;
  if (!cinema.active) {
    body = (
      <StateCard testId="cinema-inactive" title="Rạp đang tạm ngưng hoạt động" actions={<>{otherCinemas}{allMovies}</>}>
        {cinema.name} hiện không mở bán vé. Vui lòng chọn rạp khác.
      </StateCard>
    );
  } else if (tab === 'prices') {
    body = <PriceTable cinemaId={cinema.id} />;
  } else if (movies.isLoading) {
    body = <CardSkeleton />;
  } else if (movies.error) {
    body = <ErrorBox error={movies.error} message="Không thể tải lịch chiếu. Vui lòng thử lại." onRetry={() => movies.refetch()} />;
  } else if (tab === 'soon') {
    const list = movies.data!;
    body = list.length === 0 ? (
      <StateCard testId="soon-empty" title="Chưa có phim sắp chiếu" actions={allMovies} />
    ) : (
      <>
        <p className="mb-6 max-w-2xl text-sm text-fg/70">
          Phim sắp ra mắt trên toàn hệ thống. Lịch chiếu tại {cinema.name} sẽ mở khi rạp công bố suất chiếu.
        </p>
        <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-6">
          {list.map(({ movie: m, scheduled }) => (
            <Link key={m.id} to={`/movies/${m.id}`} className="group rise-in" data-testid="soon-card">
              <Poster movie={m} className="transition group-hover:-translate-y-1" />
              <p className="mt-2 line-clamp-2 text-sm font-semibold group-hover:text-signal">{m.title}</p>
              <p className="text-sm text-mute">Khởi chiếu {m.releaseDate ?? 'đang cập nhật'}</p>
              <p className={`mt-1 text-xs font-semibold ${scheduled ? 'text-ok' : 'text-fg/55'}`}>
                {scheduled ? 'Đã có suất tại rạp này' : 'Chưa có lịch chiếu tại rạp này'}
              </p>
            </Link>
          ))}
        </div>
      </>
    );
  } else if (dated.length === 0) {
    body = tab === 'special'
      ? <StateCard testId="special-empty" title="Chưa có suất chiếu đặc biệt" actions={allMovies}>{cinema.name} chưa công bố suất chiếu đặc biệt nào.</StateCard>
      : <StateCard testId="cinema-empty" title="Rạp hiện chưa có lịch chiếu khả dụng." actions={<>{otherCinemas}{allMovies}</>}>
          Bạn có thể chọn rạp khác hoặc xem tất cả phim đang chiếu.
        </StateCard>;
  } else {
    const dayShows = (shows.data ?? []).filter((s) => dated.some((m) => m.movie.id === s.movieId));
    const rows = dated
      .filter((m) => movieFilter == null || m.movie.id === movieFilter)
      .map((m) => ({ m: m.movie, s: dayShows.filter((s) => s.movieId === m.movie.id) }))
      .filter((r) => r.s.length > 0);
    body = (
      <>
        {movieFilter != null && !filteredMovie && (
          <div className="mb-8"><StateCard testId="movie-not-here" title="Phim này hiện chưa có suất chiếu tại rạp đã chọn."
            actions={<><Link to={`/movies/${movieFilter}`} className="btn-signal">Xem rạp đang chiếu phim này</Link>{otherCinemas}</>} /></div>
        )}
        {movieFilter != null && filteredMovie && (
          <p className="mb-4 text-center text-sm text-fg/75">
            Đang lọc: <b className="text-fg">{filteredMovie.movie.title}</b> ·{' '}
            <button className="font-semibold text-signal underline underline-offset-4" onClick={() => setParams((p) => { const n = new URLSearchParams(p); n.delete('movie'); return n; })}>Xem tất cả phim của rạp</button>
          </p>
        )}
        <DateChips dates={chips} value={date} onChange={setDate} available={available} />
        {shows.isLoading ? <CardSkeleton />
          : shows.error ? <ErrorBox error={shows.error} message="Không thể tải lịch chiếu. Vui lòng thử lại." onRetry={() => shows.refetch()} />
          : rows.length === 0 ? (
            (movieFilter == null || filteredMovie) && (
              <StateCard testId="date-empty" title="Không có suất chiếu vào ngày đã chọn."
                actions={<>{firstAvailable && firstAvailable !== date && <button className="btn-signal" onClick={() => setDate(firstAvailable)}>Xem ngày có suất gần nhất</button>}{otherCinemas}</>}>
                Hãy chọn ngày khác hoặc xem rạp khác.
              </StateCard>
            )
          ) : <div className="card divide-y divide-line overflow-hidden">{rows.map(({ m, s }, i) => <MoviePosterCard key={`${cinema.id}-${m.id}`} movie={m} showtimes={s} index={i} />)}</div>}
      </>
    );
  }

  return (
    <>
      <div className="px-4 xl:px-0"><CinemaTabs tab={tab} setTab={setTab} /></div>
      <section className="mx-auto min-h-[420px] max-w-[1200px] px-4 pb-10 lg:px-0" aria-live="polite">
        <h2 className="sr-only">{title}</h2>
        <div className="h-6" aria-hidden="true" />
        {body}
      </section>
    </>
  );
}

/** Rotating banner of the movies this cinema is playing (only titles with a poster). */
function CinemaBanner({ cinemaId }: { cinemaId: number }) {
  const q = useQuery({
    queryKey: ['cinema-movies', cinemaId, 'now-showing'],
    queryFn: ({ signal }) => api<CinemaMovie[]>(`/api/cinemas/${cinemaId}/movies?tab=now-showing`, { signal }),
  });
  const list = (q.data ?? []).filter((x) => x.scheduled && x.movie.posterUrl).map((x) => x.movie);
  if (list.length === 0) return null;
  return <div className="on-dark bg-[#081a1c]"><Featured movies={list} label="Đang chiếu tại rạp" /></div>;
}

export function CinemaPage({ fallbackFirst = false }: { fallbackFirst?: boolean }) {
  const { cinemaId } = useParams();
  const overview = useQuery({ ...cinemaOverviewQuery, enabled: fallbackFirst });
  const pref = readCinemaPref();
  const id = fallbackFirst
    ? (overview.data?.find((c) => c.id === pref) ?? overview.data?.find((c) => c.hasSchedule) ?? overview.data?.[0])?.id
    : Number(cinemaId);
  const cinema = useQuery({
    queryKey: ['cinema', id],
    queryFn: ({ signal }) => api<CinemaSummary>(`/api/cinemas/${id}/summary`, { signal }),
    enabled: id != null && !Number.isNaN(id),
  });
  useEffect(() => { if (!fallbackFirst && cinema.data?.active) writeCinemaPref(cinema.data.id); }, [fallbackFirst, cinema.data]);

  const wrapCls = 'mx-auto max-w-[1200px] px-4';
  if (fallbackFirst && overview.error) return <div className={wrapCls}><ErrorBox error={overview.error} onRetry={() => overview.refetch()} /></div>;
  if (cinema.isLoading || (fallbackFirst && overview.isLoading)) return <div className={wrapCls}><Loading label="Đang tải thông tin rạp…" /></div>;
  if (cinema.error instanceof ApiError && cinema.error.status === 404) return <div className={`${wrapCls} py-10`}><Empty title="Không tìm thấy rạp" /></div>;
  if (cinema.error) return <div className={wrapCls}><ErrorBox error={cinema.error} message="Không thể tải thông tin rạp. Vui lòng thử lại." onRetry={() => cinema.refetch()} /></div>;
  if (!cinema.data) return <div className={`${wrapCls} py-10`}><Empty title="Chưa có rạp nào" /></div>;
  return (<div key={cinema.data.id}>{cinema.data.active && <CinemaBanner cinemaId={cinema.data.id} />}<CinemaHero cinema={cinema.data} /><CinemaShowtimes cinema={cinema.data} /></div>);
}
