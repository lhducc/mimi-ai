import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { BrandIllustration } from '@/shared/ui/Brand'
import { ServiceArtwork } from '@/shared/ui/ServiceArtwork'
import { Icon } from '@/shared/ui/Icon'
import { money } from '@/mocks/catalog'
import { PageHeader } from '@/shared/ui/PageHeader'
import type { OrderKind, Service } from '@/shared/types/services'
import { serviceNames } from '@/shared/types/services'
import { orderStatus } from '@/shared/lib/orderProgress'
import { OrderDetail } from '@/features/orders/OrderDetail'
import styles from './Wallet.module.css'

export function TicketsPage() {
  const { orders, go, signedIn, requireLogin, updateOrder } = useApp()
  const [filter, setFilter] = useState<OrderKind | 'all'>('all')
  const [expanded, setExpanded] = useState<string | null>(null)
  const filters = [
    { kind: 'all', label: 'Tất cả' },
    { kind: 'cinema', label: 'Vé phim' },
    { kind: 'bus', label: 'Vé xe' },
    { kind: 'food', label: 'Đồ ăn & thức uống' },
  ] as const
  const filtered = orders.filter((order) => filter === 'all' || order.kind === filter)
  return (
    <div className="page-stack library-page">
      <PageHeader title="Ví tiện ích" icon="wallet" />
      <p className={styles.intro}>
        Vé, đơn và những kế hoạch bạn đã lưu cùng MiMi. Tất cả là dữ liệu demo trên thiết bị này.
      </p>
      <div className={styles.services} aria-label="Khám phá dịch vụ">
        {(['cinema', 'bus', 'highlands'] as Service[]).map((service) => (
          <button className="glass" key={service} onClick={() => go(service)}>
            <ServiceArtwork service={service} />
            <span>{serviceNames[service]}</span>
          </button>
        ))}
      </div>
      <div className={styles.tabs} role="group" aria-label="Lọc vé và đơn">
        {filters.map((item) => (
          <button
            key={item.kind}
            aria-pressed={filter === item.kind}
            onClick={() => {
              setFilter(item.kind)
              setExpanded(null)
            }}
          >
            {item.label} (
            {orders.filter((order) => item.kind === 'all' || order.kind === item.kind).length})
          </button>
        ))}
      </div>
      {filtered.length > 0 ? (
        <div className={styles.list}>
          {[...filtered]
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .map((order) => (
              <article className={`glass ${styles.card}`} key={order.id}>
                <div className={styles.summary}>
                  <span className={styles.art}>
                    <ServiceArtwork service={order.kind === 'food' ? 'highlands' : order.kind} />
                  </span>
                  <div className={styles.info}>
                    <span>{orderStatus(order)}</span>
                    <h2>{order.title}</h2>
                    <p>{order.detail}</p>
                    <p className="data-note">
                      {order.kind === 'cinema'
                        ? 'Chưa phát hành vé vào rạp.'
                        : order.kind === 'bus'
                          ? 'Chưa phát hành vé lên xe.'
                          : 'Chưa gửi đơn tới cửa hàng.'}
                    </p>
                  </div>
                </div>
                <div className={styles.bottom}>
                  <strong>{money(order.amount)}</strong>
                  <button
                    className="text-button"
                    aria-expanded={expanded === order.id}
                    aria-controls={`order-${order.id}`}
                    onClick={() => setExpanded(expanded === order.id ? null : order.id)}
                  >
                    {expanded === order.id ? 'Thu gọn' : 'Xem chi tiết'}{' '}
                    <Icon name="chevronDown" size={16} />
                  </button>
                </div>
                <div id={`order-${order.id}`}>
                  {expanded === order.id && <OrderDetail order={order} onUpdate={updateOrder} />}
                </div>
              </article>
            ))}
        </div>
      ) : (
        <div className={styles.empty}>
          <BrandIllustration kind={filter === 'food' ? 'coffeeBreak' : 'conversation'} />
          <h2>
            {!signedIn
              ? 'Những kế hoạch nhỏ, MiMi giữ giúp'
              : filter === 'all'
                ? 'Ví đang chờ kế hoạch đầu tiên'
                : 'Chưa có lựa chọn trong mục này'}
          </h2>
          <p>
            {signedIn
              ? 'Chọn một dịch vụ phía trên để bắt đầu nhé.'
              : 'Đăng nhập để lưu và xem lại vé, đơn của bạn.'}
          </p>
          {!signedIn && (
            <button className="primary-button" onClick={() => requireLogin('tickets')}>
              Đăng nhập <Icon name="arrowRight" size={18} />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
