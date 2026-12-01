import { getToken, setToken } from '../shared/session';
import type {
  Address,
  AddressInput,
  AuthResponse,
  Cart,
  Category,
  FulfillmentType,
  Loyalty,
  Order,
  Payment,
  ProductDetail,
  ProductSummary,
  Promotion,
  PromoSuggestions,
  RecentLocation,
  AppNotification,
  Review,
  SimulationResult,
  Store,
  StoreArea,
  StoreFilters,
  Suggestions,
  Tracking,
  User,
  Voucher,
} from './types';

const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

/** Lỗi trả về từ backend (RFC 7807 + code ổn định). */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details: Record<string, unknown> = {},
  ) {
    super(message);
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
}

export function newIdempotencyKey(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

// ----- Token đăng nhập -----
export { getToken, setToken };

// ----- Session khách (không cần đăng nhập) -----
const SESSION_KEY = 'hl_session_id';

export function getSessionId(): string {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = 'web-' + crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json', ...opts.headers };
  headers['X-Session-Id'] = getSessionId();
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Không kết nối được tới máy chủ sandbox.');
  }

  const text = await res.text();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    if (res.status === 401 && token && data?.code === 'UNAUTHENTICATED') {
      setToken(null);
      window.dispatchEvent(new Event('hl-auth-expired'));
    }
    throw new ApiError(
      res.status,
      data?.code ?? 'HTTP_' + res.status,
      data?.detail ?? res.statusText,
      data?.details ?? {},
    );
  }
  return data as T;
}

