import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, ApiError, type CinemaSummary, type Movie, type MovieCinema } from '../api/client';
import { cinemaOverviewQuery } from '../components/CinemaSelector';
import { LazyCinemaMap, type MapCinema, type MapCommand } from '../components/map/LazyMap';
import { ErrorBox } from '../components/ui';
import {
  accuracyNote, clearUserLocation, fetchRoute, fmtDuration, fmtKm, GEO_MESSAGE, geoConfigQuery, hasCoords, osmDirectionsUrl,
  requestUserLocation, reversePlace, searchPlaces, setOrigin, setPicking, useUserLocation, type LatLng, type Origin, type Place,
  type Profile, type RouteResult,
} from '../lib/geo';

const RADII = [5, 10, 20, 50];
const FILTER_KEYS = ['search', 'city', 'radius', 'movieId', 'showtimes'];
const fold = (s: string | null | undefined) => (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
const DESKTOP = '(min-width: 1024px)';
function useIsDesktop() {
  return useSyncExternalStore((cb) => { const m = window.matchMedia(DESKTOP); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); },
    () => window.matchMedia(DESKTOP).matches, () => true);
}
const errText = (e: unknown, fallback: string) => (e instanceof ApiError ? e.message : fallback);

type RouteState = { cinemaId: number; profile: Profile['id']; status: 'loading' | 'ok' | 'empty' | 'error'; result?: RouteResult; active: number; error?: string };

