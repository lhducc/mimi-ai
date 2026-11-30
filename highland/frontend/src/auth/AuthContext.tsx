import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, getToken, setToken } from '../api/client';
import type { User } from '../api/types';
import { setStoredUser } from '../shared/session';

interface AuthContextValue {
  user: User | null;
  /** Đang kiểm tra token đã lưu. */
  loading: boolean;
  login: (phone: string, password: string) => Promise<User>;
  register: (body: { name: string; phone: string; password: string; email?: string }) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(() => !!getToken());

  useEffect(() => {
    if (!getToken()) return;
    api
      .me()
      .then((u) => { setStoredUser(u); setUser(u); })
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener('hl-auth-expired', onExpired);
    return () => window.removeEventListener('hl-auth-expired', onExpired);
  }, []);

  const login = useCallback(async (phone: string, password: string) => {
    const res = await api.login({ phone, password });
    setToken(res.token);
    setStoredUser(res.user);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(async (body: { name: string; phone: string; password: string; email?: string }) => {
    const res = await api.register(body);
    setToken(res.token);
    setStoredUser(res.user);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // Token đã hết hạn: vẫn đăng xuất phía trình duyệt.
    }
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