export const api = {
  // ----- Catalog -----
  stores: (lat?: number, lng?: number, f?: Partial<StoreFilters>) => {
    const qs = new URLSearchParams();
    if (lat != null && lng != null) {
      qs.set('lat', String(lat));
      qs.set('lng', String(lng));
    }
    if (f?.q?.trim()) qs.set('q', f.q.trim());
    if (f?.city) qs.set('city', f.city);
    if (f?.district) qs.set('district', f.district);
    if (f?.fulfillment) qs.set('fulfillment_type', f.fulfillment);
    if (f?.openNow) qs.set('open_now', 'true');
    const s = qs.toString();
    return request<Store[]>('/api/v1/beverage/stores' + (s ? `?${s}` : ''));
  },
  storeAreas: () => request<StoreArea[]>('/api/v1/beverage/store-areas'),
  trending: (storeId?: string, limit = 10) =>
    request<ProductSummary[]>(
      `/api/v1/beverage/products/trending?limit=${limit}` + (storeId ? `&store_id=${encodeURIComponent(storeId)}` : ''),
    ),
  promoSuggestions: (cartId: string) =>
    request<PromoSuggestions>(`/api/v1/beverage/carts/${cartId}/promotions`),
  cartFromOrder: (body: { order_id: string; fulfillment_type?: FulfillmentType; store_id?: string }) =>
    request<Cart>('/api/v1/beverage/carts/from-order', { method: 'POST', body }),
  suggestions: () => request<Suggestions>('/api/v1/me/suggestions'),
  recentLocations: (limit = 5) => request<RecentLocation[]>(`/api/v1/me/recent-locations?limit=${limit}`),
  notifications: (limit = 20) => request<AppNotification[]>(`/api/v1/me/notifications?limit=${limit}`),
  markNotificationRead: (id: string | number) =>
    request<null>(`/api/v1/me/notifications/${id}/read`, { method: 'POST' }),
  markAllNotificationsRead: () => request<null>('/api/v1/me/notifications/read-all', { method: 'POST' }),
  categories: () => request<Category[]>('/api/v1/beverage/categories'),
  products: (params: { categoryId?: string; q?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.categoryId) qs.set('category_id', params.categoryId);
    if (params.q) qs.set('q', params.q);
    const s = qs.toString();
    return request<ProductSummary[]>('/api/v1/beverage/products' + (s ? `?${s}` : ''));
  },
  product: (id: string) => request<ProductDetail>(`/api/v1/beverage/products/${encodeURIComponent(id)}`),
  promotions: () => request<Promotion[]>('/api/v1/beverage/promotions'),

  // ----- Cart -----
  createCart: (body: { store_id?: string; fulfillment_type?: FulfillmentType }) =>
    request<Cart>('/api/v1/beverage/carts', {
      method: 'POST',
      body: { ...body, session_id: getSessionId() },
    }),
  getCart: (id: string) => request<Cart>(`/api/v1/beverage/carts/${id}`),
  updateCart: (
    id: string,
    body: {
      store_id?: string;
      fulfillment_type?: FulfillmentType;
      /** ISO-8601; null = nhận ngay. */
      scheduled_at?: string | null;
      /** Bội số của 100; 0 = không dùng điểm. */
      points_to_use?: number;
      delivery_address?: { address_line: string; latitude: number; longitude: number; note?: string; receiver_name?: string; receiver_phone?: string };
    },
  ) => request<Cart>(`/api/v1/beverage/carts/${id}`, { method: 'PATCH', body }),
  addItem: (
    cartId: string,
    body: { product_id: string; size?: string; options?: string[]; quantity?: number; note?: string },
  ) => request<Cart>(`/api/v1/beverage/carts/${cartId}/items`, { method: 'POST', body }),
  updateItem: (
    cartId: string,
    itemId: string,
    body: { size?: string; options?: string[]; quantity?: number; note?: string },
  ) => request<Cart>(`/api/v1/beverage/carts/${cartId}/items/${itemId}`, { method: 'PATCH', body }),
  removeItem: (cartId: string, itemId: string) =>
    request<Cart>(`/api/v1/beverage/carts/${cartId}/items/${itemId}`, { method: 'DELETE' }),
  applyPromo: (cartId: string, code: string) =>
    request<Cart>(`/api/v1/beverage/carts/${cartId}/promotion`, { method: 'POST', body: { code } }),
  removePromo: (cartId: string) =>
    request<Cart>(`/api/v1/beverage/carts/${cartId}/promotion`, { method: 'DELETE' }),

  // ----- Orders -----
  createOrder: (
    body: { cart_id: string; customer: { name: string; phone: string }; expected_total: number; note?: string; scheduled_at?: string | null },
    idempotencyKey: string,
  ) =>
    request<Order>('/api/v1/beverage/orders', {
      method: 'POST',
      body,
      headers: { 'Idempotency-Key': idempotencyKey },
    }),
  order: (id: string) => request<Order>(`/api/v1/beverage/orders/${id}`),
  ordersBySession: () =>
    request<Order[]>(`/api/v1/beverage/orders?session_id=${encodeURIComponent(getSessionId())}`),
  orderByCode: (code: string) =>
    request<Order[]>(`/api/v1/beverage/orders?code=${encodeURIComponent(code)}`),
  cancelOrder: (id: string, reason?: string) =>
    request<Order>(`/api/v1/beverage/orders/${id}/cancel`, { method: 'POST', body: { reason } }),

  // ----- Payments -----
  createPayment: (orderId: string, idempotencyKey: string) =>
    request<Payment>('/api/v1/payments', {
      method: 'POST',
      body: { reference_type: 'BEVERAGE_ORDER', reference_id: orderId },
      headers: { 'Idempotency-Key': idempotencyKey },
    }),
  payment: (id: string) => request<Payment>(`/api/v1/payments/${id}`),
  simulatePayment: (id: string, result: SimulationResult, checkoutToken: string) =>
    request<Payment>(`/api/v1/sandbox/payments/${id}/simulate`, {
      method: 'POST',
      body: { result, checkout_token: checkoutToken },
    }),

  // ----- Tài khoản -----
  register: (body: { name: string; phone: string; password: string; email?: string }) =>
    request<AuthResponse>('/api/v1/auth/register', { method: 'POST', body }),
  login: (body: { phone: string; password: string }) =>
    request<AuthResponse>('/api/v1/auth/login', { method: 'POST', body }),
  logout: () => request<null>('/api/v1/auth/logout', { method: 'POST' }),
  me: () => request<User>('/api/v1/auth/me'),

  addresses: () => request<Address[]>('/api/v1/me/addresses'),
  createAddress: (body: AddressInput) => request<Address>('/api/v1/me/addresses', { method: 'POST', body }),
  updateAddress: (id: string | number, body: Partial<AddressInput>) =>
    request<Address>(`/api/v1/me/addresses/${id}`, { method: 'PATCH', body }),
  deleteAddress: (id: string | number) => request<null>(`/api/v1/me/addresses/${id}`, { method: 'DELETE' }),

  loyalty: () => request<Loyalty>('/api/v1/me/loyalty'),
  vouchers: () => request<Voucher[]>('/api/v1/me/vouchers'),
  myOrders: () => request<Order[]>('/api/v1/me/orders'),

  tracking: (orderId: string) => request<Tracking>(`/api/v1/beverage/orders/${orderId}/tracking`),
  review: (
    orderId: string,
    body: { stars: number; comment?: string; shipper_stars?: number; shipper_comment?: string },
  ) => request<Review>(`/api/v1/beverage/orders/${orderId}/review`, { method: 'POST', body }),
  reviews: (productId: string) =>
    request<Review[]>(`/api/v1/beverage/reviews?product_id=${encodeURIComponent(productId)}`),
};

