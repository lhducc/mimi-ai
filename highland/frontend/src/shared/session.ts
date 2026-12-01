// Phiên đăng nhập dùng chung cho cả 4 khu vực (khách `/`, admin `/admin/`, shipper `/shipper/`, quán `/quan/`).
// Cùng origin nên cùng localStorage: một token, một user.

export type Role = 'CUSTOMER' | 'ADMIN' | 'SHIPPER' | 'STORE';

export const TOKEN_KEY = 'hl_token';
export const USER_KEY = 'hl_user';

export const getToken = (): string | null => localStorage.getItem(TOKEN_KEY);

/** Đặt token; `null` xóa luôn user đã lưu. */
export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}

export function getStoredUser<U = { role: Role; name: string }>(): U | null {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  } catch {
    return null;
  }
}

export function setStoredUser(user: unknown) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

/** Trang chủ của từng vai trò (đường dẫn tuyệt đối, đổi khu vực bằng tải lại trang). */
export function homeForRole(role: Role | string | undefined | null): string {
  if (role === 'ADMIN') return '/admin/';
  if (role === 'SHIPPER') return '/shipper/';
  if (role === 'STORE') return '/quan/';
  return '/';
}

/** Chuyển về trang đăng nhập chung, nhớ trang đang xem để quay lại. */
export function redirectToLogin() {
  const next = window.location.pathname + window.location.search;
  window.location.replace(`/dang-nhap?next=${encodeURIComponent(next)}`);
}
