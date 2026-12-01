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

const wrap = 'mx-auto max-w-[1200px] px-4 py-10';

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

const FILTERS: [MovieStatus | '', string][] = [['', 'Tất cả'], ['NOW_SHOWING', 'Đang chiếu'], ['COMING_SOON', 'Sắp chiếu'], ['SPECIAL', 'Đặc biệt']];

export function MoviesPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const status = (params.get('status') ?? '') as MovieStatus | '';
  const movies = useQuery({
    queryKey: ['movies', status, q],
    queryFn: () => api<Movie[]>(`/api/movies?${new URLSearchParams({ ...(status && { status }), ...(q && { q }) })}`),
  });
  const set = (k: string, v: string) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); setParams(p, { replace: true }); };
  return (
    <div className={wrap}>
      <PageTitle>Phim</PageTitle>
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {FILTERS.map(([k, l]) => (
          <button key={l} onClick={() => set('status', k)} aria-pressed={status === k}
            className={`h-[38px] rounded-full border px-4 text-sm ${status === k ? 'border-signal bg-signal text-signal-ink' : 'border-line hover:border-fg/40'}`}>{l}</button>
        ))}
        <label className="sr-only" htmlFor="movie-q">Tìm theo tên</label>
        <input id="movie-q" className="field ml-auto max-w-xs" placeholder="Tìm theo tên phim" defaultValue={q}
          onChange={(e) => set('q', e.target.value)} />
      </div>
      {movies.isLoading ? <Loading /> : movies.error ? <ErrorBox error={movies.error} onRetry={() => movies.refetch()} /> :
        movies.data!.length === 0 ? <Empty title="Không tìm thấy phim phù hợp">Thử từ khoá khác hoặc bỏ bộ lọc.</Empty> : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {movies.data!.map((m, i) => (
              <article key={m.id} className="group flex flex-col" data-testid="movie-card">
                <Link to={`/movies/${m.id}`} className="relative block">
                  <Poster movie={m} className="transition group-hover:-translate-y-1" />
                  {status === 'NOW_SHOWING' && !q && i < 3 && (
                    <span className="absolute -right-2 -top-2 grid h-9 w-9 place-items-center rounded-full border-2 border-fg bg-signal text-lg font-bold text-signal-ink shadow" aria-label={`Hạng ${i + 1}`}>{i + 1}</span>
                  )}
                </Link>
                <Link to={`/movies/${m.id}`}><h2 className="display mt-3 text-lg leading-tight group-hover:text-signal">{m.title}</h2></Link>
                <dl className="mt-1 flex-1 text-sm text-fg/85">
                  <div><dt className="inline font-semibold">Thể loại: </dt><dd className="inline">{m.genres ?? '—'}</dd></div>
                  <div><dt className="inline font-semibold">Thời lượng: </dt><dd className="inline">{m.durationMinutes ? `${m.durationMinutes} phút` : 'Chưa công bố'}</dd></div>
                  <div><dt className="inline font-semibold">Khởi chiếu: </dt><dd className="inline">{m.releaseDate ? m.releaseDate.split('-').reverse().join('-') : '—'}</dd></div>
                </dl>
                <div className="mt-3 flex justify-end">
                  {m.status === 'COMING_SOON'
                    ? <Link to={`/movies/${m.id}`} className="btn-ghost h-8 px-3 text-xs uppercase">Chi tiết</Link>
                    : <Link to={`/movies/${m.id}#lich-chieu`} className="btn-signal h-8 px-3 text-xs uppercase">Mua vé</Link>}
                </div>
              </article>
            ))}
          </div>
        )}
    </div>
  );
}

