/** Đăng nhập dùng chung cho cả 4 khu vực. Mỗi khu vực bọc app của mình bằng AuthProvider. */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, getToken, setToken } from '../api/client';
import type { Role, User } from '../api/types';

interface AuthValue {
  user: User | null;
  loading: boolean;
  login: (phone: string, password: string) => Promise<User>;
  register: (body: { name: string; phone: string; password: string; email?: string }) => Promise<User>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AuthValue | null>(null);

/** Vai trò nào vào khu vực nào. Đăng nhập xong tự chuyển tới đây. */
export const HOME_BY_ROLE: Record<Role, string> = {
  CUSTOMER: '/',
  STAFF: '/quay/',
  DRIVER: '/tai-xe/',
  ADMIN: '/admin/',
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      setUser(await api.me());
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo<AuthValue>(
    () => ({
      user,
      loading,
      login: async (phone, password) => {
        const r = await api.login(phone, password);
        setToken(r.token);
        setUser(r.user);
        return r.user;
      },
      register: async (body) => {
        const r = await api.register(body);
        setToken(r.token);
        setUser(r.user);
        return r.user;
      },
      logout: async () => {
        try {
          await api.logout();
        } catch {
          /* token có thể đã hết hạn */
        }
        setToken(null);
        setUser(null);
      },
      refresh,
    }),
    [user, loading, refresh],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth phải nằm trong AuthProvider');
  return v;
}
