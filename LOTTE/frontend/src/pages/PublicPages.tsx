import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, type Concession, type Movie, type MovieCinema, type MovieStatus, type Showtime, type UserInfo } from '../api/client';
import { useAuth } from '../auth/auth';
import { Empty, ErrorBox, FieldError, Loading, PageTitle, Poster } from '../components/ui';
import { ShowtimeButton } from './CinemaPage';
import { cinemaOverviewQuery } from '../components/CinemaSelector';
import { LazyCinemaMap } from '../components/map/LazyMap';
import { fmtKm, GEO_MESSAGE, hasCoords, haversineKm, requestUserLocation, useUserLocation } from '../lib/geo';
import { AGE_LABEL, nextDays, vnd } from '../lib/format';

const wrap = 'mx-auto max-w-[980px] px-4 py-10';

export function CinemasPage() {
  const q = useQuery(cinemaOverviewQuery);
  return (
    <div className={wrap}>
      <PageTitle sub="Chọn rạp để xem lịch chiếu theo ngày.">Hệ thống rạp</PageTitle>
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> : (
        <div className="grid gap-4 sm:grid-cols-2">
          {q.data!.map((c) => (
            <Link key={c.id} to={`/cinemas/${c.id}`} className="card group overflow-hidden">
              <div className="hero-gradient h-24" />
              <div className="p-5">
                <h2 className="display text-2xl group-hover:text-signal">{c.name}</h2>
                <p className="mt-1 text-sm text-mute">{c.address}</p>
                <p className={`mt-3 inline-block rounded-full border px-2 py-0.5 text-xs font-semibold ${c.hasSchedule ? 'border-ok/40 bg-ok/10 text-ok' : 'border-fg/15 text-fg/55'}`}>
                  {c.hasSchedule ? 'Có lịch chiếu' : 'Chưa có lịch chiếu'}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

const FILTERS: [MovieStatus | '', string][] = [['', 'Tất cả'], ['NOW_SHOWING', 'Đang chiếu'], ['COMING_SOON', 'Sắp chiếu']];
const TABS: [string, string, MovieStatus][] = [['/movies/now-showing', 'Đang chiếu', 'NOW_SHOWING'], ['/movies/coming-soon', 'Sắp chiếu', 'COMING_SOON']];
const fmtDate = (d: string | null) => (d ? new Date(`${d}T00:00:00`).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : null);

function MovieCard({ m, soon }: { m: Movie; soon: boolean }) {
  const href = `/movies/${m.slug ?? m.id}`;
  return (
    <article className="group flex h-full flex-col" data-testid="movie-card">
      <div className="relative overflow-hidden rounded-lg shadow-sm ring-1 ring-fg/10 transition duration-300 group-hover:-translate-y-1 group-hover:shadow-xl">
        <Link to={href} aria-label={m.title}><Poster movie={m} className="rounded-none border-0" /></Link>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex translate-y-2 gap-2 bg-gradient-to-t from-black/85 to-transparent p-3 pt-10 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100">
          {!soon && <Link to={`${href}#lich-chieu`} className="pointer-events-auto flex-1 rounded bg-signal py-2 text-center text-sm font-bold text-white hover:brightness-110">Mua vé</Link>}
          <Link to={href} className="pointer-events-auto flex-1 rounded border border-white/70 py-2 text-center text-sm font-semibold text-white hover:bg-white/15">Chi tiết</Link>
        </div>
      </div>
      <Link to={href} className="mt-3 block">
        <h3 className="line-clamp-2 min-h-[2.625rem] text-[15px] font-bold leading-snug text-fg group-hover:text-signal">{m.title}</h3>
      </Link>
      <p className="mt-1 text-xs text-mute">
        {soon && fmtDate(m.releaseDate) ? <>Khởi chiếu <span className="font-semibold text-fg">{fmtDate(m.releaseDate)}</span></> : <>{m.durationMinutes} phút{m.genres && <> · {m.genres}</>}</>}
      </p>
    </article>
  );
}

export function MoviesPage({ fixedStatus }: { fixedStatus?: MovieStatus }) {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const status = fixedStatus ?? (params.get('status') ?? '') as MovieStatus | '';
  const movies = useQuery({
    queryKey: ['movies', status, q],
    queryFn: () => api<Movie[]>(`/api/movies?${new URLSearchParams({ ...(status && { status }), ...(q && { q }) })}`),
  });
  const set = (k: string, v: string) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); setParams(p, { replace: true }); };
  const title = fixedStatus === 'NOW_SHOWING' ? 'Phim đang chiếu' : fixedStatus === 'COMING_SOON' ? 'Phim sắp chiếu' : 'Phim';
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-fg sm:text-4xl">{title}</h1>
          {movies.data && <p className="mt-1 text-sm text-mute">{movies.data.length} phim</p>}
        </div>
        <div className="relative w-full sm:w-72">
          <label className="sr-only" htmlFor="movie-q">Tìm theo tên phim</label>
          <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-mute" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input id="movie-q" className="field w-full pl-9" placeholder="Tìm theo tên phim" defaultValue={q} onChange={(e) => set('q', e.target.value)} />
        </div>
      </div>
      <nav className="mb-8 mt-4 flex gap-1" aria-label="Lọc phim">
        {fixedStatus
          ? TABS.map(([to, l, st]) => (
            <Link key={to} to={to} aria-current={st === fixedStatus ? 'page' : undefined}
              className={`border-b-2 px-4 py-2 text-sm font-bold uppercase tracking-wide transition ${st === fixedStatus ? 'border-signal text-signal' : 'border-transparent text-fg/60 hover:text-fg'}`}>{l}</Link>
          ))
          : FILTERS.map(([k, l]) => (
            <button key={l} onClick={() => set('status', k)} aria-pressed={status === k}
              className={`border-b-2 px-4 py-2 text-sm font-bold uppercase tracking-wide transition ${status === k ? 'border-signal text-signal' : 'border-transparent text-fg/60 hover:text-fg'}`}>{l}</button>
          ))}
      </nav>
      {movies.isLoading ? (
        <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4" role="status" aria-label="Đang tải phim">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i}><div className="aspect-[2/3] animate-pulse rounded-lg bg-fg/10" /><div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-fg/10" /><div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-fg/10" /></div>
          ))}
        </div>
      ) : movies.error ? <ErrorBox error={movies.error} onRetry={() => movies.refetch()} /> :
        movies.data!.length === 0 ? <Empty title="Không tìm thấy phim phù hợp">Thử từ khoá khác hoặc bỏ bộ lọc.</Empty> : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {movies.data!.map((m) => <MovieCard key={m.id} m={m} soon={m.status === 'COMING_SOON'} />)}
          </div>
        )}
    </div>
  );
}

