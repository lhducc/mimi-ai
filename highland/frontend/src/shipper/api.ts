import { getToken, setToken } from '../shared/session';
import type { AuthResponse, Earnings, Job, Me, Shipper, User } from './types';

const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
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
    throw new ApiError(0, 'NETWORK_ERROR', 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.');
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

export const api = {
  login: (phone: string, password: string) => request<AuthResponse>('/api/v1/auth/login', 'POST', { phone, password }, false),
  logout: () => request<void>('/api/v1/auth/logout', 'POST'),
  authMe: () => request<User>('/api/v1/auth/me'),
  me: () => request<Me>('/api/v1/shipper/me'),
  setOnline: (online: boolean) => request<Shipper>('/api/v1/shipper/me/status', 'PATCH', { online }),
  sendLocation: (latitude: number, longitude: number) =>
    request<void>('/api/v1/shipper/me/location', 'POST', { latitude, longitude }),
  jobs: (scope: 'available' | 'active' | 'history') => request<Job[]>(`/api/v1/shipper/jobs?scope=${scope}`),
  accept: (id: string) => request<Job>(`/api/v1/shipper/jobs/${id}/accept`, 'POST'),
  pickup: (id: string) => request<Job>(`/api/v1/shipper/jobs/${id}/pickup`, 'POST'),
  deliver: (id: string, codCollected: boolean) =>
    request<Job>(`/api/v1/shipper/jobs/${id}/deliver`, 'POST', { cod_collected: codCollected }),
  fail: (id: string, reason: string) => request<Job>(`/api/v1/shipper/jobs/${id}/fail`, 'POST', { reason }),
  earnings: (from: string, to: string) =>
    request<Earnings>(`/api/v1/shipper/earnings?from=${from}&to=${to}`),
};
