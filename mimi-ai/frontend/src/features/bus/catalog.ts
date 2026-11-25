export const busCities = ['TP. Hồ Chí Minh', 'Đà Lạt', 'Vũng Tàu', 'Cần Thơ']
export function localDay(offset = 0) {
  const day = new Date()
  day.setDate(day.getDate() + offset)
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
}
export const busTrips = [
  {
    id: 'morning',
    operator: 'MiMi Express',
    time: '08:00',
    arrival: '14:00',
    price: 280000,
    type: 'Giường nằm 34 chỗ',
    reserved: ['A2', 'B3', 'A5'],
  },
  {
    id: 'night',
    operator: 'MiMi Limousine',
    time: '22:00',
    arrival: '04:00 (+1 ngày)',
    price: 350000,
    type: 'Limousine 22 phòng',
    reserved: ['B1', 'A3', 'B5'],
  },
  {
    id: 'full',
    operator: 'MiMi Express',
    time: '18:00',
    arrival: '00:00 (+1 ngày)',
    price: 280000,
    type: 'Giường nằm 34 chỗ',
    reserved: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'B1', 'B2', 'B3', 'B4', 'B5', 'B6'],
  },
]
export const busSeats = Array.from({ length: 6 }, (_, i) => [`A${i + 1}`, `B${i + 1}`]).flat()

export function busRequestFields(raw: string) {
  const text = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
  const to = /vung tau/.test(text)
    ? 'Vũng Tàu'
    : /da lat/.test(text)
      ? 'Đà Lạt'
      : /can tho/.test(text)
        ? 'Cần Thơ'
        : undefined
  const count = Number(text.match(/\b([1-4])\s*(?:nguoi|ve|cho)/)?.[1]) || undefined
  const date = /ngay mai/.test(text) ? localDay(1) : /hom nay/.test(text) ? localDay() : undefined
  return {
    ...(to ? { to, from: busCities[0]! } : {}),
    ...(count ? { count } : {}),
    ...(date ? { date } : {}),
  }
}
