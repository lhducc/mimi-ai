import type { Reminder } from '@/shared/types/services'
import type { Profile } from '@/features/account/types'

let authenticationGeneration = 0
let token = ''
try {
  token = sessionStorage.getItem('mimi.session.token') ?? ''
} catch {
  /* Keep this session in memory. */
}
export function businessSessionToken() {
  return token
}
export function hasBusinessSession() {
  return Boolean(token)
}
export function clearBusinessSession() {
  authenticationGeneration += 1
  token = ''
  try {
    sessionStorage.removeItem('mimi.session.token')
  } catch {
    /* The in-memory session is cleared. */
  }
}
export async function businessRequest<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const requestToken = token
  const response = await fetch(`/api/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${requestToken}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!response.ok) {
    if (
      response.status === 401 &&
      requestToken &&
      requestToken === token &&
      !path.startsWith('/auth/')
    ) {
      clearBusinessSession()
      window.dispatchEvent(new Event('mimi-session-expired'))
    }
    const result = await response.json().catch(() => null)
    throw new Error(result?.error?.message ?? 'Chưa kết nối được MiMi. Bạn thử lại nhé.')
  }
  return response.status === 204 ? (undefined as T) : response.json()
}
export async function authenticateBusiness(phone: string, password: string, register: boolean) {
  const attempt = ++authenticationGeneration
  const result = await businessRequest<{ accessToken: string; profile: Profile }>(
    `/auth/${register ? 'register' : 'login'}`,
    'POST',
    { phone, password },
  )
  if (attempt !== authenticationGeneration) throw new Error('Phiên đăng nhập đã thay đổi.')
  token = result.accessToken
  try {
    sessionStorage.setItem('mimi.session.token', token)
  } catch {
    /* This session remains usable in memory. */
  }
  return result.profile
}

export async function loadReminders() {
  const result: Reminder[] = []
  for (let offset = 0; ; offset += 100) {
    const page = await businessRequest<Reminder[]>(`/me/reminders?limit=100&offset=${offset}`)
    result.push(...page)
    if (page.length < 100) return result
  }
}
