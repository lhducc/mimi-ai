import { businessSessionToken } from '@/shared/lib/businessApi'
import { useEffect, useRef, useState } from 'react'
import ui from '@/shared/ui/BookingFlow.module.css'

export type CinemaHold = {
  id: number
  reference: string
  status: 'PENDING_PAYMENT' | 'EXPIRED' | 'CANCELLED' | 'CONFIRMED'
  showtimeId: number
  movieId: number
  movieTitle: string
  cinemaName: string
  seats: { label: string; price: number }[]
  holdExpiresAt: string
}
type Selection = { branchId: string; movieId: string; sessionId: string; seats: string[] }
const messages: Record<string, string> = {
  SEAT_UNAVAILABLE: 'Có ghế không còn trống. Bạn quay lại chọn ghế khác nhé.',
  SEAT_TAKEN: 'Ghế vừa được người khác giữ. Bạn chọn ghế khác nhé.',
  HOLD_STATUS_UNKNOWN:
    'Chưa xác nhận được kết quả giữ ghế. Bấm kiểm tra trạng thái trước khi thử lại.',
  CANCEL_EXISTING_HOLD_FIRST: 'Bạn huỷ lượt giữ ghế hiện tại trước khi giữ lựa chọn mới nhé.',
  SHOWTIME_UNAVAILABLE: 'Suất này không còn mở bán. Bạn chọn lại suất nhé.',
  SANDBOX_UNAVAILABLE: 'Chưa kết nối được rạp. Bạn thử kiểm tra trạng thái lại nhé.',
}
async function api<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api/cinema/holds${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'same-origin',
    headers: {
      Authorization: `Bearer ${businessSessionToken()}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(18000),
  })
  const data = await response.json()
  if (!response.ok)
    throw new Error(typeof data.detail === 'string' ? data.detail : 'SANDBOX_UNAVAILABLE')
  return data as T
}

export function CinemaHoldPanel({
  selection,
  onChange,
}: {
  selection: Selection
  onChange: (hold: CinemaHold | null) => void
}) {
  const [enabled, setEnabled] = useState(false)
  const [hold, setHold] = useState<CinemaHold | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const attempt = useRef<{ signature: string; id: string } | null>(null)
  const signature = JSON.stringify(selection)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    void api<{ enabled: boolean }>('/config')
      .then(async (config) => {
        if (!mounted.current) return
        setEnabled(config.enabled)
        if (config.enabled) {
          const current = await api<CinemaHold | null>('/current')
          if (mounted.current) setHold(current)
        }
      })
      .catch(() => {})
    return () => {
      mounted.current = false
    }
  }, [])
  useEffect(() => onChange(hold), [hold, onChange])
  useEffect(() => {
    if (!hold || hold.status !== 'PENDING_PAYMENT') return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    const poll = setInterval(() => {
      void api<CinemaHold | null>('/current')
        .then((current) => {
          if (mounted.current) setHold(current)
        })
        .catch(() => {})
    }, 5000)
    return () => {
      clearInterval(timer)
      clearInterval(poll)
    }
  }, [hold])
  async function perform(action: 'hold' | 'cancel' | 'refresh') {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      let current: CinemaHold | null
      if (action === 'hold') {
        if (attempt.current?.signature !== signature)
          attempt.current = { signature, id: crypto.randomUUID() }
        current = await api<CinemaHold>('', { ...selection, requestId: attempt.current.id })
      } else if (action === 'cancel' && hold) {
        current = await api<CinemaHold>(`/${hold.id}/cancel`, {})
        attempt.current = null
      } else current = await api<CinemaHold | null>('/current')
      if (mounted.current) {
        setHold(current)
        setNow(Date.now())
      }
    } catch (failure) {
      if (mounted.current)
        setError(
          failure instanceof Error
            ? (messages[failure.message] ?? 'Chưa giữ được ghế. Bạn kiểm tra lại trạng thái nhé.')
            : 'Chưa giữ được ghế.',
        )
    } finally {
      if (mounted.current) setBusy(false)
    }
  }
  const seconds = hold ? Math.max(0, Math.ceil((Date.parse(hold.holdExpiresAt) - now) / 1000)) : 0
  const pending = hold?.status === 'PENDING_PAYMENT' && seconds > 0
  if (!enabled) return null
  return (
    <section className={`${ui.panel} ${ui.stack}`} aria-label="Giữ ghế tại Cinestar">
      <h2>
        {pending
          ? 'Ghế đang được giữ'
          : hold?.status === 'CANCELLED'
            ? 'Đã huỷ giữ ghế'
            : hold?.status === 'EXPIRED' || (hold && !seconds)
              ? 'Đã hết hạn giữ ghế'
              : 'Giữ ghế tại Cinestar'}
      </h2>
      {pending ? (
        <>
          <p>
            {hold.movieTitle} · {hold.cinemaName}
          </p>
          <p>
            <strong>{hold.reference}</strong> · {hold.seats.map((seat) => seat.label).join(', ')}
          </p>
          <p role="timer" aria-label="Thời gian giữ ghế còn lại">
            Còn {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
          </p>
          <p className={ui.muted}>Chưa thanh toán hoặc phát hành vé. Ghế tự nhả khi hết hạn.</p>
          <button className="soft-button" disabled={busy} onClick={() => void perform('cancel')}>
            {busy ? 'Đang xử lý…' : 'Huỷ giữ ghế'}
          </button>
        </>
      ) : (
        <>
          <p className={ui.muted}>
            Giữ các ghế đã chọn trong 5 phút để kiểm tra trước khi thanh toán. Chưa bị tính phí.
          </p>
          <button
            className="primary-button"
            disabled={busy || !selection.seats.length}
            onClick={() => void perform('hold')}
          >
            {busy ? 'Đang giữ ghế…' : 'Giữ ghế 5 phút'}
          </button>
        </>
      )}
      {error && (
        <p className={ui.error} role="alert">
          {error}
        </p>
      )}
      <button className="text-button" disabled={busy} onClick={() => void perform('refresh')}>
        Kiểm tra trạng thái giữ ghế
      </button>
    </section>
  )
}
