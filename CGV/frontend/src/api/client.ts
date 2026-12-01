export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public fields?: Record<string, string>) {
    super(message);
  }
}

export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  const res = await fetch(path, {
    credentials: 'same-origin',
    ...rest,
    headers: { ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  const data = text ? JSON.parse(text) : undefined;
  if (!res.ok) {
    throw new ApiError(res.status, data?.code ?? 'ERROR', data?.message ?? `Lỗi ${res.status}`, data?.fields);
  }
  return data as T;
}

export type Role = 'CUSTOMER' | 'STAFF' | 'ADMIN';
export interface UserInfo { id: number; email: string; fullName: string; phone: string | null; role: Role }

export type MovieStatus = 'NOW_SHOWING' | 'COMING_SOON' | 'SPECIAL' | 'ARCHIVED';
export interface Movie {
  id: number; title: string; originalTitle: string | null; synopsis: string | null; durationMinutes: number;
  releaseDate: string | null; ageRating: string; language: string | null; country: string | null; genres: string | null;
  format: string; posterHue: number; posterUrl?: string | null; trailerUrl: string | null; status: MovieStatus;
}
/** Location fields: latitude/longitude are null when the location is unknown (never 0,0). */
export interface CinemaLocation { ward?: string | null; latitude?: number | null; longitude?: number | null; locationVerified?: boolean }
export interface Cinema extends CinemaLocation {
  id: number; slug: string; name: string; address: string; city: string; hotline: string | null; description: string | null; active: boolean;
  locationSource?: string | null; locationUpdatedAt?: string | null;
}
/** Cinema with real availability, derived from eligible showtimes (published, upcoming, active hall/cinema). */
export interface CinemaSummary extends Cinema { hasSchedule: boolean; hasShowtimes?: boolean; nextShowDate: string | null; distanceKm?: number | null }
/** A movie at one cinema. scheduled=false: catalog entry without a confirmed showtime here. dates = local YYYY-MM-DD. */
export interface CinemaMovie { movie: Movie; scheduled: boolean; showtimeCount: number; dates: string[] }
export interface MovieCinema extends CinemaLocation { cinemaId: number; name: string; address: string; city: string; showtimeCount: number; nextShowDate: string | null; distanceKm?: number | null }
export interface Showtime {
  id: number; movieId: number; movieTitle: string; cinemaId: number; cinemaName: string; cinemaAddress?: string; hallId: number; hallName: string;
  hallType: string; startsAt: string; endsAt: string; published: boolean; capacity: number; booked: number; held: number; minPrice: number | null;
}
export type SeatState = 'AVAILABLE' | 'HELD' | 'BOOKED' | 'BLOCKED';
export type SeatType = 'STANDARD' | 'VIP' | 'COUPLE';
export interface SeatView { id: number; row: string; number: number; type: SeatType; state: SeatState; mine: boolean; price: number }
export interface SeatMap { showtime: Showtime; prices: Record<SeatType, number | null>; seats: SeatView[]; serverTime: string }
export interface Concession { id: number; name: string; category: string; description: string | null; price: number; available: boolean }
export type BookingStatus = 'PENDING_PAYMENT' | 'CONFIRMED' | 'CANCELLED' | 'EXPIRED' | 'REFUNDED';
export interface Booking {
  id: number; reference: string; status: BookingStatus; userId: number; customerName: string; customerEmail: string;
  showtimeId: number; movieId: number; movieTitle: string; ageRating: string; posterHue: number; posterUrl?: string | null; cinemaName: string; hallName: string;
  startsAt: string; endsAt: string; seats: { seatId: number; label: string; type: SeatType; price: number; ticketType: string; basePrice: number }[];
  concessions: { concessionId: number; name: string; quantity: number; unitPrice: number }[];
  seatsTotal: number; concessionsTotal: number; total: number; holdExpiresAt: string; createdAt: string; confirmedAt: string | null;
  tickets: { id: number; code: string; seat: string; status: string }[]; serverTime: string;
  voucherCode: string | null; discountTotal: number; pointsUsed: number; pointsEarned: number; refundedAt: string | null; refundAmount: number | null;
}
export interface TicketView {
  ticketId: number; code: string; bookingReference: string; bookingId: number; movieTitle: string; cinemaName: string; hallName: string;
  startsAt: string; endsAt: string; seat: string; ticketType: SeatType; ticketStatus: string; redeemedAt: string | null;
}
export interface VerifyResult { result: 'VALID' | 'ALREADY_USED' | 'CANCELLED' | 'EXPIRED' | 'NOT_FOUND' | 'REDEEMED'; ticket: TicketView | null }

export interface AppNotification { id: number; title: string; body: string | null; link: string | null; readAt: string | null; createdAt: string }
export interface TicketType { code: string; name: string; description: string | null; discountPct: number; requiresId: boolean }
export interface Tier { code: string; name: string; minAnnualSpend: number; ticketPointPct: number; fnbPointPct: number; perks: string | null; rank: number }
export interface Membership {
  memberCode: string; tier: Tier; nextTier: Tier | null; annualSpend: number; spendToNext: number; points: number; pointsValue: number;
  history: { id: number; kind: 'EARN' | 'REDEEM' | 'REVERT' | 'ADJUST'; points: number; note: string | null; bookingId: number | null; at: string }[];
}
export interface Voucher {
  id: number; code: string; title: string; description: string | null; kind: 'PERCENT' | 'FIXED'; value: number; maxDiscount: number | null;
  minOrder: number; usageLimit: number | null; usedCount: number; minTierRank: number; weekdayOnly: number | null;
  startsAt: string; endsAt: string; isPublic: boolean; active: boolean;
}
