// Kiểu dữ liệu khớp với DTO của backend (JSON snake_case).

export type FulfillmentType = 'PICKUP' | 'DELIVERY';
export type RouteSource = 'OSRM' | 'FALLBACK';
/** Đường đi thật: danh sách [lat, lng]. */
export type RoutePoints = [number, number][];
export type StoreStatus = 'OPEN' | 'TEMPORARILY_CLOSED';
export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'READY_FOR_PICKUP'
  | 'DELIVERING'
  | 'COMPLETED'
  | 'CANCELLED';
export type OrderPaymentStatus = 'UNPAID' | 'PENDING' | 'PAID' | 'FAILED' | 'EXPIRED' | 'REFUND_PENDING';
export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'EXPIRED';
export type SimulationResult = 'SUCCESS' | 'FAILED' | 'CANCELLED';

export interface Store {
  id: string;
  image_url?: string | null;
  name: string;
  address: string;
  district: string;
  city: string;
  latitude: number;
  longitude: number;
  opening_time: string;
  closing_time: string;
  status: StoreStatus;
  is_open_now: boolean;
  supports_delivery: boolean;
  supports_pickup: boolean;
  distance_km: number | null;
  duration_minutes?: number | null;
  route_source?: RouteSource;
}

export interface Category {
  id: string;
  image_url?: string | null;
  name: string;
  description: string | null;
  sort_order: number;
  product_count: number;
}

export interface Size {
  code: string;
  label: string;
  price: number;
}

export interface ProductSummary {
  id: string;
  category_id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  available: boolean;
  price_from: number;
  sizes: Size[];
  tags: string[];
  /** Chỉ có ở /products/trending. */
  sold_count?: number;
}

export interface Option {
  id: string;
  name: string;
  price: number;
  is_default: boolean;
  available: boolean;
}

export interface OptionGroup {
  id: string;
  name: string;
  selection_type: 'SINGLE' | 'MULTI';
  required: boolean;
  min_select: number;
  max_select: number;
  options: Option[];
}

export interface ProductDetail extends ProductSummary {
  option_groups: OptionGroup[];
}

export interface StoreRef {
  id: string;
  name: string;
  address: string;
  is_open_now: boolean;
}

export interface SelectedOption {
  group_id: string;
  group_name: string;
  option_id: string;
  name: string;
  price: number;
}

export interface Pricing {
  subtotal: number;
  delivery_fee: number;
  delivery_fee_discount?: number;
  discount: number;
  points_discount?: number;
  total: number;
  currency: string;
}

export interface DeliveryAddress {
  address_line: string;
  latitude: number;
  longitude: number;
  note: string | null;
}

export interface Issue {
  code: string;
  message: string;
  item_id: string | null;
}

export type PromoType = 'PERCENT' | 'FIXED' | 'FREE_SHIP';
export type PromoStatus = 'ACTIVE' | 'UPCOMING' | 'EXPIRED' | 'EXHAUSTED';
export type Tier = 'MEMBER' | 'SILVER' | 'GOLD' | 'DIAMOND';

export interface Promotion {
  code: string;
  title: string;
  description: string | null;
  type?: PromoType;
  discount_percent?: number;
  discount_amount?: number | null;
  min_subtotal: number;
  max_discount: number | null;
  valid_from?: string | null;
  valid_to?: string | null;
  usage_limit?: number | null;
  per_user_limit?: number | null;
  used_count?: number;
  first_order_only?: boolean;
  fulfillment_type?: FulfillmentType | null;
  category_id?: string | null;
  min_tier?: Tier | null;
  image_url?: string | null;
  status?: PromoStatus;
  condition_text?: string | null;
}

export interface Voucher extends Promotion {
  usable: boolean;
  unusable_reason: string | null;
}

export interface AppliedPromotion {
  code: string;
  title: string | null;
  applied: boolean;
  discount: number;
  message: string | null;
}

export interface CartItem {
  id: string;
  product_id: string;
  product_name: string;
  size: string;
  size_label: string | null;
  options: SelectedOption[];
  quantity: number;
  unit_price: number | null;
  line_total: number | null;
  note: string | null;
  valid: boolean;
  issue_code: string | null;
}

export interface Cart {
  id: string;
  session_id: string | null;
  status: 'ACTIVE' | 'CHECKED_OUT';
  store: StoreRef | null;
  fulfillment_type: FulfillmentType | null;
  delivery_address: DeliveryAddress | null;
  items: CartItem[];
  item_count: number;
  pricing: Pricing;
  promotion: AppliedPromotion | null;
  delivery: {
    distance_km: number | null;
    deliverable: boolean;
    max_distance_km: number;
    duration_minutes?: number | null;
    route_source?: RouteSource;
    route?: RoutePoints | null;
  } | null;
  ready_to_checkout: boolean;
  issues: Issue[];
  scheduled_at?: string | null;
  points_available?: number;
  points_to_use?: number | null;
  updated_at: string;
}

export interface PaymentSummary {
  id: string;
  status: PaymentStatus;
  amount: number;
  failure_reason: string | null;
  expires_at: string;
}

