import { useEffect, useState } from 'react'
import {
  errorText,
  partnerOrderStatus,
  partnerRequest,
  type PartnerOrder,
} from '@/shared/lib/partnerApi'
import { money } from '@/mocks/catalog'
import styles from './BookingFlow.module.css'

export function PartnerOrderPanel({
  requestId,
  initial,
}: {
  requestId: string
  initial?: PartnerOrder
}) {
  const [order, setOrder] = useState(initial)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  useEffect(() => {
    const abort = new AbortController()
    void partnerRequest<PartnerOrder>(
      `/orders/${encodeURIComponent(requestId)}`,
      'GET',
      undefined,
      abort.signal,
    )
      .then(setOrder)
      .catch((e: unknown) => {
        if (!abort.signal.aborted) setError(errorText(e))
      })
    return () => abort.abort()
  }, [requestId])
  async function refresh(checkout = false) {
    setBusy(true)
    setError('')
    try {
      setOrder(
        await partnerRequest<PartnerOrder>(
          `/orders/${encodeURIComponent(requestId)}${checkout ? '/checkout' : ''}`,
          checkout ? 'POST' : 'GET',
        ),
      )
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }
  async function cancel() {
    setBusy(true)
    setError('')
    try {
      setOrder(
        await partnerRequest<PartnerOrder>(
          `/orders/${encodeURIComponent(requestId)}/cancel`,
          'POST',
          { confirmed: true },
        ),
      )
      setCancelling(false)
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className={styles.stack}>
      {order && (
        <>
          <h2>Đơn {order.code}</h2>
          <p role="status">{partnerOrderStatus(order)}</p>
          <strong className={styles.price}>{money(order.total)}</strong>
          {order.checkoutUrl && (
            <a
              className="primary-button"
              href={order.checkoutUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Mở trang thanh toán
            </a>
          )}
          {order.partner === 'highlands' &&
            order.status === 'PENDING_PAYMENT' &&
            !order.checkoutUrl && (
              <button className="primary-button" disabled={busy} onClick={() => void refresh(true)}>
                Tiếp tục thanh toán
              </button>
            )}
        </>
      )}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <button className="soft-button" disabled={busy} onClick={() => void refresh()}>
        {busy ? 'Đang kiểm tra…' : 'Kiểm tra trạng thái'}
      </button>
      {order?.canCancel && !cancelling && (
        <button className="text-button" disabled={busy} onClick={() => setCancelling(true)}>
          Hủy đơn
        </button>
      )}
      {cancelling && (
        <div>
          <p>Hủy đơn {order?.code}?</p>
          <button className="soft-button" disabled={busy} onClick={() => setCancelling(false)}>
            Giữ đơn
          </button>
          <button className="primary-button" disabled={busy} onClick={() => void cancel()}>
            Xác nhận hủy đơn
          </button>
        </div>
      )}
    </div>
  )
}