// ----- Thông báo lỗi tiếng Việt -----
const ERROR_TEXT: Record<string, string> = {
  PROMO_NOT_FOUND: 'Mã ưu đãi không tồn tại. Vui lòng kiểm tra lại mã.',
  PROMO_EXPIRED: 'Mã ưu đãi đã hết hạn.',
  PROMO_NOT_STARTED: 'Mã ưu đãi chưa đến thời gian áp dụng.',
  PROMO_EXHAUSTED: 'Mã ưu đãi đã hết lượt sử dụng.',
  PROMO_MIN_SUBTOTAL: 'Đơn hàng chưa đạt giá trị tối thiểu để dùng mã này.',
  PROMO_FIRST_ORDER_ONLY: 'Mã này chỉ dành cho đơn hàng đầu tiên của tài khoản.',
  PROMO_WRONG_FULFILLMENT: 'Mã không áp dụng cho hình thức nhận hàng hiện tại (tự đến lấy hoặc giao hàng).',
  PROMO_TIER_REQUIRED: 'Mã này dành cho hạng thành viên cao hơn hạng hiện tại của bạn.',
  PROMO_USER_LIMIT: 'Bạn đã dùng hết số lượt cho mã này.',
  PROMO_NO_ELIGIBLE_ITEMS: 'Giỏ hàng chưa có món thuộc nhóm được áp dụng mã này.',
  SCHEDULED_TOO_SOON: 'Giờ hẹn phải sau thời điểm hiện tại ít nhất 15 phút.',
  SCHEDULED_TOO_FAR: 'Chỉ đặt hẹn giờ được trong vòng 7 ngày tới.',
  SCHEDULED_STORE_CLOSED: 'Cửa hàng không mở cửa vào giờ này. Vui lòng chọn giờ khác.',
  NOT_ENOUGH_POINTS: 'Bạn không đủ điểm để dùng số điểm này.',
  POINTS_LIMIT_EXCEEDED: 'Chỉ được dùng điểm để giảm tối đa 50% giá trị đơn hàng.',
  POINTS_REQUIRE_LOGIN: 'Vui lòng đăng nhập để dùng điểm.',
  UNAUTHENTICATED: 'Bạn cần đăng nhập để thực hiện thao tác này.',
  FORBIDDEN_ROLE: 'Tài khoản của bạn không có quyền thực hiện thao tác này.',
  NETWORK_ERROR: 'Không kết nối được tới máy chủ. Vui lòng thử lại.',
  INVALID_CREDENTIALS: 'Số điện thoại hoặc mật khẩu không đúng.',
  PHONE_ALREADY_REGISTERED: 'Số điện thoại này đã được đăng ký.',
  PHONE_TAKEN: 'Số điện thoại này đã được đăng ký.',
  NOT_ORDER_OWNER: 'Chỉ chủ đơn hàng mới đánh giá được đơn này.',
  ORDER_NOT_COMPLETED: 'Chỉ đánh giá được đơn đã hoàn tất.',
  JOB_INVALID_STATE: 'Đơn không ở trạng thái phù hợp.',
  ALREADY_REVIEWED: 'Bạn đã đánh giá đơn hàng này rồi.',
};

/** Câu lỗi tiếng Việt cho người dùng: ưu tiên bảng mã lỗi, rồi mới tới thông báo của backend. */
export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    const base = ERROR_TEXT[e.code];
    if (base) {
      const min = e.details?.min_subtotal;
      return e.code === 'PROMO_MIN_SUBTOTAL' && typeof min === 'number'
        ? `Đơn hàng cần tạm tính từ ${new Intl.NumberFormat('vi-VN').format(min)}đ để dùng mã này.`
        : base;
    }
    return e.message;
  }
  return e instanceof Error ? e.message : String(e);
}

