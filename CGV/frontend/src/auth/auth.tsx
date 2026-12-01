import { createContext, useContext, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Navigate, useLocation } from 'react-router-dom'
import { api, type Role, type UserInfo } from '../api/client'

interface AuthValue {
  user: UserInfo | null
  loading: boolean
  login: (email: string, password: string) => Promise<UserInfo>
  register: (data: {
    email: string
    password: string
    fullName: string
    phone?: string
  }) => Promise<UserInfo>
  logout: () => Promise<void>
}

const Ctx = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const me = useQuery({
    queryKey: ['me'],
    queryFn: async () => (await api<UserInfo | undefined>('/api/auth/me')) ?? null,
    staleTime: 60_000,
  })
  const done = (u: UserInfo) => {
    qc.clear()
    qc.setQueryData(['me'], u)
    return u
  }
  const loginM = useMutation({
    mutationFn: (b: { email: string; password: string }) =>
      api<UserInfo>('/api/auth/login', { method: 'POST', json: b }),
  })
  const regM = useMutation({
    mutationFn: (b: object) => api<UserInfo>('/api/auth/register', { method: 'POST', json: b }),
  })

  const value: AuthValue = {
    user: me.data ?? null,
    loading: me.isLoading,
    login: async (email, password) => done(await loginM.mutateAsync({ email, password })),
    register: async (data) => done(await regM.mutateAsync(data)),
    logout: async () => {
      await api('/api/auth/logout', { method: 'POST' })
      qc.clear()
      qc.setQueryData(['me'], null)
    },
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const v = useContext(Ctx)
  if (!v) throw new Error('AuthProvider missing')
  return v
}

export function RequireAuth({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { user, loading } = useAuth()
  const loc = useLocation()
  if (loading)
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-mute">Đang kiểm tra phiên đăng nhập…</div>
    )
  if (!user)
    return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="display text-3xl">Không có quyền truy cập</h1>
        <p className="mt-3 text-mute">
          Tài khoản {user.email} ({user.role}) không được phép mở trang này.
        </p>
      </div>
    )
  }
  return <>{children}</>
}