export function MovieDetailPage() {
  const { movieId } = useParams();
  const [params, setParams] = useSearchParams();
  const days = useMemo(() => nextDays(14), []);
  const cinemaParam = params.get('cinema') ? Number(params.get('cinema')) : null;
  const movie = useQuery({ queryKey: ['movie', movieId], queryFn: ({ signal }) => api<Movie>(`/api/movies/${movieId}`, { signal }) });
  // Flow B (movie first): only cinemas with real eligible showtimes for this movie are offered.
  const cinemas = useQuery({
    queryKey: ['movie-cinemas', movieId],
    queryFn: ({ signal }) => api<MovieCinema[]>(`/api/movies/${movieId}/available-cinemas`, { signal }),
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
    enabled: offered.length > 0,
  });
  if (movie.isLoading) return <div className={wrap}><Loading /></div>;
  if (movie.error) return <div className={wrap}><ErrorBox error={movie.error} /></div>;
  const m = movie.data!;
  const byCinema = new Map<number, Showtime[]>();
  shows.data?.forEach((s) => byCinema.set(s.cinemaId, [...(byCinema.get(s.cinemaId) ?? []), s]));
  const chip = (active: boolean) => `h-9 shrink-0 rounded-full border px-4 text-sm font-semibold transition ${active ? 'border-signal bg-signal text-signal-ink' : 'border-line bg-ink-900 hover:border-signal'}`;
  return (
    <>
    <div className="on-dark relative overflow-hidden bg-[#0b2326]">
      {m.posterUrl && <img src={m.posterUrl} alt="" aria-hidden="true" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-2xl" />}
      <div className="absolute inset-0 bg-gradient-to-r from-[#0b2326] via-[#0b2326]/85 to-[#0b2326]/45" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-[1200px] gap-8 px-4 py-10 md:grid-cols-[260px_1fr] xl:px-0">
        <Poster movie={m} className="mx-auto w-52 shadow-2xl md:w-full" />
        <div>
          <h1 className="display text-4xl sm:text-5xl">{m.title}</h1>
          {m.originalTitle && <p className="mt-1 text-mute">{m.originalTitle}</p>}
          <dl className="mt-4 grid grid-cols-[110px_1fr] gap-y-1 text-sm">
            <dt className="text-mute">Thể loại</dt><dd>{m.genres}</dd>
            <dt className="text-mute">Thời lượng</dt><dd>{m.durationMinutes ? `${m.durationMinutes} phút` : "Chưa công bố"}</dd>
            <dt className="text-mute">Ngôn ngữ</dt><dd>{m.language}</dd>
            <dt className="text-mute">Khởi chiếu</dt><dd>{m.releaseDate}</dd>
            <dt className="text-mute">Phân loại</dt><dd className="text-signal">{AGE_LABEL[m.ageRating]}</dd>
          </dl>
          <p className="mt-5 max-w-2xl text-fg/85">{m.synopsis}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#lich-chieu" className="btn-signal h-11 px-6">Mua vé</a>
            {m.trailerUrl && <a href={m.trailerUrl} target="_blank" rel="noreferrer" className="btn-ghost h-11 px-6">▶ Xem trailer</a>}
          </div>
        </div>
      </div>
    </div>
    <div className={wrap}>
      <section id="lich-chieu">
        <h2 className="display text-2xl">Lịch chiếu</h2>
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
                <LazyCinemaMap className="mt-3 h-64 rounded-xl border border-fg/10" label={`Bản đồ các rạp chiếu ${m.title}`} user={position}
                  cinemas={offered.map((c) => ({ id: c.cinemaId, name: c.name, address: c.address, latitude: c.latitude, longitude: c.longitude, hasShowtimes: true, distanceKm: c.distanceKm }))}
                  selectedId={cinemaId} onSelect={(id) => update('cinema', String(id))} />
              )}
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Chọn rạp" data-testid="movie-cinemas">
                <button className={chip(cinemaId == null)} aria-pressed={cinemaId == null} onClick={() => update('cinema', null)}>Tất cả rạp</button>
                {offered.map((c) => (
                  <button key={c.cinemaId} className={chip(cinemaId === c.cinemaId)} aria-pressed={cinemaId === c.cinemaId} data-testid="movie-cinema-option"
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
                  <div key={cid} className="card mt-4 p-4" data-testid="movie-cinema-showtimes">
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
    </>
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
              <div className="grid h-16 w-16 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-violet to-indigo text-2xl" aria-hidden="true">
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
      <Link to="/my-tickets" className="btn-ghost mt-4">Xem vé & lịch sử đặt</Link>
    </div>
  );
}

export { wrap };
