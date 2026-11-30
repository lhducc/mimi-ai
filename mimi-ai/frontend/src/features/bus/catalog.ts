import fixture from '../../../../fixtures/services.json' with { type: 'json' }
export const busCities = fixture.busCities
export function localDay(offset = 0) {
  const day = new Date()
  day.setDate(day.getDate() + offset)
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
}
export const busTrips = fixture.busTrips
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