export function MovieDetailPage() {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const days = useMemo(() => nextDays(14), []);
  const cinemaParam = params.get('cinema') ? Number(params.get('cinema')) : null;
  const movie = useQuery({ queryKey: ['movie', slug], queryFn: ({ signal }) => api<Movie>(`/api/movies/by-slug/${encodeURIComponent(slug ?? '')}`, { signal }) });
  const movieId = movie.data?.id;
  // Flow B (movie first): only cinemas with real eligible showtimes for this movie are offered.
  const cinemas = useQuery({
    queryKey: ['movie-cinemas', movieId],
    queryFn: ({ signal }) => api<MovieCinema[]>(`/api/movies/${movieId}/available-cinemas`, { signal }),
    enabled: movieId != null,
  });
  const { position, status: geoStatus } = useUserLocation();
  const [showMap, setShowMap] = useState(false);
  const withDist = (cinemas.data ?? []).map((c) => ({ ...c, distanceKm: position && hasCoords(c) ? haversineKm(position, { lat: c.latitude, lng: c.longitude }) : null }));
  const offered = position ? [...withDist].sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)) : withDist;
  const cinemaId = offered.some((c) => c.cinemaId === cinemaParam) ? cinemaParam : null;
  const firstDay = (cinemaId != null ? offered.find((c) => c.cinemaId === cinemaId)?.nextShowDate : offered.map((c) => c.nextShowDate).filter(Boolean).sort()[0]) ?? days[0].key;
  const day = params.get('date') ?? firstDay;
  const update = (k: string, v: string | null) => setParams((p) => { const n = new URLSearchParams(p); if (v == null) n.delete(k); else n.set(k, v); if (k === 'cinema') n.delete('date'); return n; }, { replace: k === 'date' });
  const shows = useQuery({
    queryKey: ['showtimes', 'movie', movieId, cinemaId, day],
    queryFn: ({ signal }) => api<Showtime[]>(`/api/showtimes?movieId=${movieId}&date=${day}${cinemaId != null ? `&cinemaId=${cinemaId}` : ''}`, { signal }),
    enabled: movieId != null && offered.length > 0,
  });
  if (movie.isLoading) return <div className={wrap}><Loading /></div>;
  if (movie.error) return <div className={wrap}><ErrorBox error={movie.error} /></div>;
  const m = movie.data!;
  const byCinema = new Map<number, Showtime[]>();
  shows.data?.forEach((s) => byCinema.set(s.cinemaId, [...(byCinema.get(s.cinemaId) ?? []), s]));
  const chip = (active: boolean) => `h-9 shrink-0 rounded-full border px-4 text-sm font-semibold transition ${active ? 'border-signal bg-signal text-signal-ink' : 'border-line bg-ink-900 hover:border-signal'}`;
  return (
    <div className={wrap}>
      <div className="grid gap-8 md:grid-cols-[260px_1fr]">
        <Poster movie={m} className="mx-auto w-52 md:w-full" />
        <div>
          <h1 className="display text-4xl sm:text-5xl">{m.title}</h1>
          {m.originalTitle && <p className="mt-1 text-mute">{m.originalTitle}</p>}
          <dl className="mt-4 grid grid-cols-[110px_1fr] gap-y-1 text-sm">
            <dt className="text-mute">Thể loại</dt><dd>{m.genres}</dd>
            <dt className="text-mute">Thời lượng</dt><dd>{m.durationMinutes} phút</dd>
            <dt className="text-mute">Ngôn ngữ</dt><dd>{m.language}</dd>
            <dt className="text-mute">Khởi chiếu</dt><dd>{m.releaseDate}</dd>
            <dt className="text-mute">Phân loại</dt><dd className="text-signal">{AGE_LABEL[m.ageRating]}</dd>
            <dt className="text-mute">Đạo diễn</dt><dd>{m.director ?? 'Chưa công bố'}</dd>
            <dt className="text-mute">Diễn viên</dt><dd>{m.cast ?? 'Chưa công bố'}</dd>
          </dl>
          <p className="mt-3 text-xs text-mute" data-testid="data-source">Nguồn: {m.sourceUrl ? <a className="underline" href={m.sourceUrl} target="_blank" rel="noreferrer noopener">{m.sourceProvider ?? 'nguồn công khai'}</a> : 'mô phỏng'} · dữ liệu {m.dataStatus}{m.lastVerifiedAt && ` · kiểm tra ${m.lastVerifiedAt.slice(0, 10)}`}</p>
          <div className="mt-4 flex gap-2">
            {m.status === 'NOW_SHOWING' && <Link to={`/booking/showtime?movie=${m.id}`} className="btn-signal">Đặt vé</Link>}
            {m.trailerUrl ? <a href={m.trailerUrl} target="_blank" rel="noreferrer noopener" className="btn-ghost">Xem trailer</a> : <span className="btn-ghost opacity-60" title="Chưa có trailer được xác minh">Trailer chưa có</span>}
          </div>
          <p className="mt-5 max-w-2xl text-fg/85">{m.synopsis}</p>
        </div>
      </div>
      <section className="mt-10">
        <h2 id="lich-chieu" className="display scroll-mt-32 text-2xl">Lịch chiếu</h2>
        {cinemas.isLoading ? <Loading label="Đang tìm rạp có suất chiếu…" />
          : cinemas.error ? <ErrorBox error={cinemas.error} message="Không thể tải lịch chiếu. Vui lòng thử lại." onRetry={() => cinemas.refetch()} />
          : offered.length === 0 ? (
            <div className="mt-4" data-testid="movie-no-cinemas"><Empty title={m.status === 'COMING_SOON' ? 'Phim sắp chiếu, chưa mở bán vé' : 'Phim hiện chưa có suất chiếu tại rạp nào'}>
              Lịch chiếu sẽ hiển thị khi rạp công bố suất chiếu. <Link to="/movies" className="text-signal underline">Xem phim khác</Link>
            </Empty></div>
          ) : (
            <>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <p className="text-mute">Chọn rạp: chỉ hiển thị {offered.length} rạp đang có suất chiếu phim này{position ? ', sắp theo khoảng cách' : ''}.</p>
                {!position && <button className="font-semibold text-signal underline underline-offset-4" onClick={() => requestUserLocation()} disabled={geoStatus === 'locating'}>
                  {geoStatus === 'locating' ? 'Đang định vị…' : '◎ Sắp xếp theo rạp gần tôi'}</button>}
                <button className="font-semibold text-signal underline underline-offset-4" aria-expanded={showMap} onClick={() => setShowMap(!showMap)} data-testid="movie-map-toggle">
                  {showMap ? 'Ẩn bản đồ' : 'Xem rạp trên bản đồ'}</button>
                <Link to={`/cinemas?movieId=${m.id}`} className="text-fg/75 underline underline-offset-4">Mở trang tìm rạp</Link>
              </div>
              {geoStatus !== 'idle' && geoStatus !== 'ok' && geoStatus !== 'locating' && <p className="mt-2 text-sm text-warn" role="alert">{GEO_MESSAGE[geoStatus]}</p>}
              {showMap && (
                <LazyCinemaMap className="mt-3 h-64 rounded-xl border border-fg/10" label={`Bản đồ các rạp chiếu ${m.title}`} origin={position}
                  cinemas={offered.map((c) => ({ id: c.cinemaId, name: c.name, address: c.address, latitude: c.latitude, longitude: c.longitude, hasShowtimes: true, distanceKm: c.distanceKm }))}
                  selectedId={cinemaId} onSelect={(id) => update('cinema', String(id))} />
              )}
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Chọn rạp" data-testid="movie-cinemas">
                <button className={chip(cinemaId == null)} aria-pressed={cinemaId == null} onClick={() => update('cinema', null)}>Tất cả rạp</button>
                {offered.map((c) => (
                  <button key={c.cinemaId} className={chip(cinemaId === c.cinemaId)} aria-pressed={cinemaId === c.cinemaId} data-testid="movie-cilt-option"
                    onClick={() => update('cinema', String(c.cinemaId))}>{c.name}{c.distanceKm != null && <span className="ml-1 font-normal opacity-80">· {fmtKm(c.distanceKm)}</span>}</button>
                ))}
              </div>
              <div className="mt-4 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Chọn ngày">
                {days.map((d) => (
                  <button key={d.key} data-testid="day-chip" onClick={() => update('date', d.key)} aria-pressed={day === d.key}
                    className={`flex h-14 w-20 shrink-0 flex-col items-center justify-center rounded-lg border text-sm ${day === d.key ? 'border-signal bg-signal text-signal-ink' : 'border-line bg-ink-900'}`}>
                    <span className="font-bold">{d.dm}</span><span className="text-xs capitalize">{d.dow}</span>
                  </button>
                ))}
              </div>
              {shows.isLoading ? <Loading /> : shows.error ? <ErrorBox error={shows.error} message="Không thể tải lịch chiếu. Vui lòng thử lại." onRetry={() => shows.refetch()} />
                : byCinema.size === 0 ? (
                  <div className="mt-4"><Empty title="Không có suất chiếu vào ngày đã chọn.">Hãy chọn ngày khác{cinemaId != null ? ' hoặc rạp khác' : ''}.</Empty></div>
                ) : [...byCinema.entries()].map(([cid, list]) => (
                  <div key={cid} className="card mt-4 p-4" data-testid="movie-cilt-showtimes">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-semibold">{list[0].cinemaName}</p>
                      <Link to={`/cinemas/${cid}?movie=${m.id}&date=${day}`} className="text-sm text-signal underline underline-offset-4">Xem tại trang rạp</Link>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">{list.map((s) => <span key={s.id} className="w-20"><ShowtimeButton s={s} /></span>)}</div>
                  </div>
                ))}
            </>
          )}
      </section>
    </div>
  );
}

