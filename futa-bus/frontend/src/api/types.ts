/** Kiểu dữ liệu dùng chung cho cả 4 khu vực. Khớp docs/api-contract.md. */

export type Role = 'CUSTOMER' | 'STAFF' | 'DRIVER' | 'ADMIN';
export type Tier = 'MEMBER' | 'SILVER' | 'GOLD' | 'DIAMOND';

export interface User {
  id: string;
  name: string;
  phone: string;
  email?: string;
  role: Role;
  tier?: Tier;
  points?: number;
  avatar_url?: string;
  station_id?: string;
}

export interface LoginResult {
  token: string;
  user: User;
}

export type StationKind = 'BUS_STATION' | 'OFFICE' | 'TRANSFER';

export interface Station {
  id: string;
  name: string;
  kind: StationKind;
  address: string;
  ward?: string;
  district?: string;
  city: string;
  latitude: number;
  longitude: number;
  phone?: string;
  is_active: boolean;
}

export interface City {
  city: string;
  station_count: number;
  is_popular?: boolean;
}

export interface Route {
  id: string;
  origin_city: string;
  dest_city: string;
  distance_km: number;
  duration_minutes: number;
  base_price: number;
  supports_transfer?: boolean;
  image_url?: string;
  price_from?: number;
  rating?: number;
  review_count?: number;
  is_active?: boolean;
}

export interface BusType {
  id: string;
  name: string;
  seat_count: number;
  deck_count: number;
  amenities?: string[];
}

export interface Bus {
  id: string;
  plate: string;
  bus_type_id: string;
  amenities?: string[];
}

export type TripStatus = 'SCHEDULED' | 'BOARDING' | 'DEPARTED' | 'ARRIVED' | 'CANCELLED';

export interface TripSummary {
  id: string;
  depart_at: string;
  arrive_at: string;
  depart_local: string;
  arrive_local: string;
  duration_minutes: number;
  route: Route;
  bus_type: BusType;
  price: number;
  price_from?: number;
  seats_available: number;
  seats_total: number;
  pickup_count?: number;
  dropoff_count?: number;
  rating?: number;
  review_count?: number;
  status?: TripStatus;
}

export type SeatStatus = 'AVAILABLE' | 'HELD' | 'SOLD' | 'BLOCKED';

export interface Seat {
  code: string;
  row: number;
  col: number;
  status: SeatStatus;
  price: number;
}

export interface Deck {
  deck: number;
  label: string;
  rows: number;
  cols: number;
  seats: Seat[];
}

export interface StopPoint {
  station_id: string;
  name: string;
  address?: string;
  time_local: string;
  latitude: number;
  longitude: number;
  kind?: StationKind;
}

export interface TripDetail extends Omit<TripSummary, 'bus_type'> {
  bus: Bus;
  bus_type: BusType;
  decks: Deck[];
  pickup_points: StopPoint[];
  dropoff_points: StopPoint[];
  policy: { cancel: string; baggage: string; child: string };
  status: TripStatus;
}

export interface TimeBucket {
  id: 'early' | 'morning' | 'afternoon' | 'evening';
  label: string;
  count: number;
}

export interface TripFilters {
  bus_types: { id: string; name: string; count: number }[];
  time_buckets: TimeBucket[];
  price_min: number;
  price_max: number;
}

export interface TripLeg {
  date: string;
  origin: string;
  dest: string;
  items: TripSummary[];
  filters: TripFilters;
}

export interface TripSearchResult {
  outbound: TripLeg;
  inbound?: TripLeg;
}

export interface SeatHold {
  hold_token: string;
  seats: string[];
  expires_at: string;
  ttl_seconds: number;
}

export type IssueSeverity = 'ERROR' | 'WARN';

export interface Issue {
  code: string;
  message: string;
  severity: IssueSeverity;
}

export interface QuoteLine {
  label: string;
  amount: number;
}

