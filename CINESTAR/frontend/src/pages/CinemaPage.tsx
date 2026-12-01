import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, ApiError, type Cinema, type CinemaMovie, type CinemaSummary, type Movie, type Showtime } from '../api/client';
import { cinemaOverviewQuery, readCinemaPref, writeCinemaPref } from '../components/CinemaSelector';
import { Empty, ErrorBox, Loading, Poster } from '../components/ui';
import { LazyCinemaMap } from '../components/map/LazyMap';
import { hasCoords, osmPlaceUrl } from '../lib/geo';
import { AGE_LABEL, localDay, nextDays, time, vnd } from '../lib/format';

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
    <button type="button" className="min-h-9 py-1.5 font-semibold text-signal underline underline-offset-4" data-testid="copy-address"
      onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 2000); } catch { /* clipboard blocked */ } }}>
      {done ? 'Đã sao chép' : 'Sao chép địa chỉ'}
    </button>
  );
}

export function CinemaHero({ cinema }: { cinema: Cinema & Partial<Pick<CinemaSummary, 'hasSchedule'>> }) {
  const located = hasCoords(cinema);
  return (
    <section className="mx-auto max-w-[1200px] px-4 pt-3 lg:px-0">
      <div className="grid overflow-hidden sm:grid-cols-[minmax(0,420px)_1fr]">
        <div className="h-40 sm:h-full sm:min-h-[190px]">
          {located ? (
            <LazyCinemaMap className="h-full w-full" interactive={false} cluster={false} label={`Bản đồ vị trí ${cinema.name}`}
              cinemas={[{ id: cinema.id, name: cinema.name, address: cinema.address, latitude: cinema.latitude, longitude: cinema.longitude, hasShowtimes: !!cinema.hasSchedule }]}
              selectedId={cinema.id} />
          ) : <VenueArt />}
        </div>
        <div className="hero-gradient flex flex-col justify-center px-6 py-6 sm:px-12">
          <h1 className="display text-3xl sm:text-[44px]" data-testid="cinema-name">{cinema.name}</h1>
          <p className="mt-3 flex items-start gap-2 text-sm text-white/90 sm:text-[17px]">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f6e04b" strokeWidth="2" className="mt-0.5 shrink-0" aria-hidden="true"><path d="M12 22s7-7.5 7-13a7 7 0 0 0-14 0c0 5.5 7 13 7 13Z" /><circle cx="12" cy="9" r="2.5" /></svg>
            <span data-testid="cinema-address">{cinema.address}</span>
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 pl-6 text-sm">
            <CopyAddress text={cinema.address} />
            {located && cinema.active && <Link to={`/cinemas?cinemaId=${cinema.id}&route=1`} className="font-semibold text-signal underline underline-offset-4" data-testid="hero-directions">Chỉ đường</Link>}
            {located && <a href={osmPlaceUrl({ lat: cinema.latitude, lng: cinema.longitude })} target="_blank" rel="noopener noreferrer" className="text-white/75 underline underline-offset-4">Xem trên OpenStreetMap ↗</a>}
            {!located && <span className="text-white/60">Vị trí trên bản đồ đang được cập nhật.</span>}
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/75">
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
    <ul className="mt-3 space-y-1.5 text-[15px] text-white/90">
      <li className="flex flex-wrap gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-1.5"><span className="text-signal" aria-hidden="true">◈</span>{movie.genres ?? '—'}</span>
        <span className="inline-flex items-center gap-1.5"><span className="text-signal" aria-hidden="true">◷</span>{movie.durationMinutes}′</span>
      </li>
      <li className="flex flex-wrap gap-x-3">
        <span className="inline-flex items-center gap-1.5"><span className="text-signal" aria-hidden="true">◍</span>{movie.country ?? '—'}</span>
        <span className="inline-flex items-center gap-1.5"><span className="text-signal" aria-hidden="true">▭</span>{movie.language ?? '—'}</span>
      </li>
      <li className="inline-flex items-start gap-1.5"><span className="text-signal" aria-hidden="true">⚇</span>{AGE_LABEL[movie.ageRating] ?? movie.ageRating}</li>
    </ul>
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
        ${off ? 'pointer-events-none border-white/15 text-white/35' : 'border-white/70 text-white hover:border-signal hover:bg-signal hover:text-signal-ink focus-visible:bg-signal focus-visible:text-signal-ink'}`}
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
    <div className="rounded-md border border-white/25 bg-[#3b2b8f]/35 px-3 py-3" data-testid="date-group">
      {[...byHall.entries()].map(([type, ss]) => (
        <div key={type} className="mb-3 last:mb-0">
          <p className="mb-2 text-xs font-semibold uppercase">{hallLabel(type)}</p>
          <div className="grid grid-cols-4 gap-2">{ss.map((s) => <ShowtimeButton key={s.id} s={s} />)}</div>
        </div>
      ))}
    </div>
  );
}

function MoviePosterCard({ movie, showtimes, index }: { movie: Movie; showtimes: Showtime[]; index: number }) {
  return (
    <article className="rise-in grid grid-cols-[minmax(0,140px)_1fr] gap-3 sm:grid-cols-[minmax(0,313px)_1fr] sm:gap-[10px]"
      style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }} data-testid="movie-showtimes" data-movie-id={movie.id}>
      <Link to={`/movies/${movie.id}`} className="self-start"><Poster movie={movie} className="rounded-md" /></Link>
      <div className="min-w-0">
        <Link to={`/movies/${movie.id}`}><h3 className="display text-xl hover:text-signal sm:text-[24px]">{movie.title} ({movie.ageRating})</h3></Link>
        <MovieMetadata movie={movie} />
        <div className="mt-4"><HallGroups list={showtimes} /></div>
      </div>
    </article>
  );
}

function CardSkeleton() {
  return (
    <div className="grid gap-x-6 gap-y-12 lg:grid-cols-2" role="status" aria-label="Đang tải lịch chiếu">
      {[0, 1].map((i) => (
        <div key={i} className="grid grid-cols-[minmax(0,140px)_1fr] gap-3 sm:grid-cols-[minmax(0,313px)_1fr] sm:gap-[10px]">
          <div className="aspect-[2/3] animate-pulse rounded-md bg-white/10" />
          <div className="space-y-3">
            <div className="h-7 w-3/4 animate-pulse rounded bg-white/10" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-white/10" />
            <div className="h-28 animate-pulse rounded-md bg-white/[.07]" />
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
    <div className="mx-auto max-w-3xl overflow-x-auto rounded-md border border-white/15 bg-[#3b2b8f]/25 p-5">
      <table className="w-full min-w-[480px] text-left text-[15px]">
        <thead className="text-mute"><tr><th className="py-2">Loại ghế</th><th>Suất trước 18:00</th><th>Suất từ 18:00</th></tr></thead>
        <tbody>
          {[['Ghế thường', 75000], ['Ghế VIP', 95000], ['Ghế đôi (2 người)', 180000]].map(([l, p]) => (
            <tr key={l as string} className="border-t border-white/10"><td className="py-3">{l}</td><td>{vnd(p as number)}</td><td className="text-signal">{vnd((p as number) + 10000)}</td></tr>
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
    <div role="tablist" aria-label="Danh mục" className="mx-auto grid max-w-[1200px] grid-cols-2 bg-[#2d2a72]/70 sm:grid-cols-4">
      {TABS.map(([k, l]) => (
        <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
          className={`display h-[62px] border-b-4 text-[15px] transition sm:text-[20px] ${tab === k ? 'border-signal bg-[#3f3590] text-signal' : 'border-transparent text-white hover:text-signal'}`}>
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
    <div className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0" role="group" aria-label="Chọn ngày chiếu">
      {dates.map((d) => {
        const { dm, dow } = chipLabel(d, today);
        const has = available.has(d);
        return (
          <button key={d} onClick={() => onChange(d)} aria-pressed={value === d} data-testid="cinema-day" data-day={d}
            className={`flex h-14 w-20 shrink-0 flex-col items-center justify-center rounded-lg border text-sm transition
              ${value === d ? 'border-signal bg-signal text-signal-ink' : has ? 'border-white/40 bg-ink-900 hover:border-signal' : 'border-white/10 bg-ink-900/60 text-white/40'}`}>
            <span className="font-bold">{dm}</span><span className="text-xs capitalize">{dow}</span>
          </button>
        );
      })}
    </div>
  );
}

function StateCard({ title, children, actions, testId }: { title: string; children?: ReactNode; actions?: ReactNode; testId: string }) {
  return (
    <div className="rise-in mx-auto max-w-2xl rounded-2xl border border-white/15 bg-gradient-to-b from-[#3b2b8f]/40 to-transparent px-6 py-10 text-center" data-testid={testId}>
      <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden="true" className="mx-auto mb-4 text-signal">
        <rect x="6" y="12" width="36" height="26" rx="4" stroke="currentColor" strokeWidth="2.5" />
        <path d="M6 20h36M14 12l4 8M24 12l4 8M34 12l4 8" stroke="currentColor" strokeWidth="2.5" />
      </svg>
      <p className="display text-2xl">{title}</p>
      {children && <div className="mt-2 text-white/75">{children}</div>}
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
        <p className="mx-auto -mt-6 mb-8 max-w-2xl text-center text-sm text-white/70">
          Phim sắp ra mắt trên toàn hệ thống. Lịch chiếu tại {cinema.name} sẽ mở khi rạp công bố suất chiếu.
        </p>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          {list.map(({ movie: m, scheduled }) => (
            <Link key={m.id} to={`/movies/${m.id}`} className="group rise-in" data-testid="soon-card">
              <Poster movie={m} className="transition group-hover:-translate-y-1" />
              <p className="display mt-3 text-lg group-hover:text-signal">{m.title}</p>
              <p className="text-sm text-mute">Khởi chiếu {m.releaseDate ?? 'đang cập nhật'}</p>
              <p className={`mt-1 text-xs font-semibold ${scheduled ? 'text-ok' : 'text-white/55'}`}>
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
          <p className="mb-4 text-center text-sm text-white/75">
            Đang lọc: <b className="text-white">{filteredMovie.movie.title}</b> ·{' '}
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
          ) : <div className="grid gap-x-6 gap-y-12 lg:grid-cols-2">{rows.map(({ m, s }, i) => <MoviePosterCard key={`${cinema.id}-${m.id}`} movie={m} showtimes={s} index={i} />)}</div>}
      </>
    );
  }

  return (
    <>
      <div className="px-4 lg:px-0"><CinemaTabs tab={tab} setTab={setTab} /></div>
      <section className="mx-auto min-h-[420px] max-w-[1200px] px-4 pb-10 lg:px-0" aria-live="polite">
        <h2 className="display mb-10 mt-12 text-center text-[32px] sm:text-[44px]">{title}</h2>
        {body}
      </section>
    </>
  );
}

export function CinemaPage({ fallbackFirst = false }: { fallbackFirst?: boolean }) {
  const { cinemaId } = useParams();
  const pref = readCinemaPref();
  // Home: a remembered cinema loads directly (no waterfall); otherwise pick the first cinema with showtimes.
  const overview = useQuery({ ...cinemaOverviewQuery, enabled: fallbackFirst && pref == null });
  const id = fallbackFirst
    ? pref ?? (overview.data?.find((c) => c.hasSchedule) ?? overview.data?.[0])?.id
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
  return (<div key={cinema.data.id}><CinemaHero cinema={cinema.data} /><CinemaShowtimes cinema={cinema.data} /></div>);
}
