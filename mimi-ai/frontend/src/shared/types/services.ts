export type Service = 'cinema' | 'bus' | 'highlands'
export type OrderKind = 'cinema' | 'bus' | 'food'
export type DemoOrder = {
  id: string
  title: string
  detail: string
  amount: number
  kind: OrderKind
  createdAt: string
  scheduledAt?: string
  status?: 'saved' | 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled'
  fulfillment?: 'pickup' | 'delivery'
  location?: string
  contact?: string
}
export type Reminder = { id: string; text: string; at: string; done: boolean }
export const serviceNames: Record<Service, string> = {
  cinema: 'Vé xem phim',
  bus: 'Vé xe khách',
  highlands: 'Highlands Coffee',
}
