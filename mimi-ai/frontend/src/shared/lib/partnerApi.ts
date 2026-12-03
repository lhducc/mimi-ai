import { businessSessionToken } from '@/shared/lib/businessApi'
export type PartnerOrder = {
  partner: 'highlands' | 'futa'
  id: string
  code: string
  status: string
  paymentStatus: string
  total: number
  checkoutUrl: string | null
  canCancel?: boolean
}
type PartnerSession = {
  scope: string
  highlandsRevision: number
  orders: (PartnerOrder & { requestId: string })[]
}
let sessionPromise: Promise<PartnerSession> | undefined
let resetPromise: Promise<unknown> = Promise.resolve()
let generation = 0
let needsReset = false

export const livePartners = import.meta.env.VITE_MIMI_PARTNER_MODE !== 'fixture'

export class PartnerApiError extends Error {
  constructor(public code: string) {
    super(partnerMessage(code))
  }
}
export function partnerMessage(code: string) {
  const messages: Record<string, string> = {
    UNAUTHORIZED: 'Bạn đăng nhập để sử dụng dịch vụ nhé.',
    PARTNER_UNAVAILABLE: 'Chưa kết nối được dịch vụ. Bạn thử lại nhé.',
    PARTNER_SESSION_EXPIRED: 'Phiên đặt dịch vụ đã hết hạn. Bạn mở lại dịch vụ nhé.',
    STALE_REVISION: 'Lựa chọn đã thay đổi ở phiên khác. Bạn mở lại dịch vụ để kiểm tra nhé.',
    STALE_CART: 'Giỏ đã thay đổi. Bạn mở lại dịch vụ để kiểm tra món trước khi gửi đơn nhé.',
    PRICE_CHANGED: 'Giá đã thay đổi. Bạn kiểm tra và xác nhận lại tổng tiền nhé.',
    SEAT_TAKEN: 'Chỗ vừa có người khác giữ. Bạn chọn lại chỗ nhé.',
    HOLD_EXPIRED: 'Thời gian giữ chỗ đã hết. Bạn quay lại chọn chỗ nhé.',
    HOLD_REQUIRED: 'Bạn cần giữ chỗ trước khi kiểm tra vé.',
    CART_NOT_READY: 'Giỏ hàng chưa đủ điều kiện đặt. Bạn kiểm tra món và cách nhận nhé.',
    INVALID_QUANTITY: 'Mỗi cấu hình món nhận tối đa 20 phần. Bạn kiểm tra lại số lượng nhé.',
    CART_LIMIT_REACHED: 'Giỏ đã đạt giới hạn số dòng món. Bạn xóa bớt món trước khi thêm nhé.',
    QUOTE_NOT_READY: 'Chuyến hoặc chỗ đã thay đổi. Bạn kiểm tra lại nhé.',
    BOOKING_STATUS_UNKNOWN:
      'Chưa xác định được kết quả gửi vé. Đừng đặt lại; hãy kiểm tra với phòng vé.',
    STORE_CLOSED: 'Cửa hàng đang đóng cửa. Bạn chọn cửa hàng khác nhé.',
    OUT_OF_DELIVERY_RANGE: 'Địa chỉ nằm ngoài vùng giao hàng của cửa hàng này.',
    ORDER_NOT_FOUND: 'Đơn không thuộc phiên đặt dịch vụ hiện tại.',
  }
  return messages[code] ?? 'Dịch vụ chưa xử lý được yêu cầu. Bạn kiểm tra lại hoặc thử lại nhé.'
}
export async function partnerRequest<T>(
  path: string,
  method = 'GET',
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  if (needsReset && path !== '/session') {
    await resetPromise
    if (needsReset) throw new PartnerApiError('PARTNER_SESSION_EXPIRED')
  }
  const started = generation
  try {
    const reply = await fetch(`/api/v1/partners${path}`, {
      method,
      credentials: 'same-origin',
      headers: {
        Authorization: `Bearer ${businessSessionToken()}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(30000)])
        : AbortSignal.timeout(30000),
    })
    const data = await reply.json()
    if (started !== generation) throw new DOMException('Session changed', 'AbortError')
    if (!reply.ok) {
      const code =
        typeof data.detail === 'string' ? data.detail : (data.error?.code ?? 'PARTNER_REJECTED')
      // Reopening may establish a new session; never replay the failed mutation.
      if (reply.status === 401 && code === 'PARTNER_SESSION_EXPIRED') sessionPromise = undefined
      throw new PartnerApiError(code)
    }
    return data as T
  } catch (error) {
    if (
      error instanceof PartnerApiError ||
      (error instanceof DOMException && error.name === 'AbortError')
    )
      throw error
    throw new PartnerApiError('PARTNER_UNAVAILABLE')
  }
}
export function partnerSession() {
  const started = generation
  sessionPromise ??= resetPromise
    .then(async () => {
      if (started !== generation) throw new DOMException('Session changed', 'AbortError')
      if (needsReset) {
        try {
          await partnerRequest('/session', 'DELETE')
        } catch (e) {
          if (!(e instanceof PartnerApiError && e.code === 'PARTNER_SESSION_EXPIRED')) throw e
        }
        needsReset = false
      }
      return partnerRequest<PartnerSession>('/session', 'POST')
    })
    .catch((error: unknown) => {
      if (started === generation) sessionPromise = undefined
      throw error
    })
  return sessionPromise
}
export function endPartnerSession() {
  generation += 1
  needsReset = true
  sessionPromise = undefined
  // Start revocation before a later surface may initialize its next session.
  resetPromise = partnerRequest('/session', 'DELETE')
    .then(() => {
      needsReset = false
    })
    .catch(() => undefined)
  return resetPromise
}
export function partnerImage(partner: 'highlands' | 'futa', value: string | undefined) {
  return value?.startsWith('/images/')
    ? `/api/v1/partners/images/${partner}/${value.slice(8)}`
    : undefined
}
export function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Không xử lý được yêu cầu. Bạn thử lại nhé.'
}
export function partnerOrderStatus(order: PartnerOrder) {
  const names: Record<string, string> = {
    PENDING_PAYMENT: 'Chờ thanh toán',
    CONFIRMED: 'Đã xác nhận',
    PREPARING: 'Đang chuẩn bị',
    READY_FOR_PICKUP: 'Sẵn sàng nhận món',
    DELIVERING: 'Đang giao',
    COMPLETED: 'Hoàn tất',
    CANCELLED: 'Đã hủy',
    EXPIRED: 'Đã hết hạn',
    PAID: 'Đã thanh toán',
    SUCCESS: 'Đã thanh toán',
    PENDING: 'Chờ thanh toán',
    UNPAID: 'Chưa thanh toán',
    FAILED: 'Thanh toán thất bại',
    REFUND_PENDING: 'Đang chờ hoàn tiền',
  }
  return `${names[order.status] ?? order.status} · ${names[order.paymentStatus] ?? order.paymentStatus}`
}
