import { lazy, Suspense, useState, type FormEvent, type ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError, type Booking, type Cinema, type Concession, type Movie, type SeatType, type Showtime } from '../../api/client';
import { Empty, ErrorBox, FieldError, Loading, StatusBadge } from '../../components/ui';
import { dateTime, localDay, SEAT_LABEL, STATUS_LABEL, vnd } from '../../lib/format';

const NAV: [string, string][] = [
  ['/admin', 'Tổng quan'], ['/admin/movies', 'Phim'], ['/admin/cinemas', 'Rạp'], ['/admin/halls', 'Phòng & ghế'],
  ['/admin/showtimes', 'Suất chiếu'], ['/admin/pricing', 'Giá vé'], ['/admin/concessions', 'Bắp nước'], ['/admin/bookings', 'Đơn đặt vé'], ['/admin/reconciliation', 'Đối soát'], ['/admin/analytics', 'Báo cáo'],
  ['/admin/payments', 'Thanh toán'], ['/admin/tickets', 'Vé'], ['/admin/promotions', 'Ưu đãi'], ['/admin/vouchers', 'Voucher'],
  ['/admin/users', 'Người dùng & hạng'], ['/admin/reports', 'Báo cáo'], ['/admin/audit', 'Nhật ký'],
];

export function AdminLayout() {
  return (
    <div className="mx-auto grid max-w-[1400px] gap-6 px-4 py-8 lg:grid-cols-[200px_1fr]">
      <nav aria-label="Quản trị" tabIndex={0} className="flex min-w-0 gap-1 overflow-x-auto lg:flex-col">
        <p className="hidden px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-mute lg:block">Quản trị</p>
        {NAV.map(([to, l]) => (
          <NavLink key={to} to={to} end={to === '/admin'}
            className={({ isActive }) => `shrink-0 rounded-md px-3 py-2 text-sm ${isActive ? 'bg-signal text-signal-ink' : 'text-fg/80 hover:bg-ink-800'}`}>{l}</NavLink>
        ))}
      </nav>
      <div className="min-w-0"><Outlet /></div>
    </div>
  );
}