export function ConcessionsPage() {
  const q = useQuery({ queryKey: ['concessions'], queryFn: () => api<Concession[]>('/api/concessions') });
  return (
    <div className={wrap}>
      <PageTitle sub="Chọn bắp nước ở bước thanh toán sau khi giữ ghế.">Bắp nước</PageTitle>
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {q.data!.map((c) => (
            <div key={c.id} className="card flex items-center gap-4 p-4">
              <div className="grid h-16 w-16 shrink-0 place-items-center rounded-lg bg-cream text-2xl" aria-hidden="true">
                {c.category === 'DRINK' ? '🥤' : c.category === 'SNACK' ? '🌭' : '🍿'}
              </div>
              <div className="min-w-0">
                <p className="font-semibold">{c.name}</p>
                <p className="truncate text-xs text-mute">{c.description}</p>
                <p className="mt-1 font-bold text-signal">{vnd(c.price)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
      <Link to="/movies" className="btn-signal mt-8">Chọn phim để đặt vé</Link>
    </div>
  );
}

// ------------------------------------------------------------------ auth pages

export function LoginPage() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [err, setErr] = useState<string>();
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setErr(undefined);
    try {
      const u = await login(String(f.get('email')), String(f.get('password')));
      const next = params.get('next');
      nav(next && next.startsWith('/') ? next : u.role === 'ADMIN' ? '/admin' : u.role === 'STAFF' ? '/staff/tickets' : '/');
    } catch (ex) { setErr(ex instanceof ApiError ? ex.message : 'Không đăng nhập được'); } finally { setBusy(false); }
  };
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <PageTitle>Đăng nhập</PageTitle>
      <form onSubmit={submit} className="card space-y-4 p-6" noValidate>
        <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="username" required className="field" /></div>
        <div><label className="label" htmlFor="password">Mật khẩu</label><input id="password" name="password" type="password" autoComplete="current-password" required className="field" /></div>
        {err && <p className="text-sm text-bad" role="alert">{err}</p>}
        <button className="btn-signal w-full" disabled={busy}>{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
        <p className="text-center text-sm text-mute">Chưa có tài khoản? <Link className="text-signal underline underline-offset-2" to="/register">Đăng ký</Link></p>
      </form>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [err, setErr] = useState<ApiError>();
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true); setErr(undefined);
    try { await register({ email: f.email, password: f.password, fullName: f.fullName, phone: f.phone }); nav('/'); }
    catch (ex) { setErr(ex instanceof ApiError ? ex : new ApiError(0, 'ERR', 'Không đăng ký được')); } finally { setBusy(false); }
  };
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <PageTitle>Đăng ký</PageTitle>
      <form onSubmit={submit} className="card space-y-4 p-6" noValidate>
        <div><label className="label" htmlFor="fullName">Họ tên</label><input id="fullName" name="fullName" required className="field" /><FieldError msg={err?.fields?.fullName} /></div>
        <div><label className="label" htmlFor="remail">Email</label><input id="remail" name="email" type="email" required className="field" /><FieldError msg={err?.fields?.email} /></div>
        <div><label className="label" htmlFor="phone">Số điện thoại (tuỳ chọn)</label><input id="phone" name="phone" className="field" /><FieldError msg={err?.fields?.phone} /></div>
        <div><label className="label" htmlFor="rpass">Mật khẩu (≥ 8 ký tự)</label><input id="rpass" name="password" type="password" autoComplete="new-password" required className="field" /><FieldError msg={err?.fields?.password} /></div>
        {err && !err.fields && <p className="text-sm text-bad" role="alert">{err.message}</p>}
        <button className="btn-signal w-full" disabled={busy}>{busy ? 'Đang tạo…' : 'Tạo tài khoản'}</button>
      </form>
    </div>
  );
}

