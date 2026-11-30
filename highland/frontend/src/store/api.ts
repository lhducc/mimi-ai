import { getToken, setToken } from '../shared/session';

const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
  /** Mất mạng hoặc máy chủ không phản hồi (khác với lỗi nghiệp vụ). */
  get network() {
    return this.status === 0 || this.status >= 502;
  }
}

export { getToken, setToken };

let onUnauthorized: () => void = () => {};
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

async function request<T>(path: string, method = 'GET', body?: unknown, auth = true): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Mất kết nối máy chủ');
  }
  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!res.ok) {
    const d = (data ?? {}) as { code?: string; detail?: string; title?: string; message?: string };
    const err = new ApiError(res.status, d.code ?? `HTTP_${res.status}`, d.detail ?? d.message ?? d.title ?? `Lỗi ${res.status}`);
    if (res.status === 401 && auth && err.code !== 'INVALID_CREDENTIALS') onUnauthorized();
    throw err;
  }
  return data as T;
}

export interface User {
  id: string | number;
  name: string;
  phone: string;
  role: string;
}

export interface OrderItem {
  product_id?: string;
  product_name: string;
  size_label?: string | null;
  size?: string;
  options?: { name: string }[];
  quantity: number;
  line_total?: number;
  note?: string | null;
}

export interface StoreOrder {
  id: string;
  code: string;
  status: string;
  fulfillment_type: 'PICKUP' | 'DELIVERY';
  customer?: { name: string; phone?: string } | null;
  items?: OrderItem[];
  pricing?: { total: number };
  note?: string | null;
  created_at: string;
  delivery?: { status?: string; shipper?: { name: string } | null } | null;
}

export interface StoreMe {
  user?: User;
  store: { id: string; name: string; address?: string };
  on_duty: boolean;
  today: { new_orders: number; preparing: number; ready: number; completed: number; revenue: number };
}

export type Scope = 'new' | 'preparing' | 'ready';

export interface ProductRow {
  id: string;
  name: string;
  available: boolean;
}

const list = <T>(r: T[] | { items?: T[] }): T[] => (Array.isArray(r) ? r : (r.items ?? []));

export const api = {
  authMe: () => request<User>('/api/v1/auth/me'),
  logout: () => request<void>('/api/v1/auth/logout', 'POST'),
  me: () => request<StoreMe>('/api/v1/store/me'),
  setDuty: (on_duty: boolean) => request<StoreMe>('/api/v1/store/me/duty', 'POST', { on_duty }),
  orders: (scope: Scope) => request<StoreOrder[] | { items?: StoreOrder[] }>(`/api/v1/store/orders?scope=${scope}`).then(list),
  accept: (id: string) => request<StoreOrder>(`/api/v1/store/orders/${id}/accept`, 'POST'),
  ready: (id: string) => request<StoreOrder>(`/api/v1/store/orders/${id}/ready`, 'POST'),
  reject: (id: string, reason: string) => request<StoreOrder>(`/api/v1/store/orders/${id}/reject`, 'POST', { reason }),
  setAvailable: (productId: string, available: boolean) =>
    request<ProductRow>(`/api/v1/store/products/${encodeURIComponent(productId)}`, 'PATCH', { available }),
  products: () => request<ProductRow[] | { items?: ProductRow[] }>('/api/v1/beverage/products').then(list),
};