function H({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold">{children}</h1>{action}</div>;
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return <div className="card p-4"><p className="text-xs uppercase tracking-wide text-mute">{label}</p><p className="mt-1 text-2xl font-bold">{value}</p></div>;
}

interface Stats {
  totalMovies: number; activeCinemas: number; todayShowtimes: number; confirmedBookings: number; simulatedRevenue: number; ticketsRedeemed: number;
  revenueByDay: { day: string; revenue: number; bookings: number }[];
  occupancy: { showtimeId: number; movieTitle: string; hallName: string; startsAt: string; capacity: number; sold: number }[];
  recentActivity: { id: number; actor: string; action: string; entity: string; entityId: number | null; details: string | null; at: string }[];
}

export function AdminDashboard() {
  const q = useQuery({ queryKey: ['admin-stats'], queryFn: () => api<Stats>('/api/admin/stats'), refetchInterval: 30_000 });
  if (q.isLoading) return <Loading />;
  if (q.error) return <ErrorBox error={q.error} onRetry={() => q.refetch()} />;
  const s = q.data!;
  const maxRev = Math.max(1, ...s.revenueByDay.map((d) => d.revenue));
  return (
    <div>
      <H>Tổng quan</H>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Phim" value={s.totalMovies} /><Stat label="Rạp hoạt động" value={s.activeCinemas} />
        <Stat label="Suất hôm nay" value={s.todayShowtimes} /><Stat label="Đơn đã xác nhận" value={s.confirmedBookings} />
        <Stat label="Doanh thu mô phỏng" value={<span className="text-signal">{vnd(s.simulatedRevenue)}</span>} /><Stat label="Vé đã soát" value={s.ticketsRedeemed} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="card p-5">
          <h2 className="font-semibold">Doanh thu mô phỏng 7 ngày</h2>
          <div className="mt-4 flex h-48 items-end gap-3" role="img" aria-label="Biểu đồ doanh thu theo ngày">
            {s.revenueByDay.map((d) => (
              <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[10px] text-mute">{d.revenue ? Math.round(d.revenue / 1000) + 'k' : ''}</span>
                <div className="w-full max-w-10 rounded-t bg-gradient-to-t from-violet to-indigo" style={{ height: `${Math.max(2, (d.revenue / maxRev) * 150)}px` }} title={`${d.day}: ${vnd(d.revenue)} (${d.bookings} đơn)`} />
                <span className="text-[11px] text-mute">{d.day.slice(5)}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="card p-5">
          <h2 className="font-semibold">Lấp đầy các suất sắp tới</h2>
          {s.occupancy.length === 0 ? <p className="mt-3 text-sm text-mute">Không có suất sắp tới.</p> : (
            <ul className="mt-3 space-y-2.5 text-sm">
              {s.occupancy.map((o) => {
                const pct = o.capacity ? Math.round((o.sold / o.capacity) * 100) : 0;
                return (
                  <li key={o.showtimeId}>
                    <div className="flex justify-between gap-2"><span className="truncate">{o.movieTitle} · {o.hallName} · {dateTime(o.startsAt)}</span><span className="shrink-0 text-mute">{o.sold}/{o.capacity}</span></div>
                    <div className="mt-1 h-1.5 rounded bg-ink-700"><div className="h-full rounded bg-signal" style={{ width: `${pct}%` }} /></div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
      <section tabIndex={0} className="card mt-6 overflow-x-auto p-5">
        <h2 className="font-semibold">Hoạt động gần đây (audit log)</h2>
        <table className="mt-3 w-full min-w-[600px] text-sm">
          <thead className="text-left text-mute"><tr><th className="py-2">Thời gian</th><th>Người thực hiện</th><th>Hành động</th><th>Chi tiết</th></tr></thead>
          <tbody>{s.recentActivity.map((a) => (
            <tr key={a.id} className="border-t border-fg/10"><td className="py-2">{dateTime(a.at)}</td><td>{a.actor}</td><td className="font-mono text-xs">{a.action}</td><td className="max-w-xs truncate text-mute">{a.entity} #{a.entityId} {a.details}</td></tr>
          ))}</tbody>
        </table>
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ generic form helpers

function useAdminSave<T>(key: unknown[], fn: (body: T) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries({ queryKey: key }) });
}

function Field({ label, name, err, children }: { label: string; name: string; err?: ApiError | null; children: ReactNode }) {
  return <div><label className="label" htmlFor={`f-${name}`}>{label}</label>{children}<FieldError msg={err?.fields?.[name]} /></div>;
}

function asApiErr(e: unknown) { return e instanceof ApiError ? e : null; }

// ------------------------------------------------------------------ movies

const emptyMovie: Partial<Movie> = { title: '', durationMinutes: 100, ageRating: 'T13', format: '2D', posterHue: 260, status: 'NOW_SHOWING' };

export function AdminMovies() {
  const q = useQuery({ queryKey: ['admin-movies'], queryFn: () => api<Movie[]>('/api/admin/movies') });
  const [edit, setEdit] = useState<Partial<Movie> | null>(null);
  const save = useAdminSave<Record<string, unknown>>(['admin-movies'], (b) =>
    api(edit?.id ? `/api/admin/movies/${edit.id}` : '/api/admin/movies', { method: edit?.id ? 'PUT' : 'POST', json: b }));
  const del = useAdminSave<number>(['admin-movies'], (id) => api(`/api/admin/movies/${id}`, { method: 'DELETE' }));
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    save.mutate({ ...f, durationMinutes: Number(f.durationMinutes), posterHue: Number(f.posterHue), releaseDate: f.releaseDate || null }, { onSuccess: () => setEdit(null) });
  };
  const err = asApiErr(save.error);
  return (
    <div>
      <H action={<button className="btn-signal" onClick={() => { save.reset(); setEdit(emptyMovie); }}>+ Thêm phim</button>}>Quản lý phim</H>
      {edit && (
        <form onSubmit={submit} className="card mb-6 grid gap-4 p-5 sm:grid-cols-2" aria-label="Biểu mẫu phim">
          <Field label="Tên phim" name="title" err={err}><input id="f-title" name="title" defaultValue={edit.title} className="field" required /></Field>
          <Field label="Tên gốc" name="originalTitle" err={err}><input id="f-originalTitle" name="originalTitle" defaultValue={edit.originalTitle ?? ''} className="field" /></Field>
          <Field label="Thời lượng (phút)" name="durationMinutes" err={err}><input id="f-durationMinutes" name="durationMinutes" type="number" defaultValue={edit.durationMinutes} className="field" /></Field>
          <Field label="Ngày khởi chiếu" name="releaseDate" err={err}><input id="f-releaseDate" name="releaseDate" type="date" defaultValue={edit.releaseDate ?? ''} className="field" /></Field>
          <Field label="Phân loại tuổi" name="ageRating" err={err}><select id="f-ageRating" name="ageRating" defaultValue={edit.ageRating} className="field">{['P', 'K', 'T13', 'T16', 'T18'].map((a) => <option key={a}>{a}</option>)}</select></Field>
          <Field label="Định dạng" name="format" err={err}><select id="f-format" name="format" defaultValue={edit.format} className="field">{['2D', '3D', 'IMAX', 'PREMIUM'].map((a) => <option key={a}>{a}</option>)}</select></Field>
          <Field label="Trạng thái" name="status" err={err}><select id="f-status" name="status" defaultValue={edit.status} className="field">{['NOW_SHOWING', 'COMING_SOON', 'SPECIAL', 'ARCHIVED'].map((a) => <option key={a} value={a}>{STATUS_LABEL[a]}</option>)}</select></Field>
          <Field label="Màu poster (0–359)" name="posterHue" err={err}><input id="f-posterHue" name="posterHue" type="number" min={0} max={359} defaultValue={edit.posterHue} className="field" /></Field>
          <Field label="Ngôn ngữ" name="language" err={err}><input id="f-language" name="language" defaultValue={edit.language ?? ''} className="field" /></Field>
          <Field label="Quốc gia" name="country" err={err}><input id="f-country" name="country" defaultValue={edit.country ?? ''} className="field" /></Field>
          <Field label="Thể loại" name="genres" err={err}><input id="f-genres" name="genres" defaultValue={edit.genres ?? ''} className="field" /></Field>
          <Field label="Trailer (https)" name="trailerUrl" err={err}><input id="f-trailerUrl" name="trailerUrl" defaultValue={edit.trailerUrl ?? ''} className="field" /></Field>
          <div className="sm:col-span-2"><Field label="Tóm tắt" name="synopsis" err={err}><textarea id="f-synopsis" name="synopsis" rows={3} defaultValue={edit.synopsis ?? ''} className="field" /></Field></div>
          {err && !err.fields && <p className="text-sm text-bad sm:col-span-2" role="alert">{err.message}</p>}
          <div className="flex gap-2 sm:col-span-2"><button className="btn-signal" disabled={save.isPending}>Lưu</button><button type="button" className="btn-ghost" onClick={() => setEdit(null)}>Huỷ</button></div>
        </form>
      )}
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left text-mute"><tr><th className="p-3">Tên</th><th>Thời lượng</th><th>Tuổi</th><th>Trạng thái</th><th /></tr></thead>
            <tbody>{q.data!.map((m) => (
              <tr key={m.id} className="border-t border-fg/10">
                <td className="p-3 font-semibold">{m.title}</td><td>{m.durationMinutes}′</td><td>{m.ageRating}</td><td>{STATUS_LABEL[m.status]}</td>
                <td className="space-x-2 whitespace-nowrap pr-3 text-right">
                  <button className="text-signal" onClick={() => { save.reset(); setEdit(m); window.scrollTo({ top: 0 }); }}>Sửa</button>
                  <button className="text-bad" onClick={() => confirm(`Xoá/lưu trữ "${m.title}"? Phim đã có suất sẽ được lưu trữ thay vì xoá.`) && del.mutate(m.id)}>Xoá</button>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ cinemas

const LocationPicker = lazy(() => import('../../components/map/LocationPicker'));

function CinemaForm({ edit, err, pending, onSave, onCancel }: {
  edit: Partial<Cinema>; err: ApiError | null; pending: boolean; onSave: (b: object) => void; onCancel: () => void;
}) {
  const [lat, setLat] = useState(edit.latitude != null ? String(edit.latitude) : '');
  const [lng, setLng] = useState(edit.longitude != null ? String(edit.longitude) : '');
  const [verified, setVerified] = useState(!!edit.locationVerified);
  const [localErr, setLocalErr] = useState<string>();
  const latN = lat.trim() === '' ? null : Number(lat);
  const lngN = lng.trim() === '' ? null : Number(lng);
  const valid = latN != null && lngN != null && !Number.isNaN(latN) && !Number.isNaN(lngN) && Math.abs(latN) <= 90 && Math.abs(lngN) <= 180;
  const place = (p: { lat: number; lng: number }) => { setLat(p.lat.toFixed(6)); setLng(p.lng.toFixed(6)); setVerified(false); };
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if ((latN == null) !== (lngN == null)) { setLocalErr('Nhập đủ cả vĩ độ và kinh độ, hoặc để trống cả hai.'); return; }
    if (latN != null && !valid) { setLocalErr('Vĩ độ phải trong -90..90, kinh độ trong -180..180.'); return; }
    setLocalErr(undefined);
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    onSave({ ...f, active: f.active === 'on', latitude: latN, longitude: lngN, locationVerified: latN != null && verified });
  };
  return (
    <form className="card mb-6 grid gap-4 p-5 sm:grid-cols-2" onSubmit={submit} aria-label="Biểu mẫu rạp">
      <Field label="Tên" name="name" err={err}><input id="f-name" name="name" defaultValue={edit.name} className="field" /></Field>
      <Field label="Slug" name="slug" err={err}><input id="f-slug" name="slug" defaultValue={edit.slug} className="field" /></Field>
      <Field label="Địa chỉ đầy đủ" name="address" err={err}><input id="f-address" name="address" defaultValue={edit.address} className="field" /></Field>
      <Field label="Phường/xã" name="ward" err={err}><input id="f-ward" name="ward" defaultValue={edit.ward ?? ''} className="field" /></Field>
      <Field label="Tỉnh/thành phố" name="city" err={err}><input id="f-city" name="city" defaultValue={edit.city} className="field" /></Field>
      <Field label="Hotline" name="hotline" err={err}><input id="f-hotline" name="hotline" defaultValue={edit.hotline ?? ''} className="field" /></Field>
      <div className="sm:col-span-2"><Field label="Mô tả" name="description" err={err}><input id="f-description" name="description" defaultValue={edit.description ?? ''} className="field" /></Field></div>
      <fieldset className="grid gap-3 rounded-lg border border-fg/10 p-4 sm:col-span-2 sm:grid-cols-2">
        <legend className="px-1 text-sm font-semibold">Vị trí trên bản đồ</legend>
        <Field label="Vĩ độ (latitude)" name="latitude" err={err}>
          <input id="f-latitude" inputMode="decimal" value={lat} onChange={(e) => { setLat(e.target.value); setVerified(false); }} className="field" placeholder="Để trống nếu chưa xác minh" />
        </Field>
        <Field label="Kinh độ (longitude)" name="longitude" err={err}>
          <input id="f-longitude" inputMode="decimal" value={lng} onChange={(e) => { setLng(e.target.value); setVerified(false); }} className="field" />
        </Field>
        <div className="sm:col-span-2">
          <p className="mb-2 text-xs text-fg/60">Bấm vào bản đồ để đặt vị trí, kéo marker để chỉnh. Kiểm tra lại trước khi lưu.</p>
          <Suspense fallback={<div className="h-72 animate-pulse rounded-lg bg-fg/5" />}>
            <LocationPicker value={valid ? { lat: latN!, lng: lngN! } : null} onChange={place} />
          </Suspense>
        </div>
        <Field label="Nguồn xác minh" name="locationSource" err={err}>
          <input id="f-locationSource" name="locationSource" defaultValue={edit.locationSource ?? ''} className="field" placeholder="VD: OpenStreetMap way/123456" />
        </Field>
        <label className="flex items-center gap-2 self-end text-sm">
          <input type="checkbox" checked={verified} disabled={!valid} onChange={(e) => setVerified(e.target.checked)} data-testid="location-verified" />
          Đã kiểm tra vị trí
        </label>
        {edit.locationUpdatedAt && <p className="text-xs text-fg/50 sm:col-span-2">Cập nhật vị trí lần cuối: {dateTime(edit.locationUpdatedAt)}</p>}
      </fieldset>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={edit.active} /> Đang hoạt động</label>
      {(localErr || (err && !err.fields)) && <p className="text-sm text-bad sm:col-span-2" role="alert">{localErr ?? err!.message}</p>}
      <div className="flex gap-2 sm:col-span-2"><button className="btn-signal" disabled={pending}>Lưu</button><button type="button" className="btn-ghost" onClick={onCancel}>Huỷ</button></div>
    </form>
  );
}

export function AdminCinemas() {
  const q = useQuery({ queryKey: ['admin-cinemas'], queryFn: () => api<Cinema[]>('/api/admin/cinemas') });
  const [edit, setEdit] = useState<Partial<Cinema> | null>(null);
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: (b: object) => api(edit?.id ? `/api/admin/cinemas/${edit.id}` : '/api/admin/cinemas', { method: edit?.id ? 'PUT' : 'POST', json: b }),
    onSuccess: () => { setEdit(null); qc.invalidateQueries({ queryKey: ['admin-cinemas'] }); qc.invalidateQueries({ queryKey: ['cinemas'] }); qc.invalidateQueries({ queryKey: ['cinema'] }); },
  });
  const err = asApiErr(save.error);
  return (
    <div>
      <H action={<button className="btn-signal" onClick={() => { save.reset(); setEdit({ active: true }); }}>+ Thêm rạp</button>}>Quản lý rạp</H>
      {edit && <CinemaForm key={edit.id ?? 'new'} edit={edit} err={err} pending={save.isPending} onSave={(b) => save.mutate(b)} onCancel={() => setEdit(null)} />}
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} /> : (
        <div className="grid gap-3 md:grid-cols-2">{q.data!.map((c) => (
          <div key={c.id} className="card p-4">
            <div className="flex items-center justify-between"><p className="font-semibold">{c.name}</p><span className={`text-xs ${c.active ? 'text-ok' : 'text-mute'}`}>{c.active ? 'Hoạt động' : 'Tạm ngưng'}</span></div>
            <p className="text-sm text-mute">{c.address}</p>
            <p className={`mt-1 text-xs ${c.latitude == null || !c.locationVerified ? 'text-warn' : 'text-ok'}`}>
              {c.latitude == null ? 'Chưa có vị trí' : `${c.latitude.toFixed(5)}, ${c.longitude!.toFixed(5)} · ${c.locationVerified ? 'đã xác minh' : 'chưa xác minh'}`}
            </p>
            <button className="mt-2 text-sm text-signal" onClick={() => { save.reset(); setEdit(c); window.scrollTo({ top: 0 }); }}>Sửa</button>
          </div>
        ))}</div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ halls + seats

interface Hall { id: number; cinemaId: number; name: string; hallType: string; active: boolean; capacity: number }
interface AdminSeat { id: number; row: string; number: number; type: SeatType; active: boolean }

export function AdminHalls() {
  const cinemas = useQuery({ queryKey: ['admin-cinemas'], queryFn: () => api<Cinema[]>('/api/admin/cinemas') });
  const halls = useQuery({ queryKey: ['admin-halls'], queryFn: () => api<Hall[]>('/api/admin/halls') });
  const [hallId, setHallId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const qc = useQueryClient();
  const seats = useQuery({ queryKey: ['admin-seats', hallId], queryFn: () => api<AdminSeat[]>(`/api/admin/halls/${hallId}/seats`), enabled: !!hallId });
  const create = useMutation({
    mutationFn: (b: object) => api<Hall>('/api/admin/halls', { method: 'POST', json: b }),
    onSuccess: (h) => { setCreating(false); setHallId(h.id); qc.invalidateQueries({ queryKey: ['admin-halls'] }); },
  });
  const updSeat = useMutation({
    mutationFn: (s: AdminSeat) => api(`/api/admin/seats/${s.id}`, { method: 'PUT', json: { type: s.type, active: s.active } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-seats', hallId] }); qc.invalidateQueries({ queryKey: ['admin-halls'] }); },
  });
  const cycle: SeatType[] = ['STANDARD', 'VIP', 'COUPLE'];
  const err = asApiErr(create.error);
  const rows = new Map<string, AdminSeat[]>();
  seats.data?.forEach((s) => rows.set(s.row, [...(rows.get(s.row) ?? []), s]));
  return (
    <div>
      <H action={<button className="btn-signal" onClick={() => setCreating(true)}>+ Thêm phòng</button>}>Phòng chiếu & sơ đồ ghế</H>
      {creating && (
        <form className="card mb-6 grid gap-4 p-5 sm:grid-cols-3" onSubmit={(e) => {
          e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
          create.mutate({ cinemaId: Number(f.cinemaId), name: f.name, hallType: f.hallType, rows: Number(f.rows), seatsPerRow: Number(f.seatsPerRow),
            vipRows: f.vipRows.split(',').map((x) => x.trim().toUpperCase()).filter(Boolean), coupleSeats: Number(f.coupleSeats) });
        }}>
          <Field label="Rạp" name="cinemaId" err={err}><select id="f-cinemaId" name="cinemaId" className="field">{cinemas.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="Tên phòng" name="name" err={err}><input id="f-name" name="name" className="field" required /></Field>
          <Field label="Loại" name="hallType" err={err}><select id="f-hallType" name="hallType" className="field">{['2D', '3D', 'IMAX', 'PREMIUM'].map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Số hàng" name="rows" err={err}><input id="f-rows" name="rows" type="number" defaultValue={6} min={1} max={20} className="field" /></Field>
          <Field label="Ghế mỗi hàng" name="seatsPerRow" err={err}><input id="f-seatsPerRow" name="seatsPerRow" type="number" defaultValue={10} min={1} max={30} className="field" /></Field>
          <Field label="Hàng VIP (vd: D,E)" name="vipRows" err={err}><input id="f-vipRows" name="vipRows" defaultValue="D,E" className="field" /></Field>
          <Field label="Số ghế đôi (hàng cuối)" name="coupleSeats" err={err}><input id="f-coupleSeats" name="coupleSeats" type="number" defaultValue={4} min={0} max={15} className="field" /></Field>
          {err && !err.fields && <p className="text-sm text-bad sm:col-span-3">{err.message}</p>}
          <div className="flex items-end gap-2"><button className="btn-signal" disabled={create.isPending}>Tạo phòng</button><button type="button" className="btn-ghost" onClick={() => setCreating(false)}>Huỷ</button></div>
        </form>
      )}
      {halls.isLoading ? <Loading /> : halls.error ? <ErrorBox error={halls.error} /> : (
        <div className="grid gap-6 xl:grid-cols-[300px_1fr]">
          <ul className="card divide-y divide-fg/10 self-start">
            {halls.data!.map((h) => (
              <li key={h.id}>
                <button className={`flex w-full justify-between px-4 py-3 text-left text-sm ${hallId === h.id ? 'bg-ink-800' : 'hover:bg-ink-800/60'}`} onClick={() => setHallId(h.id)}>
                  <span><span className="font-semibold">{h.name}</span> · {h.hallType}<br /><span className="text-xs text-mute">{cinemas.data?.find((c) => c.id === h.cinemaId)?.name}</span></span>
                  <span className="text-mute">{h.capacity} ghế</span>
                </button>
              </li>
            ))}
          </ul>
          <section className="card min-w-0 p-5">
            {!hallId ? <p className="text-sm text-mute">Chọn một phòng để chỉnh sơ đồ ghế. Bấm vào ghế để đổi loại; nhấn chuột phải hoặc Shift+click để khoá/mở ghế.</p>
              : seats.isLoading ? <Loading /> : (
                <div className="overflow-x-auto">
                  <p className="mb-3 text-xs text-mute">Click: đổi loại (thường → VIP → đôi). Shift+click: khoá/mở. Thay đổi áp dụng cho các suất mới hiển thị.</p>
                  <div className="w-max space-y-1.5">
                    {[...rows.entries()].map(([r, list]) => (
                      <div key={r} className="flex items-center gap-1.5">
                        <span className="w-5 text-xs text-mute">{r}</span>
                        {list.map((s) => (
                          <button key={s.id} title={`${s.row}${s.number} · ${SEAT_LABEL[s.type]}${s.active ? '' : ' · khoá'}`}
                            aria-label={`Ghế ${s.row}${s.number}, ${SEAT_LABEL[s.type]}${s.active ? '' : ', đang khoá'}`}
                            onClick={(e) => updSeat.mutate(e.shiftKey ? { ...s, active: !s.active } : { ...s, type: cycle[(cycle.indexOf(s.type) + 1) % 3] })}
                            onContextMenu={(e) => { e.preventDefault(); updSeat.mutate({ ...s, active: !s.active }); }}
                            className={`h-7 w-8 rounded border text-[10px] ${!s.active ? 'border-dashed border-bad/60 text-bad/70' : s.type === 'VIP' ? 'border-[#e2a3ff] text-[#f0d4ff]' : s.type === 'COUPLE' ? 'border-[#ff8fb1] text-[#ffd0de]' : 'border-fg/40'}`}>
                            {s.number}
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            {updSeat.error && <ErrorBox error={updSeat.error} />}
          </section>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ showtimes

export function AdminShowtimes() {
  const [from, setFrom] = useState(localDay(new Date()));
  const [shown, setShown] = useState(100); // thousands of rows at once freeze the page
  const q = useQuery({ queryKey: ['admin-showtimes', from], queryFn: () => api<Showtime[]>(`/api/admin/showtimes?from=${from}&to=${from}`), enabled: !!from });
  const movies = useQuery({ queryKey: ['admin-movies'], queryFn: () => api<Movie[]>('/api/admin/movies') });
  const halls = useQuery({ queryKey: ['admin-halls'], queryFn: () => api<Hall[]>('/api/admin/halls') });
  const cinemas = useQuery({ queryKey: ['admin-cinemas'], queryFn: () => api<Cinema[]>('/api/admin/cinemas') });
  const [creating, setCreating] = useState(false);
  const qc = useQueryClient();
  const inval = () => { qc.invalidateQueries({ queryKey: ['admin-showtimes'] }); qc.invalidateQueries({ queryKey: ['showtimes'] }); };
  const create = useMutation({ mutationFn: (b: object) => api('/api/admin/showtimes', { method: 'POST', json: b }), onSuccess: () => { setCreating(false); inval(); } });
  const toggle = useMutation({ mutationFn: (s: Showtime) => api(`/api/admin/showtimes/${s.id}`, { method: 'PUT', json: { movieId: s.movieId, hallId: s.hallId, startsAt: s.startsAt, published: !s.published } }), onSuccess: inval });
  const del = useMutation({ mutationFn: (id: number) => api(`/api/admin/showtimes/${id}`, { method: 'DELETE' }), onSuccess: inval });
  const err = asApiErr(create.error);
  const hallLabel = (h: Hall) => `${cinemas.data?.find((c) => c.id === h.cinemaId)?.name ?? ''} · ${h.name} (${h.hallType})`;
  return (
    <div>
      <H action={<button className="btn-signal" onClick={() => { create.reset(); setCreating(true); }}>+ Thêm suất</button>}>Suất chiếu</H>
      {creating && (
        <form className="card mb-6 grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-4" onSubmit={(e) => {
          e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
          const startsAt = new Date(`${f.date}T${f.time}:00+07:00`).toISOString();
          create.mutate({ movieId: Number(f.movieId), hallId: Number(f.hallId), startsAt, published: true,
            prices: { STANDARD: Number(f.STANDARD), VIP: Number(f.VIP), COUPLE: Number(f.COUPLE) } });
        }}>
          <Field label="Phim" name="movieId" err={err}><select id="f-movieId" name="movieId" className="field">{movies.data?.filter((m) => m.status !== 'ARCHIVED').map((m) => <option key={m.id} value={m.id}>{m.title} ({m.durationMinutes}′)</option>)}</select></Field>
          <Field label="Phòng" name="hallId" err={err}><select id="f-hallId" name="hallId" className="field">{halls.data?.filter((h) => h.active).map((h) => <option key={h.id} value={h.id}>{hallLabel(h)}</option>)}</select></Field>
          <Field label="Ngày" name="startsAt" err={err}><input id="f-startsAt" name="date" type="date" required defaultValue={localDay(new Date(Date.now() + 86400000))} className="field" /></Field>
          <Field label="Giờ (giờ VN)" name="time" err={err}><input id="f-time" name="time" type="time" required defaultValue="20:00" className="field" /></Field>
          {(['STANDARD', 'VIP', 'COUPLE'] as const).map((t) => (
            <Field key={t} label={`Giá ${SEAT_LABEL[t]}`} name={t} err={err}><input id={`f-${t}`} name={t} type="number" min={0} step={1000} defaultValue={{ STANDARD: 75000, VIP: 95000, COUPLE: 180000 }[t]} className="field" /></Field>
          ))}
          {err && !err.fields && <p className="text-sm text-bad sm:col-span-2 xl:col-span-4" role="alert">{err.message}</p>}
          <div className="flex items-end gap-2"><button className="btn-signal" disabled={create.isPending || !movies.data || !halls.data || !cinemas.data}>Tạo suất</button><button type="button" className="btn-ghost" onClick={() => setCreating(false)}>Huỷ</button></div>
        </form>
      )}
      <div className="mb-4 flex items-center gap-2 text-sm"><label htmlFor="from">Ngày chiếu</label><input id="from" type="date" value={from} onChange={(e) => { setFrom(e.target.value); setShown(100); }} className="field w-auto" /><span className="text-mute">(theo ngày)</span></div>
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} /> : q.data!.length === 0 ? <Empty title="Không có suất trong khoảng này" /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="text-left text-mute"><tr><th className="p-3">Giờ</th><th>Phim</th><th>Rạp · Phòng</th><th>Đã bán / giữ / tổng</th><th>Hiển thị</th><th /></tr></thead>
            <tbody>{q.data!.slice(0, shown).map((s) => (
              <tr key={s.id} className="border-t border-fg/10">
                <td className="p-3 whitespace-nowrap">{dateTime(s.startsAt)}</td><td className="font-semibold">{s.movieTitle}</td><td>{s.cinemaName} · {s.hallName}</td>
                <td>{s.booked} / {s.held} / {s.capacity}</td>
                <td><button className={s.published ? 'text-ok' : 'text-mute'} onClick={() => toggle.mutate(s)}>{s.published ? 'Đang hiện' : 'Đang ẩn'}</button></td>
                <td className="pr-3 text-right"><button className="text-bad" onClick={() => confirm('Xoá suất này? Chỉ xoá được khi chưa có đơn.') && del.mutate(s.id)}>Xoá</button></td>
              </tr>
            ))}</tbody>
          </table>
          {q.data!.length > shown && <div className="p-3 text-center"><button className="btn-ghost" onClick={() => setShown(shown + 100)}>Xem thêm ({q.data!.length - shown} suất)</button></div>}
        </div>
      )}
      {(toggle.error || del.error) && <ErrorBox error={toggle.error ?? del.error} />}
    </div>
  );
}

export function AdminPricing() {
  const [day, setDay] = useState(localDay(new Date()));
  const q = useQuery({ queryKey: ['admin-showtimes', 'pricing', day], queryFn: () => api<Showtime[]>(`/api/admin/showtimes?from=${day}&to=${day}`), enabled: !!day });
  const [id, setId] = useState<number | null>(null);
  const [shown, setShown] = useState(100);
  const prices = useQuery({ queryKey: ['prices', id], queryFn: () => api<Record<SeatType, number | null>>(`/api/admin/showtimes/${id}/prices`), enabled: !!id });
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: (p: Record<string, number>) => api(`/api/admin/showtimes/${id}/prices`, { method: 'PUT', json: { prices: p } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['prices', id] }); qc.invalidateQueries({ queryKey: ['seatmap'] }); },
  });
  return (
    <div>
      <H>Giá vé theo suất</H>
      <div className="mb-4 flex items-center gap-2 text-sm"><label htmlFor="price-day">Ngày chiếu</label><input id="price-day" type="date" className="field w-auto" value={day} onChange={(e) => { setDay(e.target.value); setId(null); setShown(100); }} /></div>
      {q.isLoading ? <Loading /> : (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="card max-h-[560px] overflow-y-auto">
            {q.data?.slice(0, shown).map((s) => (
              <button key={s.id} onClick={() => setId(s.id)} className={`flex w-full justify-between border-b border-fg/5 px-4 py-2.5 text-left text-sm ${id === s.id ? 'bg-ink-800' : 'hover:bg-ink-800/60'}`}>
                <span>{s.movieTitle}<br /><span className="text-xs text-mute">{s.cinemaName} · {s.hallName}</span></span><span className="text-mute">{dateTime(s.startsAt)}</span>
              </button>
            ))}
            {(q.data?.length ?? 0) > shown && <button type="button" className="btn-ghost w-full" onClick={() => setShown(shown + 100)}>Xem thêm</button>}
          </div>
          <div className="card h-fit p-5">
            {!id ? <p className="text-sm text-mute">Chọn suất chiếu để chỉnh giá.</p> : prices.isLoading ? <Loading /> : (
              <form key={id} className="space-y-3" onSubmit={(e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)); save.mutate(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, Number(v)]))); }}>
                {(['STANDARD', 'VIP', 'COUPLE'] as const).map((t) => (
                  <div key={t}><label className="label" htmlFor={`p-${t}`}>{SEAT_LABEL[t]}</label><input id={`p-${t}`} name={t} type="number" min={0} step={1000} defaultValue={prices.data?.[t] ?? 0} className="field" /></div>
                ))}
                <button className="btn-signal" disabled={save.isPending}>Lưu giá</button>
                {save.isSuccess && <p className="text-sm text-ok">Đã lưu. Áp dụng cho lượt giữ ghế mới; đơn cũ giữ giá đã chụp.</p>}
                {save.error && <ErrorBox error={save.error} />}
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ concessions

export function AdminConcessions() {
  const q = useQuery({ queryKey: ['admin-concessions'], queryFn: () => api<Concession[]>('/api/admin/concessions') });
  const [edit, setEdit] = useState<Partial<Concession> | null>(null);
  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: (b: object) => api(edit?.id ? `/api/admin/concessions/${edit.id}` : '/api/admin/concessions', { method: edit?.id ? 'PUT' : 'POST', json: b }),
    onSuccess: () => { setEdit(null); qc.invalidateQueries({ queryKey: ['admin-concessions'] }); qc.invalidateQueries({ queryKey: ['concessions'] }); },
  });
  const err = asApiErr(save.error);
  return (
    <div>
      <H action={<button className="btn-signal" onClick={() => { save.reset(); setEdit({ available: true, category: 'COMBO', price: 50000 }); }}>+ Thêm sản phẩm</button>}>Bắp nước</H>
      {edit && (
        <form className="card mb-6 grid gap-4 p-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>; save.mutate({ ...f, price: Number(f.price), available: f.available === 'on' }); }}>
          <Field label="Tên" name="name" err={err}><input id="f-name" name="name" defaultValue={edit.name} className="field" /></Field>
          <Field label="Nhóm" name="category" err={err}><select id="f-category" name="category" defaultValue={edit.category} className="field">{['COMBO', 'POPCORN', 'DRINK', 'SNACK'].map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Mô tả" name="description" err={err}><input id="f-description" name="description" defaultValue={edit.description ?? ''} className="field" /></Field>
          <Field label="Giá (đ)" name="price" err={err}><input id="f-price" name="price" type="number" min={0} step={1000} defaultValue={edit.price} className="field" /></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="available" defaultChecked={edit.available} /> Đang bán</label>
          <div className="flex gap-2 sm:col-span-2"><button className="btn-signal">Lưu</button><button type="button" className="btn-ghost" onClick={() => setEdit(null)}>Huỷ</button></div>
        </form>
      )}
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-left text-mute"><tr><th className="p-3">Tên</th><th>Nhóm</th><th>Giá</th><th>Trạng thái</th><th /></tr></thead>
            <tbody>{q.data!.map((c) => (
              <tr key={c.id} className="border-t border-fg/10"><td className="p-3">{c.name}</td><td>{c.category}</td><td>{vnd(c.price)}</td>
                <td className={c.available ? 'text-ok' : 'text-mute'}>{c.available ? 'Đang bán' : 'Ngừng bán'}</td>
                <td className="pr-3 text-right"><button className="text-signal" onClick={() => { save.reset(); setEdit(c); }}>Sửa</button></td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ bookings

export function AdminBookings() {
  const [status, setStatus] = useState('');
  const [term, setTerm] = useState('');
  const q = useQuery({ queryKey: ['admin-bookings', status, term], queryFn: () => api<Booking[]>(`/api/admin/bookings?${new URLSearchParams({ status, q: term })}`) });
  const qc = useQueryClient();
  const cancel = useMutation({ mutationFn: (id: number) => api(`/api/admin/bookings/${id}/cancel`, { method: 'POST' }), onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-bookings'] }) });
  return (
    <div>
      <H>Đơn đặt vé</H>
      <div className="mb-4 flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="bstatus">Trạng thái</label>
        <select id="bstatus" className="field w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Mọi trạng thái</option>{['PENDING_PAYMENT', 'CONFIRMED', 'CANCELLED', 'EXPIRED'].map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <label className="sr-only" htmlFor="bq">Tìm</label>
        <input id="bq" className="field max-w-xs" placeholder="Mã đơn, email, tên phim" value={term} onChange={(e) => setTerm(e.target.value)} />
      </div>
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} /> : q.data!.length === 0 ? <Empty title="Không có đơn" /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[880px] text-sm">
            <thead className="text-left text-mute"><tr><th className="p-3">Mã</th><th>Khách</th><th>Phim / suất</th><th>Ghế</th><th>Tổng</th><th>Trạng thái</th><th /></tr></thead>
            <tbody>{q.data!.map((b) => (
              <tr key={b.id} className="border-t border-fg/10">
                <td className="p-3 font-mono">{b.reference}</td><td>{b.customerName}<br /><span className="text-xs text-mute">{b.customerEmail}</span></td>
                <td>{b.movieTitle}<br /><span className="text-xs text-mute">{dateTime(b.startsAt)}</span></td>
                <td>{b.seats.map((s) => s.label).join(', ')}</td><td>{vnd(b.total)}</td><td><StatusBadge status={b.status} /></td>
                <td className="pr-3 text-right">{(b.status === 'CONFIRMED' || b.status === 'PENDING_PAYMENT') && <button className="text-bad" onClick={() => confirm(`Huỷ đơn ${b.reference}? Ghế sẽ được trả lại và vé bị vô hiệu.`) && cancel.mutate(b.id)}>Huỷ</button>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {cancel.error && <ErrorBox error={cancel.error} />}
    </div>
  );
}