export interface OrderItem {
  product_id: string;
  product_name: string;
  size: string;
  size_label: string;
  options: SelectedOption[];
  quantity: number;
  unit_price: number;
  line_total: number;
  note: string | null;
}

export interface Order {
  id: string;
  code: string;
  status: OrderStatus;
  status_label: string;
  payment_status: OrderPaymentStatus;
  store: StoreRef;
  fulfillment_type: FulfillmentType;
  delivery_address: DeliveryAddress | null;
  delivery_distance_km: number | null;
  customer: { name: string; phone: string };
  items: OrderItem[];
  pricing: Pricing;
  promo_code: string | null;
  note: string | null;
  scheduled_at?: string | null;
  is_scheduled?: boolean;
  delivery?: Delivery | null;
  review?: Review | null;
  user_id?: string | number | null;
  payment_expires_at: string;
  allowed_actions: ('PAY' | 'CANCEL')[];
  latest_payment: PaymentSummary | null;
  status_history: { status: OrderStatus; status_label: string; note: string | null; at: string }[];
  session_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  reference_type: 'BEVERAGE_ORDER';
  reference_id: string;
  amount: number;
  currency: string;
  payment_method: string;
  status: PaymentStatus;
  checkout_url: string | null;
  checkout_token: string | null;
  transaction_reference: string | null;
  failure_reason: string | null;
  expires_at: string;
  created_at: string;
  completed_at: string | null;
}


// ----- Tài khoản -----
export type Role = 'CUSTOMER' | 'ADMIN' | 'SHIPPER' | 'STORE';

export interface User {
  id: string | number;
  name: string;
  phone: string;
  email: string | null;
  role: Role;
  avatar_url: string | null;
  created_at: string;
}

export interface AuthResponse {
  token: string;
  expires_at: string;
  user: User;
}

export interface Address {
  id: string | number;
  label: string;
  address_line: string;
  latitude: number;
  longitude: number;
  receiver_name: string | null;
  receiver_phone: string | null;
  note: string | null;
  is_default: boolean;
}

export type AddressInput = Partial<Omit<Address, 'id'>> & { label: string; address_line: string; latitude: number; longitude: number };

export interface Loyalty {
  points: number;
  tier: Tier;
  tier_label: string;
  next_tier: Tier | null;
  points_to_next: number | null;
  history: { id: string | number; delta: number; reason: string; order_code: string | null; created_at: string }[];
}

export interface Review {
  id: string | number;
  order_id: string;
  order_code: string;
  user_name: string;
  stars: number;
  comment: string | null;
  shipper_stars: number | null;
  shipper_comment: string | null;
  created_at: string;
}

// ----- Giao hàng -----
export type DeliveryStatus = 'UNASSIGNED' | 'ASSIGNED' | 'PICKED_UP' | 'DELIVERED' | 'FAILED';

export interface Shipper {
  id: string | number;
  name: string;
  phone: string;
  avatar_url: string | null;
  vehicle_type: string | null;
  plate_number: string | null;
  rating: number | null;
  latitude: number | null;
  longitude: number | null;
  online: boolean;
}

export interface Delivery {
  status: DeliveryStatus;
  shipper: Shipper | null;
  assigned_at: string | null;
  picked_up_at: string | null;
  delivered_at: string | null;
  distance_km: number | null;
  eta_minutes: number | null;
  shipping_fee: number | null;
  failure_reason: string | null;
  pickup: { store_id: string; store_name: string; latitude: number; longitude: number };
  dropoff: {
    address_line: string;
    latitude: number;
    longitude: number;
    receiver_name: string | null;
    receiver_phone: string | null;
    note: string | null;
  };
}

export interface Tracking {
  order_id: string;
  order_code: string;
  status: OrderStatus;
  delivery: Delivery | null;
  shipper_location: { latitude: number; longitude: number; updated_at: string } | null;
  path: { latitude: number; longitude: number; at: string }[];
  events: { status: string; label: string; at: string }[];
  route?: RoutePoints | null;
  eta_minutes?: number | null;
  route_source?: RouteSource;
}

// ----- Tính năng mới (mục 11 của hợp đồng) -----
export interface PromoSuggestion {
  code: string;
  title: string;
  discount: number;
  condition_text?: string | null;
}

export interface PromoUpsell {
  code: string;
  title: string;
  add_more: number;
  discount_if_reached: number;
  condition_text?: string | null;
}

export interface PromoSuggestions {
  best: PromoSuggestion | null;
  usable: PromoSuggestion[];
  upsell: PromoUpsell[];
}

export interface Suggestions {
  reorder: { order_id: string; order_code: string; items_summary: string; total: number; store: StoreRef | null }[];
  favorites: ProductSummary[];
}

export interface RecentLocation {
  address_line: string;
  latitude: number;
  longitude: number;
  receiver_name: string | null;
  receiver_phone: string | null;
  last_used_at: string | null;
}

export interface AppNotification {
  id: string | number;
  type: string;
  title: string;
  body: string | null;
  order_id: string | null;
  order_code: string | null;
  read: boolean;
  created_at: string;
}

export interface StoreArea {
  city: string;
  districts: string[];
}

export interface StoreFilters {
  q: string;
  city: string;
  district: string;
  openNow: boolean;
  fulfillment: '' | FulfillmentType;
}