export interface Quote {
  lines: QuoteLine[];
  subtotal: number;
  transfer_fee: number;
  discount: number;
  points_discount: number;
  insurance: number;
  total: number;
  currency: string;
  points_earn: number;
  points_available?: number;
  promotion?: { code: string; label: string };
  issues: Issue[];
  ready_to_checkout: boolean;
}

export type BookingStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'BOARDED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED';

export type PaymentStatus =
  | 'PENDING'
  | 'SUCCESS'
  | 'FAILED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'REFUND_PENDING'
  | 'REFUNDED';

export interface Passenger {
  seat: string;
  name: string;
  phone?: string;
  id_number?: string;
}

export interface Ticket {
  seat: string;
  passenger_name: string;
  qr_token: string;
}

export interface Booking {
  id: string;
  code: string;
  status: BookingStatus;
  payment_status: PaymentStatus;
  trip: TripSummary;
  seats: string[];
  passengers?: Passenger[];
  tickets?: Ticket[];
  pickup?: StopPoint;
  dropoff?: StopPoint;
  contact?: { name: string; phone: string; email?: string };
  subtotal?: number;
  transfer_fee?: number;
  discount?: number;
  points_discount?: number;
  total: number;
  /** Có sau khi đã hủy: số tiền thật được hoàn. */
  refund_amount?: number;
  refund_rate?: number;
  /** Có trước khi hủy, chỉ với đơn CONFIRMED chưa tới giờ đi. Dùng để báo trước cho khách. */
  refund_preview?: { refund_amount: number; refund_rate: number };
  created_at: string;
  expires_at?: string;
  checkout_url?: string;
  allowed_actions?: string[];
  round_trip_code?: string;
  transfer_request?: { address: string; latitude?: number; longitude?: number };
  review?: Review;
}

export interface Payment {
  id: string;
  booking_code: string;
  amount: number;
  status: PaymentStatus;
  method?: string;
  expires_at?: string;
}

export type PromotionState = 'ACTIVE' | 'UPCOMING' | 'EXPIRED' | 'EXHAUSTED';

export interface Promotion {
  code: string;
  label: string;
  description?: string;
  kind: 'PERCENT' | 'AMOUNT';
  value: number;
  max_discount?: number;
  min_total?: number;
  state: PromotionState;
  starts_at?: string;
  ends_at?: string;
  image_url?: string;
}

export interface PromoSuggestion {
  promotion: Promotion;
  usable: boolean;
  discount: number;
  reason_code?: string;
  reason?: string;
  /** "Thêm 40.000đ nữa để giảm thêm 30.000đ" */
  upsell?: string;
  missing_amount?: number;
}

export interface Notification {
  id: string;
  kind: string;
  title: string;
  body: string;
  booking_code?: string;
  created_at: string;
  read_at?: string | null;
}

export interface Review {
  id: string;
  booking_code?: string;
  route_id?: string;
  rating: number;
  comment?: string;
  tags?: string[];
  author_name?: string;
  created_at: string;
}

export interface LoyaltyTxn {
  id: string;
  amount: number;
  reason: string;
  booking_code?: string;
  created_at: string;
}

export interface RecentSearch {
  origin: string;
  dest: string;
  date: string;
  passengers?: number;
  searched_at: string;
}

export interface TrackStep {
  label: string;
  at?: string;
  done: boolean;
}

export interface TripTrack {
  status: TripStatus;
  bus_position?: { latitude: number; longitude: number; updated_at: string };
  route_polyline: [number, number][];
  progress_percent: number;
  eta_minutes: number;
  next_stop?: { name: string; eta_minutes: number };
  steps: TrackStep[];
}

export interface Page<T> {
  items: T[];
  page: number;
  size: number;
  total: number;
}

export interface TripSearchQuery {
  origin: string;
  dest: string;
  date: string;
  return_date?: string;
  passengers?: number;
  bus_type?: string;
  depart_from?: string;
  depart_to?: string;
  sort?: 'depart' | 'price_asc' | 'price_desc' | 'duration';
}
