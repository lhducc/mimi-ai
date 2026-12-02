import type { DemoOrder } from '@/shared/types/services'
import { orderStages, orderStatus } from '@/shared/lib/orderProgress'
import { money } from '@/mocks/catalog'
import styles from './OrderDetail.module.css'
import { PartnerOrderPanel } from '@/shared/ui/PartnerOrderPanel'

export function OrderDetail({
  order,
  onUpdate,
}: {
  order: DemoOrder
  onUpdate: (order: DemoOrder) => void
}) {
  if (order.partner)
    return (
      <div className={styles.detail}>
        <p>{order.detail}</p>
        <PartnerOrderPanel requestId={order.partner.requestId} />
      </div>
    )
  const stages = orderStages(order)
  const current = stages.findIndex((stage) => stage === (order.status ?? 'saved'))
  return (
    <div className={styles.detail}>
      <dl>
        <div>
          <dt>Mã lựa chọn</dt>
          <dd>{order.id}</dd>
        </div>
        <div>
          <dt>Thời gian lưu</dt>
          <dd>{new Date(order.createdAt).toLocaleString('vi-VN')}</dd>
        </div>
        <div>
          <dt>Tổng dự kiến</dt>
          <dd>{money(order.amount)}</dd>
        </div>
        {order.contact && (
          <div>
            <dt>Người nhận</dt>
            <dd>{order.contact}</dd>
          </div>
        )}
        {order.location && (
          <div>
            <dt>
              {order.kind === 'bus'
                ? 'Điểm đón'
                : order.fulfillment === 'delivery'
                  ? 'Giao đến'
                  : 'Nhận tại'}
            </dt>
            <dd>{order.location}</dd>
          </div>
        )}
        {order.scheduledAt && (
          <div>
            <dt>Khởi hành / bắt đầu</dt>
            <dd>{new Date(order.scheduledAt).toLocaleString('vi-VN')}</dd>
          </div>
        )}
      </dl>
      <h3>Trạng thái lựa chọn</h3>
      {order.status === 'cancelled' ? (
        <p>Đã hủy lựa chọn trên thiết bị. Không có giao dịch hoàn tiền.</p>
      ) : (
        <ol className={styles.timeline}>
          {stages.map((stage, index) => (
            <li
              key={stage}
              data-done={index <= current}
              aria-current={index === current ? 'step' : undefined}
            >
              <span>{index < current ? '✓' : index + 1}</span>
              {orderStatus({ ...order, status: stage })}
            </li>
          ))}
        </ol>
      )}
      <div className={styles.actions}>
        {(order.status ?? 'saved') === 'saved' && (
          <button
            className="text-button"
            onClick={() => onUpdate({ ...order, status: 'cancelled' })}
          >
            Hủy lựa chọn
          </button>
        )}
      </div>
    </div>
  )
}
