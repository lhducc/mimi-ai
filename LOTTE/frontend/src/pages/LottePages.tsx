import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, type CinemaSummary, type Membership, type Movie, type MovieCinema, type Promotion, type Showtime } from '../api/client';
import { useAuth } from '../auth/auth';
import { cinemaOverviewQuery } from '../components/CinemaSelector';
import { Empty, ErrorBox, Loading, PageTitle, Poster } from '../components/ui';
import { nextDays, time, vnd } from '../lib/format';
import { BookingSteps } from './BookingPages';

const wrap = 'mx-auto max-w-[980px] px-4 py-8';
const moviesQuery = (status: string) => ({ queryKey: ['movies', status, ''], queryFn: () => api<Movie[]>(`/api/movies?status=${status}`) });
const promosQuery = { queryKey: ['promotions'], queryFn: () => api<Promotion[]>('/api/promotions') };

function MovieRow({ title, status, to }: { title: string; status: string; to: string }) {
  const q = useQuery(moviesQuery(status));
  return (
    <section className="mt-10" aria-labelledby={`h-${status}`}>
      <div className="flex items-end justify-between border-b-2 border-fg pb-2">
        <h2 id={`h-${status}`} className="section-title">{title}</h2>
        <Link to={to} className="text-sm text-mute hover:text-signal">Xem tất cả ›</Link>
      </div>
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> : q.data!.length === 0 ? <Empty title="Chưa có phim" /> : (
        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
          {q.data!.slice(0, 10).map((m) => (
            <div key={m.id} className="group flex h-full flex-col" data-testid="home-movie">
              <Link to={`/movies/${m.slug}`} className="block"><Poster movie={m} /></Link>
              <Link to={`/movies/${m.slug}`} className="mt-2.5 block">
                <p className="line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-snug text-fg group-hover:text-signal">{m.title}</p>
              </Link>
              <p className="mt-1 mb-2.5 text-xs text-mute">{m.releaseDate ?? '—'}{m.status === 'NOW_SHOWING' ? ` · ${m.durationMinutes}'` : ''}</p>
              {m.status === 'NOW_SHOWING' && <Link to={`/booking/showtime?movie=${m.id}`} className="btn-signal mt-auto h-9 w-full text-xs">Đặt vé</Link>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function HeroCarousel() {
  const movies = useQuery(moviesQuery('NOW_SHOWING'));
  const [i, setI] = useState(0);
  const list = (movies.data ?? []).slice(0, 5);
  if (list.length === 0) return <div className="hero-banner grid place-items-center text-paper">{movies.isLoading ? 'Đang tải…' : 'Chưa có phim đang chiếu'}</div>;
  const m = list[i % list.length];
  return (
    <section className="relative" aria-roledescription="carousel" aria-label="Phim nổi bật">
      <div className="hero-banner" style={{ background: `linear-gradient(90deg, #1a1917 35%, hsl(${m.posterHue} 45% 30%) 100%)` }}>
        <div className="mx-auto grid h-full max-w-[980px] items-center gap-6 px-6 sm:grid-cols-[1fr_200px]">
          <div className="text-paper">
            <p className="text-xs font-bold tracking-widest text-signal">ĐANG CHIẾU · {m.ageRating}</p>
            <h1 className="mt-2 text-3xl font-bold text-paper sm:text-5xl">{m.title}</h1>
            <p className="mt-3 line-clamp-3 max-w-xl text-sm text-paper/80">{m.synopsis}</p>
            <div className="mt-5 flex gap-2">
              <Link to={`/booking/showtime?movie=${m.id}`} className="btn-signal">Đặt vé ngay</Link>
              <Link to={`/movies/${m.slug}`} className="btn-outline-light">Chi tiết</Link>
            </div>
          </div>
          <Poster movie={m} className="hidden w-[200px] sm:block" />
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-1 flex justify-center gap-0.5">
        {list.map((x, k) => (
          <button key={x.id} aria-label={`Banner ${k + 1}: ${x.title}`} aria-current={k === i % list.length} onClick={() => setI(k)}
            className="grid h-9 w-9 place-items-center rounded-full">
            <span className={`block h-2.5 w-2.5 rounded-full ${k === i % list.length ? 'bg-signal' : 'bg-paper/70'}`} />
          </button>
        ))}
      </div>
    </section>
  );
}

function QuickBooking() {
  const nav = useNavigate();
  const movies = useQuery(moviesQuery('NOW_SHOWING'));
  const cinemas = useQuery(cinemaOverviewQuery);
  const [movie, setMovie] = useState('');
  const [cinema, setCinema] = useState('');
  return (
    <form className="quick-booking" onSubmit={(e) => { e.preventDefault(); nav(`/booking/showtime?${new URLSearchParams({ ...(movie && { movie }), ...(cinema && { cinema }) })}`); }}>
      <p className="font-bold text-paper">ĐẶT VÉ NHANH</p>
      <label className="sr-only" htmlFor="qb-movie">Phim</label>
      <select id="qb-movie" className="field" value={movie} onChange={(e) => setMovie(e.target.value)}>
        <option value="">Chọn phim</option>{movies.data?.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
      </select>
      <label className="sr-only" htmlFor="qb-cinema">Rạp</label>
      <select id="qb-cinema" className="field" value={cinema} onChange={(e) => setCinema(e.target.value)}>
        <option value="">Chọn rạp</option>{cinemas.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <button className="btn-signal">Tìm suất chiếu</button>
    </form>
  );
}

export function HomePage() {
  const promos = useQuery(promosQuery);
  const cinemas = useQuery(cinemaOverviewQuery);
  const provinces = useMemo(() => [...new Set((cinemas.data ?? []).map((c) => c.province ?? c.city))], [cinemas.data]);
  return (
    <div>
      <HeroCarousel />
      <div className="bg-fg"><div className="mx-auto max-w-[980px] px-4 py-3"><QuickBooking /></div></div>
      <div className="mx-auto max-w-[980px] px-4 pb-6">
        <MovieRow title="PHIM ĐANG CHIẾU" status="NOW_SHOWING" to="/movies/now-showing" />
        <MovieRow title="PHIM SẮP CHIẾU" status="COMING_SOON" to="/movies/coming-soon" />
        <section className="mt-10">
          <div className="flex items-end justify-between border-b-2 border-fg pb-2"><h2 className="section-title">ƯU ĐÃI (MÔ PHỎNG)</h2><Link to="/promotions" className="text-sm text-mute hover:text-signal">Xem tất cả ›</Link></div>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">{promos.data?.map((p) => <PromoCard key={p.id} p={p} />)}</div>
        </section>
        <section className="mt-10">
          <div className="flex items-end justify-between border-b-2 border-fg pb-2"><h2 className="section-title">HỆ THỐNG RẠP</h2><Link to="/cinemas" className="text-sm text-mute hover:text-signal">Bản đồ rạp ›</Link></div>
          <p className="mt-3 text-sm text-mute">{cinemas.data?.length ?? '…'} rạp tại {provinces.length} tỉnh/thành (địa chỉ từ trang công khai).</p>
          <div className="mt-3 flex flex-wrap gap-2">{provinces.map((p) => <Link key={p} to={`/cinemas?city=${encodeURIComponent(p)}`} className="chip">{p}</Link>)}</div>
        </section>
      </div>
    </div>
  );
}

function PromoCard({ p }: { p: Promotion }) {
  return (
    <Link to={`/promotions/${p.slug}`} className="card group block overflow-hidden">
      <div className="grid aspect-[16/9] place-items-center p-4 text-center font-bold text-paper" style={{ background: `hsl(${p.hue} 70% 42%)` }}>{p.title}</div>
      <div className="p-3 text-sm"><p className="group-hover:text-signal">{p.summary}</p><p className="mt-1 text-xs text-mute">{p.startsOn} → {p.endsOn}</p></div>
    </Link>
  );
}

export function PromotionsPage() {
  const q = useQuery(promosQuery);
  return (
    <div className={wrap}>
      <PageTitle sub="Chương trình mô phỏng để kiểm thử voucher; không phải ưu đãi thật của LOTTE Cinema.">Ưu đãi</PageTitle>
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} /> : q.data!.length === 0 ? <Empty title="Chưa có ưu đãi" /> :
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{q.data!.map((p) => <PromoCard key={p.id} p={p} />)}</div>}
    </div>
  );
}

export function PromotionDetailPage() {
  const { slug } = useParams();
  const q = useQuery({ queryKey: ['promotion', slug], queryFn: () => api<Promotion>(`/api/promotions/${slug}`) });
  if (q.isLoading) return <div className={wrap}><Loading /></div>;
  if (q.error) return <div className={wrap}><ErrorBox error={q.error} /></div>;
  const p = q.data!;
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="grid aspect-[16/6] place-items-center text-2xl font-bold text-paper" style={{ background: `hsl(${p.hue} 70% 42%)` }}>{p.title}</div>
      <PageTitle sub={`${p.startsOn} → ${p.endsOn}`}>{p.title}</PageTitle>
      <p>{p.summary}</p><p className="mt-3 text-mute">{p.body}</p>
      <Link className="btn-signal mt-6" to="/booking">Đặt vé</Link>
    </div>
  );
}

const TIERS = [['MEMBER', 0, 'Tích điểm 1 điểm / 1.000đ'], ['VIP', 1500, 'Từ 1.500 điểm'], ['VVIP', 4000, 'Từ 4.000 điểm']] as const;

export function MembershipPage() {
  const { user } = useAuth();
  const q = useQuery({ queryKey: ['membership'], queryFn: () => api<Membership>('/api/my/membership'), enabled: !!user, retry: false });
  return (
    <div className={wrap}>
      <PageTitle sub="Hạng thành viên mô phỏng trong sandbox; không liên kết tài khoản thành viên thật.">Thành viên</PageTitle>
      {q.data ? (
        <div className="card mb-6 p-5" data-testid="membership-card">
          <p className="text-sm text-mute">Hạng hiện tại</p><p className="text-3xl font-bold text-signal">{q.data.tier}</p>
          <p className="mt-1">{q.data.points} điểm{q.data.nextTier && ` · còn ${q.data.pointsToNext} điểm để lên ${q.data.nextTier}`}</p>
        </div>
      ) : <p className="mb-6 text-sm"><Link className="text-signal underline" to="/login?next=/membership">Đăng nhập</Link> để xem điểm của bạn.</p>}
      <div className="grid gap-4 sm:grid-cols-3">
        {TIERS.map(([t, , d]) => <div key={t} className="card p-5"><p className="text-xl font-bold">{t}</p><p className="mt-1 text-sm text-mute">{d}</p></div>)}
      </div>
    </div>
  );
}

/** /booking: choose Flow A (movie first) or Flow B (location/cinema first). */
export function BookingStartPage() {
  return (
    <div className={wrap}>
      <BookingSteps current={1} />
      <PageTitle>Đặt vé</PageTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link to="/booking/showtime?flow=movie" className="card p-6 hover:border-signal"><p className="text-xl font-bold">Chọn phim trước</p><p className="mt-1 text-sm text-mute">Phim → khu vực → rạp → ngày → suất</p></Link>
        <Link to="/booking/showtime?flow=cinema" className="card p-6 hover:border-signal"><p className="text-xl font-bold">Chọn rạp trước</p><p className="mt-1 text-sm text-mute">Khu vực → rạp → phim → ngày → suất</p></Link>
      </div>
    </div>
  );
}

/** /booking/showtime: every list comes from the backend, filtered by the choices already made. */
export function BookingShowtimePage() {
  const [p, setP] = useSearchParams();
  const flow = p.get('flow') === 'cinema' || (p.get('cinema') && !p.get('movie')) ? 'cinema' : 'movie';
  const movieId = p.get('movie') ? Number(p.get('movie')) : null;
  const cinemaId = p.get('cinema') ? Number(p.get('cinema')) : null;
  const province = p.get('province') ?? '';
  const days = useMemo(() => nextDays(7), []);
  const date = p.get('date') ?? days[0].key;
  const set = (k: string, v: string | null, clear: string[] = []) => setP((cur) => {
    const n = new URLSearchParams(cur); if (v) n.set(k, v); else n.delete(k); clear.forEach((c) => n.delete(c)); return n;
  });

  const movies = useQuery(moviesQuery('NOW_SHOWING'));
  const cinemas = useQuery(cinemaOverviewQuery);
  const movieCinemas = useQuery({ queryKey: ['movie-cinemas', movieId], queryFn: () => api<MovieCinema[]>(`/api/movies/${movieId}/available-cinemas`), enabled: movieId != null });
  const shows = useQuery({
    queryKey: ['showtimes', 'wizard', movieId, cinemaId, date],
    queryFn: () => api<Showtime[]>(`/api/showtimes?${new URLSearchParams({ date, ...(movieId != null && { movieId: String(movieId) }), ...(cinemaId != null && { cinemaId: String(cinemaId) }) })}`),
    enabled: cinemaId != null && (flow === 'cinema' || movieId != null),
  });
  const cinemaAllowed = (c: CinemaSummary) => movieId == null || flow === 'cinema' || (movieCinemas.data ?? []).some((x) => x.cinemaId === c.id);
  const cinemaList = (cinemas.data ?? []).filter((c) => (!province || (c.province ?? c.city) === province) && cinemaAllowed(c));
  const provinces = [...new Set((cinemas.data ?? []).filter(cinemaAllowed).map((c) => c.province ?? c.city))];
  // Cilt-first: movies offered are only those with showtimes at that cinema on the chosen date.
  const moviesHere = flow === 'cinema' && cinemaId != null ? [...new Map((shows.data ?? []).map((s) => [s.movieId, s.movieTitle])).entries()] : null;
  const visibleShows = (shows.data ?? []).filter((s) => movieId == null || s.movieId === movieId);

  const MovieStep = (
    <fieldset className="min-w-0 card p-4"><legend className="px-1 font-bold">Phim</legend>
      {flow === 'movie' ? (
        <select aria-label="Chọn phim" className="field" value={movieId ?? ''} onChange={(e) => set('movie', e.target.value, ['cinema', 'province'])}>
          <option value="">— Chọn phim —</option>{movies.data?.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
        </select>
      ) : moviesHere == null ? <p className="text-sm text-mute">Chọn rạp trước.</p> : moviesHere.length === 0 ? <p className="text-sm text-mute">Rạp không có suất chiếu ngày này.</p> : (
        <div className="flex flex-wrap gap-2">{moviesHere.map(([id, t]) => <button key={id} type="button" data-testid="wizard-movie" aria-pressed={movieId === id} className={`chip ${movieId === id ? 'chip-on' : ''}`} onClick={() => set('movie', String(id))}>{t}</button>)}</div>
      )}
    </fieldset>
  );
  const PlaceStep = (
    <fieldset className="min-w-0 card grid gap-3 p-4 sm:grid-cols-2"><legend className="px-1 font-bold">Khu vực &amp; rạp</legend>
      <select aria-label="Chọn khu vực" className="field" value={province} onChange={(e) => set('province', e.target.value, ['cinema'])}>
        <option value="">Tất cả khu vực</option>{provinces.map((x) => <option key={x}>{x}</option>)}
      </select>
      <select aria-label="Rạp chiếu" className="field" value={cinemaId ?? ''} onChange={(e) => set('cinema', e.target.value, flow === 'cinema' ? ['movie'] : [])} disabled={flow === 'movie' && movieId == null}>
        <option value="">— Chọn rạp ({cinemaList.length}) —</option>{cinemaList.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      {flow === 'movie' && movieId != null && movieCinemas.data?.length === 0 && <p className="text-sm text-warn sm:col-span-2">Phim chưa có suất chiếu tại rạp nào.</p>}
    </fieldset>
  );
  return (
    <div className={wrap}>
      <BookingSteps current={1} />
      <PageTitle sub={flow === 'movie' ? 'Phim → khu vực → rạp → ngày → suất' : 'Khu vực → rạp → phim → ngày → suất'}>Chọn suất chiếu</PageTitle>
      <div className="mb-4 flex gap-2 text-sm">
        <button className={`chip ${flow === 'movie' ? 'chip-on' : ''}`} onClick={() => setP({ flow: 'movie' })}>Chọn phim trước</button>
        <button className={`chip ${flow === 'cinema' ? 'chip-on' : ''}`} onClick={() => setP({ flow: 'cinema' })}>Chọn rạp trước</button>
      </div>
      <div className="space-y-4">
        {flow === 'movie' ? <>{MovieStep}{PlaceStep}</> : <>{PlaceStep}</>}
        <fieldset className="min-w-0 card p-4"><legend className="px-1 font-bold">Ngày</legend>
          <div className="flex gap-2 overflow-x-auto">{days.map((d) => (
            <button key={d.key} type="button" data-testid="wizard-day" aria-pressed={date === d.key} className={`chip shrink-0 ${date === d.key ? 'chip-on' : ''}`} onClick={() => set('date', d.key)}>{d.dm} <span className="capitalize">{d.dow}</span></button>
          ))}</div>
        </fieldset>
        {flow === 'cinema' && MovieStep}
        <fieldset className="min-w-0 card p-4" data-testid="wizard-showtimes"><legend className="px-1 font-bold">Suất chiếu</legend>
          {cinemaId == null || movieId == null ? <p className="text-sm text-mute">Hoàn tất các lựa chọn ở trên.</p>
            : shows.isLoading ? <Loading /> : shows.error ? <ErrorBox error={shows.error} /> : visibleShows.length === 0 ? <p className="text-sm text-mute">Không có suất chiếu vào ngày đã chọn.</p> : (
              <div className="flex flex-wrap gap-2">{visibleShows.map((s) => {
                const past = new Date(s.startsAt).getTime() < Date.now();
                return past ? <span key={s.id} className="chip opacity-40">{time(s.startsAt)}</span> : (
                  <Link key={s.id} to={`/booking/seats?showtime=${s.id}&cinema=${s.cinemaId}`} className="chip hover:border-signal" data-testid="wizard-showtime">
                    <strong>{time(s.startsAt)}</strong> <span className="text-xs text-mute">{s.hallType} · {s.capacity - s.booked - s.held} ghế · từ {vnd(s.minPrice)}</span>
                  </Link>
                );
              })}</div>
            )}
        </fieldset>
      </div>
    </div>
  );
}

/** Generic admin table for read models (payments, tickets, users, audit, vouchers, reports). */
export function AdminTable({ title, url, cols }: { title: string; url: string; cols: [string, string][] }) {
  const q = useQuery({ queryKey: ['admin-table', url], queryFn: () => api<Record<string, unknown>[]>(url) });
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">{title}</h1>
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} /> : q.data!.length === 0 ? <Empty title="Chưa có dữ liệu" /> : (
        <div tabIndex={0} className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm" data-testid="admin-table">
            <thead className="bg-fg/5 text-left"><tr>{cols.map(([, l]) => <th key={l} className="p-2">{l}</th>)}</tr></thead>
            <tbody>{q.data!.map((r, i) => <tr key={i} className="border-t border-fg/10">{cols.map(([k]) => <td key={k} className="p-2">{String(r[k] ?? '—')}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
