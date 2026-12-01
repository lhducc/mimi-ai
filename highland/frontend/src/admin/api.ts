import { getStoredUser, getToken, setStoredUser, setToken } from '../shared/session';
// Client API admin: Bearer token (ADMIN), JSON snake_case. Dùng chung phiên đăng nhập với các khu vực khác qua ../shared/session.ts.

export interface User {
  id: string | number;
  name: string;
  phone: string;
  email?: string | null;
  role: 'CUSTOMER' | 'ADMIN' | 'SHIPPER';
  avatar_url?: string | null;
}

// Token và user dùng chung với khu vực khách và shipper (xem ../shared/session.ts).
export const auth = {
  token: getToken,
  user: (): User | null => getStoredUser<User>(),
  save(token: string, user: User) {
    setToken(token);
    setStoredUser(user);
  },
  clear() {
    setToken(null);
  },
};

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const CODE_MESSAGES: Record<string, string> = {
  UNAUTHENTICATED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  FORBIDDEN_ROLE: 'Tài khoản không có quyền quản trị.',
  IN_USE: 'Mục này đang được sử dụng nên không thể xóa. Hãy chuyển sang ngừng hoạt động.',
};

type Query = Record<string, string | number | boolean | null | undefined>;

export function qs(params?: Query): string {
  if (!params) return '';
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') u.set(k, String(v));
  }
  const s = u.toString();
  return s ? `?${s}` : '';
}

async function request<T>(method: string, path: string, body?: unknown, isForm = false): Promise<T> {
  const headers: Record<string, string> = {};
  const token = auth.token();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Không kết nối được máy chủ (http://localhost:8080).', 'NETWORK');
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!res.ok) {
    const d = (data ?? {}) as Record<string, unknown>;
    const code = typeof d.code === 'string' ? d.code : undefined;
    const msg =
      (code && CODE_MESSAGES[code]) ||
      (typeof d.detail === 'string' && d.detail) ||
      (typeof d.message === 'string' && d.message) ||
      (typeof d.title === 'string' && d.title) ||
      `Lỗi ${res.status}`;
    if (res.status === 401 && path !== '/api/v1/auth/login') {
      auth.clear();
      window.dispatchEvent(new Event('hl-unauthorized'));
    }
    throw new ApiError(res.status, msg, code);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string, params?: Query) => request<T>('GET', path + qs(params)),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body ?? {}),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body ?? {}),
  del: <T>(path: string) => request<T>('DELETE', path),
  upload: async (file: File): Promise<string> => {
    const fd = new FormData();
    fd.append('file', file);
    const r = await request<{ url: string }>('POST', '/api/v1/admin/uploads', fd, true);
    return r.url;
  },
};

export const A = '/api/v1/admin';

/** Chuẩn hóa response danh sách: mảng thuần hoặc {items, total}. */
export function items<T>(r: unknown): T[] {
  if (Array.isArray(r)) return r as T[];
  const o = r as { items?: T[]; content?: T[] } | null;
  return o?.items ?? o?.content ?? [];
}
export function totalOf(r: unknown, fallback = 0): number {
  if (Array.isArray(r)) return r.length;
  const o = r as { total?: number; totalElements?: number } | null;
  return o?.total ?? o?.totalElements ?? fallback;
}

export async function logout() {
  try {
    await api.post('/api/v1/auth/logout');
  } catch {
    /* bỏ qua */
  }
  auth.clear();
  window.location.assign('/dang-nhap');
}

// ---------- Kiểu dữ liệu (theo contract v2) ----------
export interface Shipper {
  id: string | number;
  name: string;
  phone: string;
  avatar_url?: string | null;
  vehicle_type?: string | null;
  plate_number?: string | null;
  rating?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  online?: boolean;
  active?: boolean;
  jobs_today?: number;
  jobs_total?: number;
}

export interface Delivery {
  status: 'UNASSIGNED' | 'ASSIGNED' | 'PICKED_UP' | 'DELIVERED' | 'FAILED';
  shipper?: Shipper | null;
  assigned_at?: string | null;
  picked_up_at?: string | null;
  delivered_at?: string | null;
  distance_km?: number | null;
  eta_minutes?: number | null;
  shipping_fee?: number | null;
  failure_reason?: string | null;
  pickup?: { store_id: string; store_name: string; latitude: number; longitude: number } | null;
  dropoff?: {
    address_line: string;
    latitude: number;
    longitude: number;
    receiver_name?: string | null;
    receiver_phone?: string | null;
    note?: string | null;
  } | null;
}

export interface OrderItem {
  product_id?: string;
  product_name: string;
  size_label?: string | null;
  size?: string;
  options?: { name: string; price?: number }[];
  quantity: number;
  unit_price?: number;
  line_total?: number;
  note?: string | null;
}

export interface Order {
  id: string | number;
  code: string;
  status: string;
  status_label?: string;
  payment_status?: string;
  store?: { id: string; name: string; address?: string } | null;
  fulfillment_type: 'PICKUP' | 'DELIVERY';
  delivery_address?: { address_line: string; latitude?: number; longitude?: number; note?: string | null } | null;
  customer?: { name: string; phone: string } | null;
  items?: OrderItem[];
  pricing?: {
    subtotal: number;
    delivery_fee: number;
    delivery_fee_discount?: number;
    discount: number;
    total: number;
  };
  promo_code?: string | null;
  note?: string | null;
  latest_payment?: {
    id?: string;
    status: string;
    amount: number;
    payment_method?: string;
    failure_reason?: string | null;
    transaction_reference?: string | null;
    completed_at?: string | null;
  } | null;
  payment?: {
    status: string;
    amount: number;
    payment_method?: string;
    failure_reason?: string | null;
    transaction_reference?: string | null;
  } | null;
  status_history?: { status: string; status_label?: string; note?: string | null; at: string }[];
  delivery?: Delivery | null;
  created_at: string;
}
