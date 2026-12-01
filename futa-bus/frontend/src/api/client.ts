/**
 * Một chỗ duy nhất gọi API. Dùng chung cho cả 4 khu vực: khách, quầy vé, tài xế, admin.
 * KHÔNG tính tiền ở đây. Mọi con số tiền do backend trả về.
 */
import type {
  Booking, City, LoginResult, Notification, Page, Payment, PromoSuggestion, Promotion,
  Quote, RecentSearch, Review, Route, Station, TripDetail, TripSearchQuery, TripSearchResult,
  TripTrack, User, LoyaltyTxn, Passenger, SeatHold,
} from './types';

const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';
const TOKEN_KEY = 'futa.token';

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* chế độ ẩn danh của trình duyệt */
  }
}

/** Lỗi API có mã, để màn hình hiện câu tiếng Việt đúng chỗ. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly detail?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.message;
  if (e instanceof Error) return e.message;
  return 'Có lỗi xảy ra. Thử lại giúp mình.';
}

function qs(params: Record<string, unknown> | undefined): string {
  if (!params) return '';
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue;
    u.set(k, String(v));
  }
  const s = u.toString();
  return s ? `?${s}` : '';
}

interface Options {
  method?: string;
  body?: unknown;
  params?: Record<string, unknown>;
  auth?: boolean;
}

async function call<T>(path: string, opts: Options = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE}/api/v1${path}${qs(opts.params)}`, {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  const data = text ? safeJson(text) : undefined;

  if (!res.ok) {
    const p = (data ?? {}) as { code?: string; detail?: string; title?: string };
    if (res.status === 401) setToken(null);
    throw new ApiError(res.status, p.code ?? `HTTP_${res.status}`, p.detail ?? p.title ?? `Lỗi ${res.status}`, data);
  }
  return data as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return { detail: text };
  }
}

export const api = {
  // ----- Đăng nhập -----
  login: (phone: string, password: string) =>
    call<LoginResult>('/auth/login', { method: 'POST', body: { phone, password } }),
  register: (body: { name: string; phone: string; password: string; email?: string }) =>
    call<LoginResult>('/auth/register', { method: 'POST', body }),
  logout: () => call<void>('/auth/logout', { method: 'POST' }),
  me: () => call<User>('/me'),
  updateMe: (body: Partial<User>) => call<User>('/me', { method: 'PUT', body }),

  // ----- Tra cứu -----
  cities: () => call<{ items: City[] }>('/bus/cities').then((r) => r.items),
  stations: (params?: { city?: string; kind?: string; q?: string }) =>
    call<{ items: Station[] }>('/bus/stations', { params }).then((r) => r.items),
  station: (id: string) => call<Station>(`/bus/stations/${id}`),
  popularRoutes: () => call<{ items: Route[] }>('/bus/routes/popular').then((r) => r.items),
  routes: (params?: { origin?: string; dest?: string; q?: string }) =>
    call<{ items: Route[] }>('/bus/routes', { params }).then((r) => r.items),

  searchTrips: (q: TripSearchQuery) => call<TripSearchResult>('/bus/trips', { params: q as never }),
  trip: (tripId: string) => call<TripDetail>(`/bus/trips/${tripId}`),
  track: (tripId: string) => call<TripTrack>(`/bus/trips/${tripId}/track`),

  holdSeats: (tripId: string, seats: string[], holdToken?: string) =>
    call<SeatHold>(`/bus/trips/${tripId}/hold`, { method: 'POST', body: { seats, hold_token: holdToken } }),
  releaseHold: (tripId: string, holdToken: string) =>
    call<void>(`/bus/trips/${tripId}/hold/${holdToken}`, { method: 'DELETE' }),

  quote: (body: Record<string, unknown>) => call<Quote>('/quote', { method: 'POST', body }),

  // ----- Mã giảm giá -----
  promotions: () => call<{ items: Promotion[] }>('/bus/promotions').then((r) => r.items),
  promotion: (code: string) => call<Promotion>(`/bus/promotions/${code}`),
  promoSuggestions: (params: { trip_id: string; seats: string; total?: number }) =>
    call<{ items: PromoSuggestion[] }>('/bus/promo-suggestions', { params }).then((r) => r.items),

  // ----- Đặt vé -----
  createBooking: (body: Record<string, unknown>) => call<Booking>('/bookings', { method: 'POST', body }),
  bookingByCode: (code: string, phone: string) => call<Booking>(`/bookings/${code}`, { params: { phone } }),

  myBookings: (params?: { status?: string; page?: number; size?: number }) =>
    call<Page<Booking>>('/me/bookings', { params }),
  myBooking: (code: string) => call<Booking>(`/me/bookings/${code}`),
  cancelBooking: (code: string) =>
    call<Booking>(`/me/bookings/${code}/cancel`, { method: 'POST' }),
  changeBooking: (code: string, body: { trip_id: string; seats: string[] }) =>
    call<Booking>(`/me/bookings/${code}/change`, { method: 'POST', body }),
  reviewBooking: (code: string, body: { rating: number; comment?: string; tags?: string[] }) =>
    call<Review>(`/me/bookings/${code}/review`, { method: 'POST', body }),

  // ----- Thanh toán -----
  payment: (paymentId: string) => call<Payment>(`/payments/${paymentId}`),
  simulatePayment: (paymentId: string, result: 'SUCCESS' | 'FAILED' | 'CANCELLED') =>
    call<Payment>(`/payments/${paymentId}/simulate`, { method: 'POST', body: { result } }),

  // ----- Khách hàng -----
  passengers: () => call<{ items: Passenger[] }>('/me/passengers').then((r) => r.items),
  addPassenger: (body: { name: string; phone?: string; id_number?: string }) =>
    call<Passenger>('/me/passengers', { method: 'POST', body }),
  recentSearches: () => call<{ items: RecentSearch[] }>('/me/recent-searches').then((r) => r.items),
  recentAddresses: () =>
    call<{ items: { address: string; latitude?: number; longitude?: number }[] }>('/me/recent-addresses').then(
      (r) => r.items,
    ),
  vouchers: () => call<{ items: Promotion[] }>('/me/vouchers').then((r) => r.items),
  loyalty: () => call<{ tier: string; points: number; next_tier?: string; items: LoyaltyTxn[] }>('/me/loyalty'),

  notifications: (params?: { unread?: boolean }) =>
    call<{ items: Notification[]; unread: number }>('/me/notifications', { params }),
  readNotification: (id: string) => call<void>(`/me/notifications/${id}/read`, { method: 'POST' }),
  readAllNotifications: () => call<void>('/me/notifications/read-all', { method: 'POST' }),

  routeReviews: (routeId: string) =>
    call<{ items: Review[]; average: number; count: number }>(`/bus/routes/${routeId}/reviews`),

  /** Gọi đường dẫn tự do: dùng cho /staff/*, /driver/*, /admin/* để worker tự mở rộng. */
  raw: <T>(path: string, opts?: Options) => call<T>(path, opts),
};

/** Định dạng tiền Việt: 290000 -> "290.000đ" */
export const money = (n: number | undefined | null): string =>
  n == null ? '' : `${n.toLocaleString('vi-VN')}đ`;

/** "2026-12-03T11:00:00Z" -> "18:00" theo giờ Việt Nam */
export const hhmm = (iso: string | undefined): string =>
  !iso ? '' : new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false });

/** "2026-12-03" -> "Thứ Tư, 03/12" */
export const dayLabel = (iso: string | undefined): string =>
  !iso ? '' : new Date(iso).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' });

/** 420 -> "7 giờ" ; 95 -> "1 giờ 35 phút" */
export function duration(minutes: number | undefined): string {
  if (minutes == null) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h} giờ ${m} phút`;
  if (h) return `${h} giờ`;
  return `${m} phút`;
}

/** Bỏ dấu để tìm kiếm: "Cần Thơ" -> "can tho" */
export const fold = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
