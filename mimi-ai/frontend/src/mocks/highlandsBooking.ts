// FE preview only: sizes, prices, stores and availability are not partner data.
import { products } from './catalog'
export const highlandsMenu = products.map((p) => ({
  ...p,
  sizes: [
    { id: 'S', price: p.price - 4000 },
    { id: 'M', price: p.price },
    { id: 'L', price: p.price + 6000 },
  ],
  ice: ['Bình thường', 'Ít đá'],
  sugar: ['Bình thường', 'Ít ngọt'],
}))
export const highlandsStores = [
  {
    id: 'nguyen-hue',
    name: 'Nguyễn Huệ',
    area: 'Khu vực trung tâm TP. Hồ Chí Minh',
    delivery: true,
    unavailable: [] as string[],
  },
  {
    id: 'sala',
    name: 'Sala',
    area: 'Khu vực phía Đông TP. Hồ Chí Minh',
    delivery: false,
    unavailable: ['latte'],
  },
]
export type FoodLine = {
  id: string
  productId: string
  size: string
  ice: string
  sugar: string
  note: string
  quantity: number
}
export type FoodStep = 'receive' | 'menu' | 'customize' | 'cart' | 'review' | 'payment' | 'saved'
export type FoodDraft = {
  step: FoodStep
  method: 'pickup' | 'delivery'
  storeId: string
  address: string
  area: string
  instructions: string
  lines: FoodLine[]
}
export const emptyHighlandsDraft = (): FoodDraft => ({
  step: 'receive',
  method: 'pickup',
  storeId: '',
  address: '',
  area: 'hcm',
  instructions: '',
  lines: [],
})
export function linePrice(line: FoodLine) {
  return (
    highlandsMenu.find((p) => p.id === line.productId)?.sizes.find((s) => s.id === line.size)
      ?.price ?? 0
  )
}
export function validLine(line: FoodLine) {
  if (!line || typeof line !== 'object' || typeof line.id !== 'string') return false
  const p = highlandsMenu.find((p) => p.id === line.productId)
  return (
    !!p &&
    !!p.sizes.find((s) => s.id === line.size) &&
    p.ice.includes(line.ice) &&
    p.sugar.includes(line.sugar) &&
    Number.isInteger(line.quantity) &&
    line.quantity > 0 &&
    line.quantity <= 10 &&
    typeof line.note === 'string' &&
    line.note.length <= 200
  )
}
export function validReceive(d: FoodDraft) {
  const store = highlandsStores.find((s) => s.id === d.storeId)
  return (
    !!store &&
    (d.method === 'pickup' || (store.delivery && d.area === 'hcm' && d.address.trim().length >= 8))
  )
}
export function validCart(d: FoodDraft) {
  const store = highlandsStores.find((s) => s.id === d.storeId)
  return (
    validReceive(d) &&
    d.lines.length > 0 &&
    d.lines.every((l) => validLine(l) && !store!.unavailable.includes(l.productId))
  )
}
export function foodTotals(d: FoodDraft) {
  const subtotal = d.lines.reduce((n, l) => n + linePrice(l) * l.quantity, 0)
  const fee = d.method === 'delivery' ? 15000 : 0
  return {
    subtotal,
    fee,
    total: subtotal + fee,
    count: d.lines.reduce((n, l) => n + l.quantity, 0),
  }
}
export function lineDescription(l: FoodLine) {
  return `${l.size} · ${l.ice === 'Bình thường' ? 'Đá thường' : l.ice} · ${l.sugar === 'Bình thường' ? 'Ngọt thường' : l.sugar}${l.note ? ` · ${l.note}` : ''}`
}
export function mergeLine(lines: FoodLine[], item: FoodLine, editing?: string) {
  const same = lines.find(
    (l) =>
      l.id !== editing &&
      l.productId === item.productId &&
      l.size === item.size &&
      l.ice === item.ice &&
      l.sugar === item.sugar &&
      l.note.trim() === item.note.trim(),
  )
  if (same && same.quantity + item.quantity > 10) return null
  if (same)
    return lines
      .filter((l) => l.id !== editing)
      .map((l) => (l.id === same.id ? { ...l, quantity: l.quantity + item.quantity } : l))
  return editing ? lines.map((l) => (l.id === editing ? item : l)) : [...lines, item]
}
export function legacyHighlandsDraft(): FoodDraft {
  const d = emptyHighlandsDraft()
  try {
    const cart = JSON.parse(localStorage.getItem('mimi.demo.cart') ?? '{}') as Record<
      string,
      number
    >
    d.lines = highlandsMenu
      .filter((p) => Number.isInteger(cart[p.id]) && cart[p.id]! > 0 && cart[p.id]! <= 10)
      .map((p) => ({
        id: crypto.randomUUID(),
        productId: p.id,
        size: 'M',
        ice: 'Bình thường',
        sugar: 'Bình thường',
        note: '',
        quantity: cart[p.id]!,
      }))
  } catch {
    /* Start with an empty draft. */
  }
  return d
}
export function restoreHighlandsDraft(d: FoodDraft): FoodDraft {
  if (
    !d ||
    typeof d !== 'object' ||
    typeof d.address !== 'string' ||
    typeof d.area !== 'string' ||
    typeof d.storeId !== 'string' ||
    typeof d.instructions !== 'string'
  )
    return emptyHighlandsDraft()
  if (
    !['receive', 'menu', 'customize', 'cart', 'review', 'payment', 'saved'].includes(d.step) ||
    !Array.isArray(d.lines) ||
    !['pickup', 'delivery'].includes(d.method)
  )
    return emptyHighlandsDraft()
  if (d.step === 'saved') return emptyHighlandsDraft()
  return {
    ...d,
    step: ['customize', 'cart'].includes(d.step)
      ? 'menu'
      : d.step === 'payment'
        ? 'review'
        : d.step,
    lines: d.lines.filter(validLine),
  }
}
