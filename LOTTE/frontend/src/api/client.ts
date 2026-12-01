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

export type MovieStatus = 'NOW_SHOWING' | 'COMING_SOON' | 'SPECIAL' | 'ARCHIVED' | 'ENDED';
export type DataStatus = 'VERIFIED' | 'UNVERIFIED' | 'SIMULATED';
export interface Movie {
  id: number; title: string; originalTitle: string | null; synopsis: string | null; durationMinutes: number;
  releaseDate: string | null; ageRating: string; language: string | null; country: string | null; genres: string | null;
  format: string; posterHue: number; trailerUrl: string | null; status: MovieStatus;
  slug: string; director: string | null; cast: string | null; posterUrl: string | null; subtitle: string | null;
  sourceUrl: string | null; sourceProvider: string | null; lastVerifiedAt: string | null; dataStatus: DataStatus;
}
/** Location fields: latitude/longitude are null when the location is unknown (never 0,0). */
export interface CinemaLocation { ward?: string | null; latitude?: number | null; longitude?: number | null; locationVerified?: boolean }
export interface Cinema extends CinemaLocation {
  id: number; slug: string; name: string; address: string; city: string; hotline: string | null; description: string | null; active: boolean;
  locationSource?: string | null; locationUpdatedAt?: string | null;
  province?: string | null; district?: string | null; facilities?: string | null; sourceUrl?: string | null; dataStatus?: DataStatus;
}
/** Cinema with real availability, derived from eligible showtimes (published, upcoming, active hall/cinema). */
export interface CinemaSummary extends Cinema { hasSchedule: boolean; hasShowtimes?: boolean; nextShowDate: string | null; distanceKm?: number | null; movieCount?: number }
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
  startsAt: string; endsAt: string; seats: { seatId: number; label: string; type: SeatType; price: number }[];
  concessions: { concessionId: number; name: string; quantity: number; unitPrice: number }[];
  seatsTotal: number; concessionsTotal: number; total: number; holdExpiresAt: string; createdAt: string; confirmedAt: string | null;
  tickets: { id: number; code: string; seat: string; status: string }[]; serverTime: string;
  discount: number; voucherCode: string | null;
}
export interface Promotion { id: number; slug: string; title: string; summary: string; body?: string | null; hue: number; startsOn: string; endsOn: string }
export interface Membership { points: number; tier: 'MEMBER' | 'VIP' | 'VVIP'; nextTier: string; pointsToNext: number }
export interface TicketView {
  ticketId: number; code: string; bookingReference: string; bookingId: number; movieTitle: string; cinemaName: string; hallName: string;
  startsAt: string; endsAt: string; seat: string; ticketType: SeatType; ticketStatus: string; redeemedAt: string | null;
}
export interface VerifyResult { result: 'VALID' | 'ALREADY_USED' | 'CANCELLED' | 'EXPIRED' | 'NOT_FOUND' | 'REDEEMED'; ticket: TicketView | null }
