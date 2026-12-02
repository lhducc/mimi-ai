import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, type CinemaSummary, type Movie, type MovieCinema } from '../api/client';
import { cinemaOverviewQuery } from '../components/CinemaSelector';
import { LazyCinemaMap, type MapCinema } from '../components/map/LazyMap';
import { ErrorBox } from '../components/ui';
import {
  clearUserLocation, fetchRoute, fmtDuration, fmtKm, GEO_MESSAGE, hasCoords, MAP_CONFIG, osmDirectionsUrl, requestUserLocation,
  useUserLocation, type Route,
} from '../lib/geo';

const RADII = [5, 10, 20, 50];
const fold = (s: string | null | undefined) => (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();

const DESKTOP = '(min-width: 1024px)';
function useIsDesktop() {
  return useSyncExternalStore((cb) => { const m = window.matchMedia(DESKTOP); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); },
    () => window.matchMedia(DESKTOP).matches, () => true);
}

type RouteState = { cinemaId: number; status: 'loading' | 'ok' | 'error'; route?: Route };

export function CinemaFinderPage() {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') ?? '';
  const city = params.get('city') ?? '';
  const radius = RADII.includes(Number(params.get('radius'))) ? Number(params.get('radius')) : 20;
  const movieId = params.get('movieId') ? Number(params.get('movieId')) : null;
  const onlyShowing = params.get('showtimes') === '1';
  const view = params.get('view') === 'map' ? 'map' : 'list';
  const selectedId = params.get('cinemaId') ? Number(params.get('cinemaId')) : null;
  const geo = useUserLocation();
  const isDesktop = useIsDesktop();
  const pos = geo.position;

  const setParam = (k: string, v: string | null, replace = false) =>
    setParams((p) => { const n = new URLSearchParams(p); if (v == null || v === '') n.delete(k); else n.set(k, v); return n; }, { replace });

  // Search box: debounced into the URL (replace, so typing does not flood history).
  const [text, setText] = useState(search);
  useEffect(() => { setText(search); }, [search]);
  useEffect(() => {
    if (text === search) return;
    const t = setTimeout(() => setParam('search', text.trim() || null, true), 300);
    return () => clearTimeout(t);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  const all = useQuery(cinemaOverviewQuery);
  const cities = useMemo(() => [...new Set((all.data ?? []).map((c) => c.city))].sort(), [all.data]);
  const movies = useQuery({ queryKey: ['movies', 'all'], queryFn: ({ signal }) => api<Movie[]>('/api/movies', { signal }) });
  const showingMovies = (movies.data ?? []).filter((m) => m.status === 'NOW_SHOWING' || m.status === 'SPECIAL');

  // Without GPS: name/address/city search. With GPS: nearby (distance-sorted, radius). Coordinates stay in memory.
  const listQ = useQuery({
    queryKey: pos
      ? ['cinemas', 'nearby', pos.lat.toFixed(4), pos.lng.toFixed(4), radius, movieId, onlyShowing, city]
      : ['cinemas', 'overview', search, city],
    queryFn: ({ signal }) => {
      if (!pos) {
        const q = new URLSearchParams(); if (search) q.set('search', search); if (city) q.set('city', city);
        return api<CinemaSummary[]>(`/api/cinemas/overview?${q}`, { signal });
      }
      const q = new URLSearchParams({ lat: pos.lat.toFixed(6), lng: pos.lng.toFixed(6), radiusKm: String(radius), limit: '50' });
      if (movieId) q.set('movieId', String(movieId));
      if (onlyShowing) q.set('hasShowtimes', 'true');
      if (city) q.set('city', city);
      return api<CinemaSummary[]>(`/api/cinemas/nearby?${q}`, { signal });
    },
  });
  const movieCinemas = useQuery({
    queryKey: ['movie-cinemas', movieId],
    queryFn: ({ signal }) => api<MovieCinema[]>(`/api/movies/${movieId}/available-cinemas`, { signal }),
    enabled: movieId != null,
  });

  const list = useMemo(() => {
    let l = listQ.data ?? [];
    if (pos && search) { const q = fold(search).split(/\s+/); l = l.filter((c) => q.every((t) => fold(`${c.name} ${c.address} ${c.ward} ${c.city}`).includes(t))); }
    if (!pos && onlyShowing) l = l.filter((c) => c.hasSchedule);
    if (movieId != null && movieCinemas.data) { const ok = new Set(movieCinemas.data.map((m) => m.cinemaId)); l = l.filter((c) => ok.has(c.id)); }
    return l;
  }, [listQ.data, pos, search, onlyShowing, movieId, movieCinemas.data]);
  const nearestId = pos ? list.find((c) => c.distanceKm != null)?.id : undefined;

  // Header "Tìm rạp gần tôi" (a user click) lands here with near=1: ask once, then drop the flag.
  const asked = useRef(false);
  useEffect(() => {
    if (params.get('near') === '1' && !asked.current) { asked.current = true; setParam('near', null, true); void requestUserLocation(); }
  }); // eslint-disable-line react-hooks/exhaustive-deps

  // Directions
  const [route, setRoute] = useState<RouteState | null>(null);
  const routeAbort = useRef<AbortController | null>(null);
  const directions = async (c: CinemaSummary) => {
    if (!hasCoords(c)) return;
    setParam('cinemaId', String(c.id), true);
    routeAbort.current?.abort();
    const ctl = new AbortController(); routeAbort.current = ctl;
    setRoute({ cinemaId: c.id, status: 'loading' });
    const from = pos ?? await requestUserLocation();
    if (!from) { setRoute(null); return; }
    try {
      const r = await fetchRoute(from, { lat: c.latitude, lng: c.longitude }, ctl.signal);
      if (!ctl.signal.aborted) setRoute({ cinemaId: c.id, status: 'ok', route: r });
    } catch {
      if (!ctl.signal.aborted) setRoute({ cinemaId: c.id, status: 'error' });
    }
  };
  const clearRoute = () => { routeAbort.current?.abort(); setRoute(null); };
  useEffect(() => { if (route && route.cinemaId !== selectedId) clearRoute(); }, [selectedId]); // eslint-disable-line react-hooks/exhaustive-deps
  // Cinema detail "Chỉ đường" lands with route=1 (user click there).
  const routeAsked = useRef(false);
  useEffect(() => {
    if (params.get('route') !== '1' || routeAsked.current || !listQ.data) return;
    const c = listQ.data.find((x) => x.id === selectedId);
    routeAsked.current = true; setParam('route', null, true);
    if (c) void directions(c);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const select = (id: number) => {
    setParam('cinemaId', String(id), true);
    requestAnimationFrame(() => document.querySelector(`[data-cinema-card="${id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  };
  const selected = list.find((c) => c.id === selectedId) ?? null;
  const mapCinemas: MapCinema[] = list.map((c) => ({ ...c, hasShowtimes: c.hasSchedule }));
  const hiddenNoCoords = list.filter((c) => !hasCoords(c)).length;

  const card = (c: CinemaSummary, compact = false) => (
    <CinemaCard key={c.id} c={c} selected={c.id === selectedId} nearest={c.id === nearestId} compact={compact}
      onSelect={() => select(c.id)} onDirections={() => directions(c)} routing={route?.cinemaId === c.id ? route : null} />
  );

  const geoBanner = geo.status !== 'idle' && geo.status !== 'ok' && geo.status !== 'locating' && (
    <div className="rounded-lg border border-warn/40 bg-warn/10 p-3 text-sm text-fg/90" role="alert" data-testid="geo-error">
      {GEO_MESSAGE[geo.status]}
      {(geo.status === 'timeout' || geo.status === 'unavailable') && (
        <button className="ml-2 font-semibold text-signal underline" onClick={() => requestUserLocation()}>Thử lại</button>
      )}
    </div>
  );

  const routePanel = route && (
    <div className="rounded-lg border border-signal/40 bg-ink-950/95 p-3 text-sm shadow-xl" role="status" data-testid="route-panel">
      {route.status === 'loading' && <p>Đang tìm tuyến đường…</p>}
      {route.status === 'ok' && route.route && (
        <p><b className="text-signal">{fmtKm(route.route.distanceKm)}</b> · khoảng <b>{fmtDuration(route.route.durationMin)}</b> đi ô tô
          <span className="block text-xs text-fg/60">Theo tuyến đường thực tế của {route.route.provider}. Thời gian ước tính, chưa tính kẹt xe.</span></p>
      )}
      {route.status === 'error' && <p className="text-warn">Không tìm được tuyến đường lúc này. Bạn có thể mở chỉ đường trên OpenStreetMap.</p>}
      <div className="mt-2 flex flex-wrap gap-3 text-xs">
        {(() => { const c = list.find((x) => x.id === route.cinemaId); return c && hasCoords(c) ? (
          <a className="font-semibold text-signal underline" target="_blank" rel="noopener noreferrer" href={osmDirectionsUrl({ lat: c.latitude, lng: c.longitude }, pos)}>Mở trên OpenStreetMap ↗</a>
        ) : null; })()}
        <button className="font-semibold text-fg/80 underline" onClick={clearRoute}>Xoá tuyến đường</button>
      </div>
    </div>
  );

  const toolbar = (
    <div className="space-y-3">
      <div className="flex gap-2">
        <label htmlFor="cinema-search" className="sr-only">Tìm rạp theo tên, địa chỉ</label>
        <input id="cinema-search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Tìm tên rạp, địa chỉ…" autoComplete="off"
          className="field h-11 min-w-0 flex-1" data-testid="finder-search" />
        <button className={`h-11 shrink-0 rounded-md px-3 text-sm font-semibold transition ${pos ? 'border border-signal text-signal' : 'btn-signal'}`}
          onClick={() => (pos ? clearUserLocation() : requestUserLocation())} disabled={geo.status === 'locating'} data-testid="locate-me"
          aria-label={pos ? 'Bỏ dùng vị trí của tôi' : 'Dùng vị trí của tôi để tìm rạp gần nhất'}>
          {geo.status === 'locating' ? 'Đang định vị…' : pos ? '✕ Vị trí của tôi' : '◎ Vị trí của tôi'}
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label className="sr-only" htmlFor="finder-city">Thành phố</label>
        <select id="finder-city" value={city} onChange={(e) => setParam('city', e.target.value || null)} className="field h-9 w-auto py-0">
          <option value="">Tất cả thành phố</option>
          {cities.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <label className="sr-only" htmlFor="finder-movie">Phim</label>
        <select id="finder-movie" value={movieId ?? ''} onChange={(e) => setParam('movieId', e.target.value || null)} className="field h-9 w-auto max-w-[200px] py-0">
          <option value="">Tất cả phim</option>
          {showingMovies.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
        </select>
        <label className="sr-only" htmlFor="finder-radius">Bán kính</label>
        <select id="finder-radius" value={radius} onChange={(e) => setParam('radius', e.target.value)} disabled={!pos}
          className="field h-9 w-auto py-0 disabled:opacity-50" title={pos ? 'Bán kính tìm kiếm' : 'Bật vị trí để lọc theo bán kính'}>
          {RADII.map((r) => <option key={r} value={r}>Trong {r} km</option>)}
        </select>
        <label className="flex items-center gap-1.5 whitespace-nowrap">
          <input type="checkbox" checked={onlyShowing} onChange={(e) => setParam('showtimes', e.target.checked ? '1' : null)} data-testid="only-showing" /> Có lịch chiếu
        </label>
      </div>
      {pos && <p className="text-xs text-fg/60">Đang sắp xếp theo khoảng cách đường chim bay từ vị trí của bạn (chỉ dùng trên trình duyệt này, không lưu lại).</p>}
      {geoBanner}
    </div>
  );

  const results = listQ.isLoading || (movieId != null && movieCinemas.isLoading) ? (
    <div className="space-y-3" role="status" aria-label="Đang tải danh sách rạp">
      {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-fg/[.07]" />)}
    </div>
  ) : listQ.error ? (
    <ErrorBox error={listQ.error} message="Không tải được danh sách rạp. Vui lòng thử lại." onRetry={() => listQ.refetch()} />
  ) : list.length === 0 ? (
    <div className="rounded-xl border border-dashed border-fg/20 p-6 text-center" data-testid="finder-empty">
      <p className="font-semibold">{pos ? `Không có rạp phù hợp trong bán kính ${radius} km.` : 'Không tìm thấy rạp phù hợp.'}</p>
      <div className="mt-3 flex flex-wrap justify-center gap-2 text-sm">
        {pos && radius < 50 && <button className="btn-signal h-9" onClick={() => setParam('radius', '50')}>Mở rộng 50 km</button>}
        <button className="btn-ghost h-9" onClick={() => { setText(''); setParams(new URLSearchParams(), { replace: false }); }}>Xoá bộ lọc</button>
      </div>
    </div>
  ) : (
    <ul className="space-y-3" aria-label="Danh sách rạp">
      {list.map((c) => <li key={c.id}>{card(c)}</li>)}
      {hiddenNoCoords > 0 && <li className="text-xs text-fg/50">{hiddenNoCoords} rạp chưa cập nhật vị trí nên không hiển thị trên bản đồ.</li>}
    </ul>
  );

  const mapEl = (cls: string) => (
    <LazyCinemaMap className={cls} cinemas={mapCinemas} selectedId={selectedId} onSelect={select} user={pos}
      route={route?.status === 'ok' ? route.route : null}
      renderPopup={!isDesktop ? undefined : (m) => {
        const c = list.find((x) => x.id === m.id)!;
        return (
          <div className="space-y-1 text-sm" data-testid="map-popup">
            <p className="font-semibold">{c.name}</p>
            <p className="text-xs text-fg/70">{c.address}</p>
            {c.distanceKm != null && <p className="text-xs">Cách bạn {fmtKm(c.distanceKm)} (đường chim bay)</p>}
            <p className={`text-xs font-semibold ${c.hasSchedule ? 'text-ok' : 'text-fg/55'}`}>{c.hasSchedule ? 'Có lịch chiếu' : 'Chưa có lịch chiếu'}</p>
            <Link to={`/cinemas/${c.id}`} className="mt-1 inline-block font-semibold text-signal underline">Xem lịch chiếu</Link>
          </div>
        );
      }} />
  );

  return (
    <div className="mx-auto max-w-[1400px] px-4 xl:px-6">
      <h1 className="display pb-3 pt-6 text-3xl sm:text-4xl">Tìm rạp chiếu phim</h1>

      {/* Desktop: list | map, both visible without page scroll. Only one layout is mounted (one map instance). */}
      {isDesktop ? <div className="grid gap-5 lg:h-[calc(100dvh-210px)] lg:min-h-[560px] lg:grid-cols-[minmax(380px,38%)_1fr]">
        <section className="flex min-h-0 flex-col" aria-label="Tìm kiếm và danh sách rạp">
          {toolbar}
          <p className="mb-2 mt-4 text-xs uppercase tracking-wide text-fg/50">{listQ.isSuccess ? `${list.length} rạp` : ' '}</p>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1" data-testid="finder-list">{results}</div>
        </section>
        <section className="relative min-h-0 overflow-hidden rounded-xl border border-fg/10" aria-label="Bản đồ">
          {mapEl('h-full w-full')}
          {routePanel && <div className="absolute inset-x-3 bottom-8 z-[500] mx-auto max-w-md">{routePanel}</div>}
        </section>
      </div> : (

      /* Mobile: toggle list / map, bottom sheet for the selected cinema */
      <div>
        {toolbar}
        <div className="my-3 grid grid-cols-2 rounded-lg border border-fg/15 p-1 text-sm font-semibold" role="tablist" aria-label="Chế độ xem">
          {(['list', 'map'] as const).map((v) => (
            <button key={v} role="tab" aria-selected={view === v} onClick={() => setParam('view', v === 'map' ? 'map' : null)}
              className={`h-9 rounded-md ${view === v ? 'bg-signal text-signal-ink' : 'text-fg/80'}`}>{v === 'list' ? 'Danh sách' : 'Bản đồ'}</button>
          ))}
        </div>
        {view === 'list' ? <div className="pb-6">{results}</div> : (
          <div className="relative -mx-4 h-[calc(100dvh-250px)] min-h-[420px]">
            {mapEl('h-full w-full')}
            <div className="absolute inset-x-3 bottom-3 z-[500] space-y-2">
              {routePanel}
              {selected && (
                <div className="max-h-[45%] rounded-xl bg-ink-950/95 shadow-2xl" data-testid="bottom-sheet">
                  <div className="mx-auto mb-1 mt-2 h-1 w-10 rounded-full bg-fg/30" aria-hidden="true" />
                  {card(selected, true)}
                </div>
              )}
            </div>
          </div>
        )}
      </div>)}
      <p className="mt-3 text-xs text-fg/45">
        Vị trí rạp CGV là vị trí mô phỏng đặt tại các địa điểm công cộng có thật; CGV không có cơ sở kinh doanh tại đó.
        Dữ liệu bản đồ © OpenStreetMap contributors. Khi bấm “Chỉ đường”, vị trí của bạn và của rạp được gửi tới {MAP_CONFIG.routingName} để tính tuyến đường.
      </p>
    </div>
  );
}

function CinemaCard({ c, selected, nearest, compact, onSelect, onDirections, routing }: {
  c: CinemaSummary; selected: boolean; nearest: boolean; compact?: boolean; onSelect: () => void; onDirections: () => void; routing: RouteState | null;
}) {
  const located = hasCoords(c);
  return (
    <article data-cinema-card={c.id} data-testid="finder-card" aria-current={selected || undefined}
      className={`rounded-xl border p-4 transition ${compact ? 'border-transparent' : selected ? 'border-signal bg-signal/10' : 'border-fg/12 bg-ink-900/70 hover:border-fg/35'}`}>
      <button className="block w-full text-left" onClick={onSelect}>
        <span className="flex items-start justify-between gap-2">
          <span className={`text-[16px] font-semibold ${selected ? 'text-signal' : ''}`}>{c.name}</span>
          {c.distanceKm != null && <span className="shrink-0 text-sm font-semibold text-fg" data-testid="card-distance">{fmtKm(c.distanceKm)}</span>}
        </span>
        <span className="mt-1 block text-sm text-fg/70">{c.address}</span>
      </button>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
        {nearest && <span className="rounded-full bg-signal px-2 py-0.5 text-signal-ink">Gần nhất</span>}
        <span className={`rounded-full border px-2 py-0.5 ${c.hasSchedule ? 'border-ok/40 bg-ok/10 text-ok' : 'border-fg/15 text-fg/55'}`}>
          {c.hasSchedule ? 'Có lịch chiếu' : 'Chưa có lịch chiếu'}
        </span>
        {!located && <span className="rounded-full border border-warn/40 px-2 py-0.5 text-warn">Chưa cập nhật vị trí</span>}
        {located && !c.locationVerified && <span className="rounded-full border border-warn/40 px-2 py-0.5 text-warn">Vị trí chưa xác minh</span>}
      </div>
      <div className="mt-3 flex gap-2">
        <Link to={`/cinemas/${c.id}`} className="btn-signal h-9 flex-1 text-sm">Xem lịch chiếu</Link>
        <button className="btn-ghost h-9 flex-1 text-sm disabled:opacity-40" onClick={onDirections} disabled={!located || routing?.status === 'loading'}
          title={located ? 'Gửi vị trí của bạn và của rạp tới dịch vụ chỉ đường' : 'Rạp chưa có vị trí'}>
          {routing?.status === 'loading' ? 'Đang tìm đường…' : 'Chỉ đường'}
        </button>
      </div>
    </article>
  );
}