/** Reverse-geocodes a point once (no repeat while panning) to show an approximate label. */
async function labelOrigin(o: Origin) {
  try {
    const r = await reversePlace(o);
    if (r.place) setOrigin({ ...o, label: r.place.label });
  } catch { /* coordinates still work for routing */ }
}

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
  const origin = geo.origin;
  const isDesktop = useIsDesktop();
  const geoCfg = useQuery(geoConfigQuery);
  const profiles = geoCfg.data?.profiles ?? [];

  const setParam = (k: string, v: string | null, replace = false) =>
    setParams((p) => { const n = new URLSearchParams(p); if (v == null || v === '') n.delete(k); else n.set(k, v); return n; }, { replace });
  const filtersActive = FILTER_KEYS.some((k) => params.has(k));

  // Search box: debounced into the URL (replace, so typing does not flood history).
  const [text, setText] = useState(search);
  useEffect(() => { setText(search); }, [search]);
  useEffect(() => {
    if (text === search) return;
    const t = setTimeout(() => setParam('search', text.trim() || null, true), 300);
    return () => clearTimeout(t);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  const resetFilters = () => { setText(''); setParams((p) => { const n = new URLSearchParams(p); FILTER_KEYS.forEach((k) => n.delete(k)); return n; }); };

  const all = useQuery(cinemaOverviewQuery);
  const cities = useMemo(() => [...new Set((all.data ?? []).map((c) => c.city))].sort(), [all.data]);
  const movies = useQuery({ queryKey: ['movies', 'all'], queryFn: ({ signal }) => api<Movie[]>('/api/movies', { signal }) });
  const showingMovies = (movies.data ?? []).filter((m) => m.status === 'NOW_SHOWING' || m.status === 'SPECIAL');

  // Without an origin: name/address/city search. With one: POST /nearby (coordinates in the body, never the URL).
  const listQ = useQuery({
    queryKey: origin
      ? ['cinemas', 'nearby', origin.lat.toFixed(4), origin.lng.toFixed(4), radius, movieId, onlyShowing, city]
      : ['cinemas', 'overview', search, city],
    queryFn: ({ signal }) => {
      if (!origin) {
        const q = new URLSearchParams(); if (search) q.set('search', search); if (city) q.set('city', city);
        return api<CinemaSummary[]>(`/api/cinemas/overview?${q}`, { signal });
      }
      return api<CinemaSummary[]>('/api/cinemas/nearby', { method: 'POST', signal, json: {
        lat: origin.lat, lng: origin.lng, radiusKm: radius, limit: 50, movieId, hasShowtimes: onlyShowing || null, city: city || null } });
    },
  });
  const movieCinemas = useQuery({
    queryKey: ['movie-cinemas', movieId],
    queryFn: ({ signal }) => api<MovieCinema[]>(`/api/movies/${movieId}/available-cinemas`, { signal }),
    enabled: movieId != null,
  });

  const list = useMemo(() => {
    let l = listQ.data ?? [];
    if (origin && search) { const q = fold(search).split(/\s+/); l = l.filter((c) => q.every((t) => fold(`${c.name} ${c.address} ${c.ward} ${c.city}`).includes(t))); }
    if (!origin && onlyShowing) l = l.filter((c) => c.hasSchedule);
    if (movieId != null && movieCinemas.data) { const ok = new Set(movieCinemas.data.map((m) => m.cinemaId)); l = l.filter((c) => ok.has(c.id)); }
    return l;
  }, [listQ.data, origin, search, onlyShowing, movieId, movieCinemas.data]);
  const nearestId = origin ? list.find((c) => c.distanceKm != null)?.id : undefined;

  // Header "Tìm rạp gần tôi" (a user click) lands here with near=1: ask once, then drop the flag.
  const asked = useRef(false);
  useEffect(() => {
    if (params.get('near') === '1' && !asked.current) {
      asked.current = true; setParam('near', null, true);
      void requestUserLocation().then((o) => o && labelOrigin(o));
    }
  }); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------------- directions
  const [route, setRoute] = useState<RouteState | null>(null);
  const routeAbort = useRef<AbortController | null>(null);
  const [needOrigin, setNeedOrigin] = useState<number | null>(null); // cinema waiting for a start point
  const defaultProfile = (profiles.find((p) => p.supported)?.id ?? 'car') as Profile['id'];
  const runRoute = async (cinemaId: number, profile: Profile['id'], from: LatLng) => {
    routeAbort.current?.abort();
    const ctl = new AbortController(); routeAbort.current = ctl;
    setRoute({ cinemaId, profile, status: 'loading', active: 0 });
    try {
      const r = await fetchRoute(from, cinemaId, profile, ctl.signal);
      if (!ctl.signal.aborted) setRoute({ cinemaId, profile, status: r.routes.length ? 'ok' : 'empty', result: r, active: 0 });
    } catch (e) {
      if (!ctl.signal.aborted) setRoute({ cinemaId, profile, status: 'error', active: 0, error: errText(e, 'Không tìm được tuyến đường lúc này.') });
    }
  };
  const directions = (c: CinemaSummary, profile = route?.profile ?? defaultProfile) => {
    if (!hasCoords(c)) return;
    setParam('cinemaId', String(c.id), true);
    if (!origin) { setNeedOrigin(c.id); setRoute(null); setSheetOpen(true); return; } // ask for a start point (GPS, address or map)
    void runRoute(c.id, profile, origin);
  };
  const clearRoute = () => { routeAbort.current?.abort(); setRoute(null); setNeedOrigin(null); };
  useEffect(() => { if (route && route.cinemaId !== selectedId) clearRoute(); }, [selectedId]); // eslint-disable-line react-hooks/exhaustive-deps
  // Once a start point exists, finish a pending "Chỉ đường"; re-route when the start point changes.
  useEffect(() => {
    if (!origin) return;
    if (needOrigin != null) { const id = needOrigin; setNeedOrigin(null); void runRoute(id, defaultProfile, origin); }
    else if (route) void runRoute(route.cinemaId, route.profile, origin);
  }, [origin?.lat, origin?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  // Cinema detail "Chỉ đường" lands with route=1 (user click there).
  const routeAsked = useRef(false);
  useEffect(() => {
    if (params.get('route') !== '1' || routeAsked.current || !listQ.data) return;
    routeAsked.current = true; setParam('route', null, true);
    const c = listQ.data.find((x) => x.id === selectedId);
    if (c) directions(c);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const [command, setCommand] = useState<MapCommand>(null);
  const [sheetOpen, setSheetOpen] = useState(false); // collapsed until the user picks a cinema: the map stays usable
  const select = (id: number) => {
    setParam('cinemaId', String(id), true);
    setSheetOpen(true);
    requestAnimationFrame(() => document.querySelector(`[data-cinema-card="${id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  };
  const selected = list.find((c) => c.id === selectedId) ?? null;
  const mapCinemas: MapCinema[] = useMemo(() => list.map((c) => ({ ...c, hasShowtimes: c.hasSchedule })), [list]);
  const hiddenNoCoords = list.filter((c) => !hasCoords(c)).length;
  const onPick = (p: LatLng) => { const o: Origin = { ...p, source: 'map' }; setOrigin(o); void labelOrigin(o); };

  const card = (c: CinemaSummary, compact = false) => (
    <CinemaCard key={c.id} c={c} selected={c.id === selectedId} nearest={c.id === nearestId} compact={compact}
      onSelect={() => select(c.id)} onDirections={() => directions(c)} routing={route?.cinemaId === c.id ? route : null} />
  );

  const originPanel = <OriginPanel needFor={needOrigin != null ? list.find((c) => c.id === needOrigin)?.name : undefined} />;
  const routePanel = route && (
    <RoutePanel route={route} profiles={profiles} notice={geoCfg.data?.routingNotice} origin={origin}
      cinema={list.find((c) => c.id === route.cinemaId) ?? null}
      onProfile={(p) => origin && runRoute(route.cinemaId, p, origin)} onRetry={() => origin && runRoute(route.cinemaId, route.profile, origin)}
      onAlt={(i) => setRoute({ ...route, active: i })} onClear={clearRoute} />
  );

  const toolbar = (
    <div className="space-y-2.5">
      <div className="flex gap-2">
        <label htmlFor="cinema-search" className="sr-only">Tìm rạp theo tên, địa chỉ</label>
        <input id="cinema-search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Tìm tên rạp, địa chỉ…" autoComplete="off"
          className="field h-11 min-w-0 flex-1" data-testid="finder-search" />
        <button className={`h-11 shrink-0 rounded-md px-3 text-sm font-semibold transition ${origin?.source === 'gps' ? 'border border-signal text-signal' : 'btn-signal'}`}
          onClick={() => (origin?.source === 'gps' ? clearUserLocation() : requestUserLocation().then((o) => o && labelOrigin(o)))}
          disabled={geo.status === 'locating'} data-testid="locate-me"
          title={origin?.source === 'gps' ? 'Bỏ dùng vị trí GPS' : 'Dùng vị trí GPS của tôi để tìm rạp gần nhất'}>
          {geo.status === 'locating' ? 'Đang định vị…' : origin?.source === 'gps' ? '✕ Vị trí của tôi' : '◎ Vị trí của tôi'}
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label className="sr-only" htmlFor="finder-city">Thành phố</label>
        <select id="finder-city" value={city} onChange={(e) => setParam('city', e.target.value || null)} className="field h-10 w-auto py-0">
          <option value="">Tất cả thành phố</option>
          {cities.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <label className="sr-only" htmlFor="finder-movie">Phim</label>
        <select id="finder-movie" value={movieId ?? ''} onChange={(e) => setParam('movieId', e.target.value || null)} className="field h-10 w-auto max-w-[190px] py-0">
          <option value="">Tất cả phim</option>
          {showingMovies.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
        </select>
        <label className="sr-only" htmlFor="finder-radius">Bán kính</label>
        <select id="finder-radius" value={radius} onChange={(e) => setParam('radius', e.target.value)} disabled={!origin}
          className="field h-10 w-auto py-0 disabled:opacity-50" title={origin ? 'Bán kính tìm kiếm' : 'Chọn điểm xuất phát để lọc theo bán kính'}>
          {RADII.map((r) => <option key={r} value={r}>Trong {r} km</option>)}
        </select>
        <label className="flex h-10 items-center gap-1.5 whitespace-nowrap">
          <input type="checkbox" checked={onlyShowing} onChange={(e) => setParam('showtimes', e.target.checked ? '1' : null)} data-testid="only-showing" className="h-4 w-4" /> Có lịch chiếu
        </label>
      </div>
      {geo.status !== 'idle' && geo.status !== 'ok' && geo.status !== 'locating' && (
        <div className="rounded-lg border border-warn/40 bg-warn/10 p-3 text-sm text-white/90" role="alert" data-testid="geo-error">
          {GEO_MESSAGE[geo.status]}
          {(geo.status === 'timeout' || geo.status === 'unavailable') && (
            <button className="ml-2 font-semibold text-signal underline" onClick={() => requestUserLocation().then((o) => o && labelOrigin(o))}>Thử lại</button>
          )}
        </div>
      )}
    </div>
  );

  const results = listQ.isLoading || (movieId != null && movieCinemas.isLoading) ? (
    <div className="space-y-3" role="status" aria-label="Đang tải danh sách rạp">
      {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-white/[.07]" />)}
    </div>
  ) : listQ.error ? (
    <ErrorBox error={listQ.error} message="Không tải được danh sách rạp. Vui lòng thử lại." onRetry={() => listQ.refetch()} />
  ) : list.length === 0 ? (
    <div className="rounded-xl border border-dashed border-white/20 p-6 text-center" data-testid="finder-empty">
      <p className="font-semibold">{origin ? `Không có rạp phù hợp trong bán kính ${radius} km.` : 'Không tìm thấy rạp phù hợp.'}</p>
      <div className="mt-3 flex flex-wrap justify-center gap-2 text-sm">
        {origin && radius < 50 && <button className="btn-signal h-10" onClick={() => setParam('radius', '50')}>Mở rộng 50 km</button>}
        <button className="btn-ghost h-10" onClick={resetFilters}>Xoá bộ lọc</button>
      </div>
    </div>
  ) : (
    <ul className="space-y-3" aria-label="Danh sách rạp">
      {list.map((c) => <li key={c.id}>{card(c)}</li>)}
      {hiddenNoCoords > 0 && <li className="text-xs text-white/50">{hiddenNoCoords} rạp chưa cập nhật vị trí nên không hiển thị trên bản đồ.</li>}
    </ul>
  );

  const countBar = (
    <div className="mb-2 mt-3 flex items-center justify-between text-xs text-white/60">
      <span className="uppercase tracking-wide" data-testid="finder-count">{listQ.isSuccess ? `${list.length} rạp phù hợp` : ' '}</span>
      {filtersActive && <button className="font-semibold text-signal underline underline-offset-4" onClick={resetFilters} data-testid="reset-filters">Đặt lại bộ lọc</button>}
    </div>
  );

  const mapControls = (
    <div className="absolute right-3 top-3 z-[500] flex flex-col items-end gap-2">
      <button className="h-10 rounded-md bg-ink-950/90 px-3 text-xs font-semibold shadow-lg hover:text-signal" onClick={() => setCommand({ kind: 'all', n: Date.now() })}
        data-testid="fit-all">Xem tất cả rạp</button>
      {origin && <button className="h-10 rounded-md bg-ink-950/90 px-3 text-xs font-semibold shadow-lg hover:text-signal"
        onClick={() => setCommand({ kind: 'origin', n: Date.now(), to: origin })} data-testid="to-origin">Về điểm xuất phát</button>}
    </div>
  );

  const mapEl = (cls: string, withPopup: boolean) => (
    <LazyCinemaMap className={cls} cinemas={mapCinemas} selectedId={selectedId} onSelect={select} origin={origin}
      routes={route?.status === 'ok' ? route.result!.routes : null} activeRoute={route?.active ?? 0}
      onRouteSelect={(i) => route && setRoute({ ...route, active: i })}
      picking={geo.picking} onPick={onPick} command={command} overlay={mapControls} bottomInset={withPopup ? 0 : 90}
      renderPopup={withPopup ? (m) => {
        const c = list.find((x) => x.id === m.id)!;
        return (
          <div className="space-y-1 text-sm" data-testid="map-popup">
            <p className="font-semibold">{c.name}</p>
            <p className="text-xs text-white/70">{c.address}</p>
            {c.distanceKm != null && <p className="text-xs">Cách điểm xuất phát {fmtKm(c.distanceKm)} (đường chim bay)</p>}
            <p className={`text-xs font-semibold ${c.hasSchedule ? 'text-ok' : 'text-white/55'}`}>
              {c.hasSchedule ? `Có lịch chiếu · ${c.movieCount ?? 0} phim` : 'Chưa có lịch chiếu'}
            </p>
            <Link to={`/cinemas/${c.id}`} className="mt-1 inline-block font-semibold underline">Xem lịch chiếu</Link>
          </div>
        );
      } : undefined} />
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 xl:px-6">
      <h1 className="display pb-3 pt-5 text-3xl sm:text-4xl">Tìm rạp chiếu phim</h1>

      {isDesktop ? (
        /* Desktop: list | sticky map, both in view without page scroll. One layout and one map are mounted. */
        <div className="grid h-[calc(100dvh-200px)] min-h-[480px] grid-cols-[minmax(400px,38%)_1fr] gap-5">
          <section className="flex min-h-0 flex-col overflow-y-auto overscroll-contain pr-1" aria-label="Tìm kiếm và danh sách rạp" data-testid="finder-side">
            <div className="sticky top-0 z-10 bg-ink-950 pb-2">{toolbar}</div>
            {originPanel}
            {countBar}
            <div data-testid="finder-list">{results}</div>
          </section>
          <section className="relative min-h-0 overflow-hidden rounded-xl border border-white/10" aria-label="Bản đồ">
            {mapEl('h-full w-full', true)}
            {routePanel && <div className="absolute bottom-8 left-3 z-[500] max-h-[70%] w-[min(440px,calc(100%-24px))] overflow-y-auto">{routePanel}</div>}
          </section>
        </div>
      ) : (
        /* Mobile: list / full-height map, collapsible bottom sheet (no popup on top of it). */
        <div>
          <div className="mb-3 grid grid-cols-2 rounded-lg border border-white/15 p-1 text-sm font-semibold" role="tablist" aria-label="Chế độ xem">
            {(['list', 'map'] as const).map((v) => (
              <button key={v} role="tab" aria-selected={view === v} onClick={() => setParam('view', v === 'map' ? 'map' : null)}
                className={`h-11 rounded-md ${view === v ? 'bg-signal text-signal-ink' : 'text-white/80'}`}>{v === 'list' ? 'Danh sách' : 'Bản đồ'}</button>
            ))}
          </div>
          {view === 'list' ? <div className="space-y-3 pb-6">{toolbar}{originPanel}{countBar}<div data-testid="finder-list">{results}</div></div> : (
            <div className="relative -mx-4 h-[calc(100dvh-180px)] min-h-[460px]">
              {mapEl('h-full w-full', false)}
              <div className="absolute inset-x-2 bottom-12 z-[600]">
                <div className="max-h-[42vh] overflow-y-auto rounded-xl bg-ink-950/95 shadow-2xl" data-testid="bottom-sheet" data-open={sheetOpen}>
                  <button className="flex h-8 w-full items-center justify-center" onClick={() => setSheetOpen(!sheetOpen)}
                    aria-expanded={sheetOpen} aria-label={sheetOpen ? 'Thu gọn' : 'Mở rộng'} data-testid="sheet-toggle">
                    <span className="h-1.5 w-12 rounded-full bg-white/40" aria-hidden="true" />
                  </button>
                  {sheetOpen ? (
                    <div className="space-y-3 px-3 pb-3">
                      {routePanel}
                      {selected ? card(selected, true) : <p className="px-1 text-sm text-white/70">Chạm vào một rạp trên bản đồ để xem thông tin.</p>}
                      {!route && originPanel}
                    </div>
                  ) : (
                    <p className="truncate px-4 pb-3 text-sm font-semibold">
                      {selected ? <>{selected.name}{selected.distanceKm != null && ` · ${fmtKm(selected.distanceKm)}`}</> : <span className="font-normal text-white/70">Chạm rạp trên bản đồ, hoặc mở để chọn điểm xuất phát</span>}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      <p className="mt-3 text-xs text-white/45">
        Vị trí rạp CINESTAR là vị trí mô phỏng đặt tại các địa điểm công cộng có thật; CINESTAR không có cơ sở kinh doanh tại đó.
        Dữ liệu bản đồ © OpenStreetMap contributors. Địa chỉ và tuyến đường do máy chủ CINESTAR hỏi giúp dịch vụ bản đồ
        ({geoCfg.data?.geocodingProvider ?? 'geocoding'}, {geoCfg.data?.routingProvider ?? 'routing'}); vị trí của bạn không được lưu.
      </p>
    </div>
  );
}

// ------------------------------------------------------------------ start point

function OriginPanel({ needFor }: { needFor?: string }) {
  const geo = useUserLocation();
  const o = geo.origin;
  const [q, setQ] = useState('');
  const [state, setState] = useState<{ status: 'idle' | 'loading' | 'ok' | 'error'; places: Place[]; error?: string }>({ status: 'idle', places: [] });
  const ctl = useRef<AbortController | null>(null);
  const note = accuracyNote(o);
  const search = async (e?: FormEvent) => {
    e?.preventDefault();
    const text = q.trim();
    if (text.length < 2) return;
    ctl.current?.abort();
    const c = new AbortController(); ctl.current = c;
    setState({ status: 'loading', places: [] });
    try {
      const places = await searchPlaces(text, o, c.signal);
      if (!c.signal.aborted) setState({ status: 'ok', places });
    } catch (err) {
      if (!c.signal.aborted) setState({ status: 'error', places: [], error: errText(err, 'Không tìm được địa chỉ lúc này.') });
    }
  };
  const choose = (p: Place) => { setOrigin({ lat: p.lat, lng: p.lng, source: 'address', label: p.label }); setState({ status: 'idle', places: [] }); setQ(''); };

  return (
    <section className={`rounded-xl border p-3 ${needFor ? 'border-signal bg-signal/5' : 'border-white/12 bg-ink-900/60'}`} aria-label="Điểm xuất phát" data-testid="origin-panel">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 text-sm">
          <p className="font-semibold">{needFor ? `Chọn điểm xuất phát để chỉ đường tới ${needFor}` : 'Điểm xuất phát'}</p>
          {o ? (
            <p className="mt-0.5 text-white/75" data-testid="origin-label">
              {o.source === 'gps' ? 'Vị trí GPS' : o.source === 'map' ? 'Điểm chọn trên bản đồ' : 'Địa chỉ đã chọn'}
              {': '}{o.label ? <span>{o.label}{o.source !== 'address' && ' (gần đúng)'}</span> : `${o.lat.toFixed(5)}, ${o.lng.toFixed(5)}`}
            </p>
          ) : <p className="mt-0.5 text-white/60">Chưa chọn. Dùng GPS, nhập địa chỉ hoặc chọn trên bản đồ.</p>}
          {note && <p className={`mt-1 text-xs ${note.level === 'low' ? 'text-warn' : 'text-white/60'}`} data-testid="accuracy-note">{note.text}</p>}
        </div>
        {o && <button className="shrink-0 text-xs font-semibold text-white/70 underline" onClick={clearUserLocation} data-testid="origin-clear">Xoá</button>}
      </div>
      <form className="mt-2 flex flex-wrap gap-2" onSubmit={search} role="search">
        <label htmlFor="origin-search" className="sr-only">Nhập địa chỉ xuất phát</label>
        <input id="origin-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nhập địa chỉ, VD: Đại học FPT" className="field h-10 min-w-[160px] flex-1"
          maxLength={120} autoComplete="off" data-testid="origin-search" />
        <button className="btn-ghost h-10 shrink-0 px-3 text-sm" disabled={q.trim().length < 2 || state.status === 'loading'} data-testid="origin-submit">
          {state.status === 'loading' ? 'Đang tìm…' : 'Tìm'}
        </button>
        <button type="button" onClick={() => setPicking(!geo.picking)} aria-pressed={geo.picking} data-testid="pick-on-map"
          className={`h-10 shrink-0 rounded-md border px-3 text-sm font-semibold ${geo.picking ? 'border-signal bg-signal text-signal-ink' : 'border-white/25'}`}>
          {geo.picking ? 'Huỷ chọn' : 'Chọn trên bản đồ'}
        </button>
      </form>
      {state.status === 'error' && <p className="mt-2 text-sm text-warn" role="alert" data-testid="origin-error">{state.error}</p>}
      {state.status === 'ok' && state.places.length === 0 && <p className="mt-2 text-sm text-white/70" data-testid="origin-empty">Không tìm thấy địa chỉ phù hợp. Hãy thử tên đường, phường hoặc địa danh khác.</p>}
      {state.places.length > 0 && (
        <ul className="mt-2 divide-y divide-white/10 overflow-hidden rounded-lg border border-white/10" aria-label="Kết quả địa chỉ" data-testid="origin-results">
          {state.places.map((p) => (
            <li key={`${p.osmRef ?? p.label}-${p.lat}`}>
              <button className="w-full px-3 py-2 text-left text-sm hover:bg-white/10 focus-visible:bg-white/10" onClick={() => choose(p)}>
                <span className="font-semibold">{p.name}</span>
                {p.kind && <span className="ml-2 rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase text-white/60">{p.kind}</span>}
                {p.detail && <span className="block text-xs text-white/60">{p.detail}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ route details

function RoutePanel({ route, profiles, notice, origin, cinema, onProfile, onRetry, onAlt, onClear }: {
  route: RouteState; profiles: Profile[]; notice?: string; origin: Origin | null; cinema: CinemaSummary | null;
  onProfile: (p: Profile['id']) => void; onRetry: () => void; onAlt: (i: number) => void; onClear: () => void;
}) {
  const [showSteps, setShowSteps] = useState(false);
  const r = route.result;
  const main = r?.routes[route.active];
  const external = cinema && hasCoords(cinema) ? osmDirectionsUrl({ lat: cinema.latitude, lng: cinema.longitude }, origin, route.profile) : null;
  const unsupported = profiles.filter((p) => !p.supported);
  return (
    <section className="rounded-xl border border-signal/40 bg-ink-950/95 p-3 text-sm shadow-xl" aria-label="Chỉ đường" data-testid="route-panel" aria-live="polite">
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Phương tiện">
        {profiles.map((p) => (
          <button key={p.id} role="radio" aria-checked={route.profile === p.id} disabled={!p.supported || route.status === 'loading'}
            title={p.reason ?? undefined} data-testid={`profile-${p.id}`} onClick={() => onProfile(p.id)}
            className={`h-9 rounded-full border px-3 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40
              ${route.profile === p.id ? 'border-signal bg-signal text-signal-ink' : 'border-white/25'}`}>{p.label}</button>
        ))}
      </div>
      {unsupported.length > 0 && <p className="mt-1.5 text-[11px] text-white/55" data-testid="profile-notes">{unsupported.map((p) => `${p.label}: ${p.reason}`).join(' ')}</p>}
      <dl className="mt-2 grid grid-cols-[40px_1fr] gap-y-0.5 text-xs">
        <dt className="text-white/55">Từ</dt><dd className="truncate">{origin?.label ?? (origin ? `${origin.lat.toFixed(5)}, ${origin.lng.toFixed(5)}` : '—')}</dd>
        <dt className="text-white/55">Đến</dt><dd className="truncate">{cinema?.name}{cinema ? ` · ${cinema.address}` : ''}</dd>
      </dl>
      <div className="mt-2">
        {route.status === 'loading' && <p>Đang tìm tuyến đường…</p>}
        {route.status === 'error' && <p className="text-warn" data-testid="route-error">{route.error} Bạn có thể thử lại hoặc mở chỉ đường trên OpenStreetMap.</p>}
        {route.status === 'empty' && <p className="text-warn">Không tìm thấy tuyến đường cho phương tiện này.</p>}
        {route.status === 'ok' && main && r && (
          <>
            <p className="text-base"><b className="text-signal">{fmtKm(main.distanceKm)}</b> · khoảng <b>{fmtDuration(main.durationMin)}</b>
              <span className="text-xs text-white/60"> ({profiles.find((p) => p.id === route.profile)?.label ?? route.profile})</span></p>
            <p className="text-[11px] text-white/55">Khoảng cách đường chim bay: {fmtKm(r.straightLineKm)}. {notice}</p>
            {r.routes.length > 1 && (
              <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Tuyến thay thế">
                {r.routes.map((x, i) => (
                  <button key={i} onClick={() => onAlt(i)} aria-pressed={route.active === i} data-testid="route-alt"
                    className={`h-8 rounded-md border px-2 text-xs ${route.active === i ? 'border-signal text-signal' : 'border-white/20 text-white/75'}`}>
                    {i === 0 ? 'Tuyến chính' : `Tuyến ${i + 1}`}: {fmtKm(x.distanceKm)}, {fmtDuration(x.durationMin)}
                  </button>
                ))}
              </div>
            )}
            {main.steps.length > 0 && (
              <div className="mt-2">
                <button className="text-xs font-semibold text-signal underline" aria-expanded={showSteps} onClick={() => setShowSteps(!showSteps)} data-testid="steps-toggle">
                  {showSteps ? 'Ẩn' : 'Xem'} hướng dẫn ({main.steps.length} bước)
                </button>
                {showSteps && (
                  <ol className="mt-1 max-h-48 list-decimal space-y-1 overflow-y-auto pl-5 text-xs text-white/85" data-testid="route-steps">
                    {main.steps.map((s, i) => <li key={i}>{s.instruction}{s.distanceM > 0 && <span className="text-white/50"> · {fmtKm(s.distanceM / 1000)}</span>}</li>)}
                  </ol>
                )}
              </div>
            )}
            <p className="mt-1 text-[11px] text-white/45">Tuyến đường: {r.provider.toUpperCase()} · dữ liệu © OpenStreetMap contributors.</p>
          </>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-xs">
        <button className="font-semibold text-signal underline" onClick={onRetry} disabled={route.status === 'loading'} data-testid="route-retry">Tìm lại</button>
        {external && <a className="font-semibold text-signal underline" target="_blank" rel="noopener noreferrer" href={external}>Mở trên OpenStreetMap ↗</a>}
        <button className="font-semibold text-white/80 underline" onClick={onClear}>Xoá tuyến đường</button>
      </div>
    </section>
  );
}

// ------------------------------------------------------------------ card

function CinemaCard({ c, selected, nearest, compact, onSelect, onDirections, routing }: {
  c: CinemaSummary; selected: boolean; nearest: boolean; compact?: boolean; onSelect: () => void; onDirections: () => void; routing: RouteState | null;
}) {
  const located = hasCoords(c);
  return (
    <article data-cinema-card={c.id} data-testid="finder-card" aria-current={selected || undefined}
      className={`rounded-xl border transition ${compact ? 'border-transparent p-1' : selected ? 'border-signal bg-[#3b2b8f]/45 p-4' : 'border-white/12 bg-ink-900/70 p-4 hover:border-white/35'}`}>
      <button className="block w-full text-left" onClick={onSelect}>
        <span className="flex items-start justify-between gap-2">
          <span className={`text-[16px] font-semibold ${selected ? 'text-signal' : ''}`}>{c.name}</span>
          {c.distanceKm != null && <span className="shrink-0 text-sm font-semibold" data-testid="card-distance" title="Khoảng cách đường chim bay">{fmtKm(c.distanceKm)}</span>}
        </span>
        <span className="mt-1 block text-sm text-white/70">{c.address}</span>
      </button>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
        {nearest && <span className="rounded-full bg-signal px-2 py-0.5 text-signal-ink">Gần nhất</span>}
        <span className="rounded-full border border-ok/40 px-2 py-0.5 text-ok">Đang hoạt động</span>
        <span className={`rounded-full border px-2 py-0.5 ${c.hasSchedule ? 'border-ok/40 bg-ok/10 text-ok' : 'border-white/15 text-white/55'}`}>
          {c.hasSchedule ? `Có lịch chiếu · ${c.movieCount ?? 0} phim` : 'Chưa có lịch chiếu'}
        </span>
        {!located && <span className="rounded-full border border-warn/40 px-2 py-0.5 text-warn">Chưa cập nhật vị trí</span>}
        {located && !c.locationVerified && <span className="rounded-full border border-warn/40 px-2 py-0.5 text-warn">Vị trí chưa xác minh</span>}
      </div>
      <div className="mt-3 flex gap-2">
        <Link to={`/cinemas/${c.id}`} className="btn-signal h-10 flex-1 text-sm">Xem lịch chiếu</Link>
        <button className="btn-ghost h-10 flex-1 text-sm disabled:opacity-40" onClick={onDirections} disabled={!located || routing?.status === 'loading'}
          title={located ? 'Chỉ đường từ điểm xuất phát của bạn' : 'Rạp chưa có vị trí'}>
          {routing?.status === 'loading' ? 'Đang tìm đường…' : 'Chỉ đường'}
        </button>
      </div>
    </article>
  );
}
