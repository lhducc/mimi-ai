import { day } from '@/shared/lib/bookingDate'

// Local FE preview. This catalog is not a live FUTA schedule or price feed.
export { day }
export const cities = ['TP. Hồ Chí Minh', 'Đà Lạt', 'Cần Thơ', 'Vũng Tàu']
export const futaTrips = [
  {
    id: 'futa-0800',
    time: '08:00',
    type: 'Limousine 34 giường',
    price: 290000,
    capacity: 34,
    duration: 6,
    soldOut: false,
  },
  {
    id: 'futa-1430',
    time: '14:30',
    type: 'Giường nằm 40 chỗ',
    price: 260000,
    capacity: 40,
    duration: 6.5,
    soldOut: false,
  },
  {
    id: 'futa-2200',
    time: '22:00',
    type: 'Limousine 34 giường',
    price: 320000,
    capacity: 34,
    duration: 6,
    soldOut: false,
  },
  {
    id: 'futa-1800',
    time: '18:00',
    type: 'Giường nằm 40 chỗ',
    price: 260000,
    capacity: 40,
    duration: 6.5,
    soldOut: true,
  },
]
export const points: Record<
  string,
  { id: string; name: string; address: string; offset: number }[]
> = {
  'TP. Hồ Chí Minh': [
    { id: 'hcm-mt', name: 'Bến xe Miền Tây', address: 'Kinh Dương Vương, Bình Tân', offset: 0 },
    {
      id: 'hcm-lhp',
      name: 'Văn phòng Lê Hồng Phong',
      address: 'Lê Hồng Phong, Quận 5',
      offset: 30,
    },
  ],
  'Đà Lạt': [
    { id: 'dl-bx', name: 'Bến xe liên tỉnh Đà Lạt', address: 'Tô Hiến Thành, Đà Lạt', offset: 0 },
    { id: 'dl-vp', name: 'Văn phòng trung tâm Đà Lạt', address: 'Trung tâm Đà Lạt', offset: 20 },
  ],
  'Cần Thơ': [
    { id: 'ct-bx', name: 'Bến xe trung tâm Cần Thơ', address: 'Nguyễn Trãi, Cái Răng', offset: 0 },
    { id: 'ct-vp', name: 'Văn phòng Cần Thơ', address: 'Trung tâm Cần Thơ', offset: 20 },
  ],
  'Vũng Tàu': [
    { id: 'vt-bx', name: 'Bến xe Vũng Tàu', address: 'Nam Kỳ Khởi Nghĩa, Vũng Tàu', offset: 0 },
    { id: 'vt-vp', name: 'Văn phòng Vũng Tàu', address: 'Trung tâm Vũng Tàu', offset: 20 },
  ],
}
export type FutaTrip = (typeof futaTrips)[number]
export function busLayout(trip: FutaTrip) {
  return ['A', 'B'].flatMap((floor, floorIndex) =>
    Array.from({ length: trip.capacity / 2 }, (_, i) => ({
      id: `${floor}${String(i + 1).padStart(2, '0')}`,
      floor: floorIndex,
      row: Math.floor((i + 1) / 3) + 1,
      column: i === 0 ? 1 : i === 1 ? 3 : ((i + 1) % 3) + 1,
      occupied: trip.soldOut || i % 8 === 3 || (floorIndex === 1 && i === 1),
      price: trip.price,
    })),
  )
}
export function departure(date: string, time: string) {
  return new Date(`${date}T${time}:00+07:00`)
}
export function busDuration(from: string, to: string, base: number) {
  if ([from, to].includes('Cần Thơ')) return 3.5
  if ([from, to].includes('Vũng Tàu')) return 2.5
  return base
}
export function clockAt(date: string, time: string, minutes: number) {
  const value = new Date(departure(date, time).getTime() + minutes * 60000)
  const display = value.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh',
  })
  return (
    display +
    (value.toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }) !== date
      ? ' (+1 ngày)'
      : '')
  )
}
export type BusStep = 'search' | 'trips' | 'seats' | 'stops' | 'review' | 'payment' | 'saved'
export type FutaDraft = {
  from: string
  to: string
  date: string
  tripId: string
  seats: string[]
  pickup: string
  dropoff: string
  step: BusStep
}
export const emptyFutaDraft = (): FutaDraft => ({
  from: '',
  to: '',
  date: day(1),
  tripId: '',
  seats: [],
  pickup: '',
  dropoff: '',
  step: 'search',
})