export function ProfilePage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [ok, setOk] = useState(false);
  const save = useMutation({
    mutationFn: (b: { fullName: string; phone: string }) => api<UserInfo>('/api/me/profile', { method: 'PATCH', json: b }),
    onSuccess: (u) => { qc.setQueryData(['me'], u); setOk(true); },
  });
  if (!user) return null;
  const err = save.error instanceof ApiError ? save.error : undefined;
  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <PageTitle sub={`${user.email} · vai trò ${user.role}`}>Tài khoản</PageTitle>
      <form className="card space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); setOk(false); const f = new FormData(e.currentTarget); save.mutate({ fullName: String(f.get('fullName')), phone: String(f.get('phone')) }); }}>
        <div><label className="label" htmlFor="pname">Họ tên</label><input id="pname" name="fullName" defaultValue={user.fullName} className="field" /><FieldError msg={err?.fields?.fullName} /></div>
        <div><label className="label" htmlFor="pphone">Số điện thoại</label><input id="pphone" name="phone" defaultValue={user.phone ?? ''} className="field" /><FieldError msg={err?.fields?.phone} /></div>
        {ok && <p className="text-sm text-ok" role="status">Đã lưu.</p>}
        <button className="btn-signal" disabled={save.isPending}>Lưu</button>
      </form>
      <div className="mt-4 flex gap-2"><Link to="/profile/bookings" className="btn-ghost">Lịch sử đặt vé</Link><Link to="/membership" className="btn-ghost">Thành viên</Link></div>
    </div>
  );
}

export { wrap };
