import type { DemoOrder } from '@/shared/types/services'
export function orderStages(order: DemoOrder) {
  return order.kind === 'food'
    ? (['saved', 'confirmed', 'preparing', 'ready', 'completed'] as const)
    : (['saved', 'confirmed', 'completed'] as const)
}
export function orderStatus(order: DemoOrder) {
  if (order.partner) return 'Xem trạng thái dịch vụ'
  const status = order.status ?? 'saved'
  return {
    saved: 'Đã lưu lựa chọn',
    confirmed: 'Đã xác nhận',
    preparing: 'Đang pha chế',
    ready: order.fulfillment === 'delivery' ? 'Đang giao' : 'Sẵn sàng nhận',
    completed: order.kind === 'food' ? 'Đã nhận món' : 'Đã sử dụng',
    cancelled: 'Đã hủy lựa chọn',
  }[status]
}
