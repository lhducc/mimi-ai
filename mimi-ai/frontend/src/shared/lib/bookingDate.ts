export function day(offset = 0) {
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' })
  const value = new Date(new Date(`${today}T12:00:00+07:00`).getTime() + offset * 86400000)
  return value.toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' })
}
export function dateLabel(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
  })
}
