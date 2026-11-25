import type { DemoOrder } from '@/shared/types/services'
import { orderStages, orderStatus } from '@/shared/lib/orderProgress'
import { money } from '@/mocks/catalog'
import styles from './OrderDetail.module.css'

export function OrderDetail({
  order,
  onUpdate,
}: {
  order: DemoOrder
  onUpdate: (order: DemoOrder) => void
}) {
  const stages = orderStages(order)
  const current = stages.findIndex((stage) => stage === (order.status ?? 'saved'))
  const next = current >= 0 ? stages[current + 1] : undefined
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
                ? 'Điểm đón mẫu'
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
      <h3>Tiến trình mô phỏng</h3>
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
      <p className="data-note">
        Bạn tự chuyển bước để trải nghiệm demo. Chưa gửi đơn, giữ chỗ, phát hành vé hoặc thanh toán
        thật.
      </p>
      <div className={styles.actions}>
        {next && (
          <button className="soft-button" onClick={() => onUpdate({ ...order, status: next })}>
            Thử bước: {orderStatus({ ...order, status: next })}
          </button>
        )}
        {next && (
          <button
            className="text-button"
            onClick={() => onUpdate({ ...order, status: 'cancelled' })}
          >
            Hủy lựa chọn demo
          </button>
        )}
      </div>
    </div>
  )
}
