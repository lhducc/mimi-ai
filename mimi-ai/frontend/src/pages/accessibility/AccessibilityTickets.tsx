import { useEffect, useRef, useState } from 'react'
import { useApp } from '@/app/AppContext'
import { money } from '@/mocks/catalog'
import { Icon } from '@/shared/ui/Icon'
import coachArt from '@/shared/assets/illustrations/intercity-coach.png'
import { BrandIllustration } from '@/shared/ui/Brand'
import { useReadout } from './useReadout'
import type { OrderKind } from '@/shared/types/services'
import { PartnerOrderPanel } from '@/shared/ui/PartnerOrderPanel'
import {
  partnerRequest,
  partnerOrderStatus,
  errorText,
  type PartnerOrder,
} from '@/shared/lib/partnerApi'
import styles from './Accessibility.module.css'

export function AccessibilityTickets() {
  const app = useApp()
  const [expanded, setExpanded] = useState('')
  const { read, announcement, error: readError } = useReadout()
  const [filter, setFilter] = useState<OrderKind | 'all'>('all')
  const [partnerError, setPartnerError] = useState('')
  const readRequest = useRef<AbortController | null>(null)
  useEffect(() => () => readRequest.current?.abort(), [])
  const filters = [
    { id: 'all', label: 'Tất cả', icon: 'wallet' },
    { id: 'cinema', label: 'Vé phim', icon: 'film' },
    { id: 'bus', label: 'Vé xe', icon: 'bus' },
    { id: 'food', label: 'Đồ ăn & thức uống', icon: 'coffee' },
  ] as const
  const filtered = app.orders.filter((order) => filter === 'all' || order.kind === filter)
  function selectFilter(value: OrderKind | 'all') {
    readRequest.current?.abort()
    setPartnerError('')
    setFilter(value)
    setExpanded('')
  }
  return (
    <section className={styles.tickets} aria-labelledby="access-tickets-title">
      <div className={styles.pageHeading}>
        <span className={styles.mark}>
          <Icon name="ticket" size={26} />
        </span>
        <h1 id="access-tickets-title">Vé & đơn</h1>
      </div>
      <div className={styles.orderFilters} role="group" aria-label="Lọc vé và đơn">
        {filters.map((item) => (
          <button
            key={item.id}
            aria-pressed={filter === item.id}
            onClick={() => selectFilter(item.id)}
          >
            <Icon name={item.icon} size={20} />
            <span>{item.label}</span>
            <span className={styles.filterCount}>
              {app.orders.filter((order) => item.id === 'all' || order.kind === item.id).length}
            </span>
          </button>
        ))}
      </div>
      <label className={styles.mobileOrderFilter}>
        <span>
          <Icon name="grid" size={18} />
          Lọc vé và đơn
        </span>
        <select
          aria-label="Lọc vé và đơn"
          value={filter}
          onChange={(event) => selectFilter(event.target.value as OrderKind | 'all')}
        >
          {filters.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label} (
              {app.orders.filter((order) => item.id === 'all' || order.kind === item.id).length})
            </option>
          ))}
        </select>
      </label>
      <p className={styles.resultCount} role="status" aria-live="polite" aria-atomic="true">
        {filtered.length} vé và đơn
        {filter === 'all' ? '' : ` · ${filters.find((item) => item.id === filter)!.label}`}
      </p>
      {filtered.length ? (
        <ul className={styles.ticketList}>
          {[...filtered]
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .map((order) => (
              <li key={order.id} className={styles.ticket}>
                <div className={styles.ticketHeading}>
                  <span className={styles.mark} aria-hidden="true">
                    <Icon
                      name={
                        order.kind === 'bus' ? 'bus' : order.kind === 'cinema' ? 'ticket' : 'coffee'
                      }
                      size={28}
                    />
                  </span>
                  <div>
                    <span className={styles.eyebrow}>
                      Lựa chọn đã lưu{order.status === 'cancelled' ? ' · Đã hủy' : ''}
                    </span>
                    <h2>{order.title}</h2>
                  </div>
                </div>
                <p>{order.detail}</p>
                <strong className={styles.amount}>{money(order.amount)}</strong>
                <div className={styles.actions}>
                  <button
                    className={styles.secondary}
                    aria-label={`Đọc thông tin ${order.title}`}
                    onClick={() => {
                      readRequest.current?.abort()
                      const request = new AbortController()
                      readRequest.current = request
                      if (order.partner) {
                        setPartnerError('')
                        void partnerRequest<PartnerOrder>(
                          `/orders/${encodeURIComponent(order.partner.requestId)}`,
                          'GET',
                          undefined,
                          request.signal,
                        )
                          .then((current) => {
                            if (request.signal.aborted) return
                            read(
                              `${order.title}. ${order.detail}. Mã đơn ${current.code}. ${partnerOrderStatus(current)}. Tổng tiền ${money(current.total)}.`,
                            )
                          })
                          .catch((e: unknown) => {
                            if (!request.signal.aborted) setPartnerError(errorText(e))
                          })
                        return
                      }
                      read(
                        `${order.title}. ${order.detail}. Tổng tiền ${money(order.amount)}. Mã lựa chọn ${order.id}. Chưa phát hành vé hoặc gửi đơn.`,
                      )
                    }}
                  >
                    <Icon name="volume" size={20} />
                    Đọc thông tin
                  </button>
                  <button
                    className={styles.primary}
                    aria-label={`Xem chi tiết ${order.title}`}
                    aria-expanded={expanded === order.id}
                    aria-controls={`access-ticket-${order.id}`}
                    onClick={() => setExpanded(expanded === order.id ? '' : order.id)}
                  >
                    Xem chi tiết
                    <Icon name="chevronDown" size={19} />
                  </button>
                </div>
                {expanded === order.id && (
                  <div id={`access-ticket-${order.id}`} className={styles.ticketDetail}>
                    {order.partner && <PartnerOrderPanel requestId={order.partner.requestId} />}
                    <dl>
                      <div>
                        <dt>Mã lựa chọn</dt>
                        <dd>{order.id}</dd>
                      </div>
                      {order.location && (
                        <div>
                          <dt>Nơi nhận / hành trình</dt>
                          <dd>{order.location}</dd>
                        </div>
                      )}
                      {order.scheduledAt && (
                        <div>
                          <dt>Thời gian</dt>
                          <dd>
                            {new Date(order.scheduledAt).toLocaleString('vi-VN', {
                              timeZone: 'Asia/Ho_Chi_Minh',
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </dd>
                        </div>
                      )}
                      {order.contact && (
                        <div>
                          <dt>Liên hệ</dt>
                          <dd>{order.contact}</dd>
                        </div>
                      )}
                    </dl>
                    {!order.partner && <p>Chưa phát hành vé hoặc mã QR sử dụng thực tế.</p>}
                  </div>
                )}
              </li>
            ))}
        </ul>
      ) : (
        <div className={styles.empty}>
          {filter === 'bus' ? (
            <img src={coachArt} alt="" />
          ) : (
            <BrandIllustration
              kind={
                filter === 'food' ? 'coffeeBreak' : filter === 'cinema' ? 'cinema' : 'conversation'
              }
            />
          )}
          <h2>
            {filter === 'all'
              ? 'Chưa có vé hoặc đơn đã lưu'
              : filter === 'food'
                ? 'Chưa có đơn ăn uống'
                : `Chưa có ${filters.find((item) => item.id === filter)!.label.toLocaleLowerCase('vi')}`}
          </h2>
          {filter !== 'all' && (
            <button className={styles.secondary} onClick={() => selectFilter('all')}>
              Xem tất cả
            </button>
          )}
          {filter === 'all' && (
            <button className={styles.primary} onClick={() => app.go('accessibility')}>
              Về trò chuyện với MiMi
              <Icon name="arrowRight" size={20} />
            </button>
          )}
          {filter === 'all' && !app.signedIn && (
            <button className={styles.secondary} onClick={() => app.requireLogin('tickets')}>
              Đăng nhập
            </button>
          )}
        </div>
      )}
      {partnerError && (
        <p role="alert" className={styles.error}>
          {partnerError}
        </p>
      )}
      {readError && (
        <p role="alert" className={styles.error}>
          {readError}
        </p>
      )}
      <div role="status" aria-live="polite" aria-atomic="true" className={styles.replyAnnouncement}>
        {announcement}
      </div>
    </section>
  )
}
