import type { DemoOrder } from '@/shared/types/services'
export function orderStages(order: DemoOrder) {
  return order.kind === 'food'
    ? (['saved', 'confirmed', 'preparing', 'ready', 'completed'] as const)
    : (['saved', 'confirmed', 'completed'] as const)
}
export function orderStatus(order: DemoOrder) {
  const status = order.status ?? 'saved'
  return {
    saved: 'Đã lưu lựa chọn',
    confirmed: 'Đã xác nhận (demo)',
    preparing: 'Đang pha chế (demo)',
    ready: order.fulfillment === 'delivery' ? 'Đang giao (demo)' : 'Sẵn sàng nhận (demo)',
    completed: order.kind === 'food' ? 'Đã nhận món (demo)' : 'Đã sử dụng (demo)',
    cancelled: 'Đã hủy lựa chọn',
  }[status]
}
