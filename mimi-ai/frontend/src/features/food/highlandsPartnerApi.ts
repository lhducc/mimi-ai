export type Option = {
  id: string
  name: string
  price: number
  available: boolean
  is_default: boolean
}
export type OptionGroup = {
  id: string
  name: string
  required: boolean
  min_select: number
  max_select: number
  selection_type: string
  options: Option[]
}
export type HighlandsProduct = {
  id: string
  name: string
  category_id: string
  description: string
  image_url: string
  available: boolean
  price_from: number
  sizes: { code: string; label: string; price: number }[]
  option_groups?: OptionGroup[]
}
export type HighlandsStore = {
  id: string
  name: string
  address: string
  is_open_now: boolean
  supports_pickup: boolean
  supports_delivery: boolean
}
export type HighlandsCatalog = {
  products: HighlandsProduct[]
  stores: HighlandsStore[]
  categories: { id: string; name: string }[]
}
export type LiveFoodLine = {
  productId: string
  size: string
  options: string[]
  quantity: number
  note: string
}
export type HighlandsCart = {
  status: string
  delivery_address?: { address_line: string; latitude: number; longitude: number } | null
  id: string
  store: { id: string; name: string }
  fulfillment_type: string
  ready_to_checkout: boolean
  items: {
    id: string
    product_id: string
    product_name: string
    size: string
    options: { option_id: string; name: string }[]
    quantity: number
    note: string
    line_total: number
    valid: boolean
  }[]
  pricing: { subtotal: number; delivery_fee: number; discount: number; total: number }
  issues: { code: string; message: string }[]
}
export type CartReply = { cart: HighlandsCart | null; revision: number }
export function resolveHighlandsSize(value: string, product: HighlandsProduct) {
  const key = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
    .replace(/^(?:size|co)\s+/, '')
  const code = ({ nho: 'S', vua: 'M', lon: 'L' } as Record<string, string>)[key] ?? key.toUpperCase()
  return product.sizes.find((s) => s.code === code || s.label.toLowerCase() === value.toLowerCase())?.code
}
export function cartLines(reply: CartReply): LiveFoodLine[] {
  return (
    reply.cart?.items.map((item) => ({
      productId: item.product_id,
      size: item.size,
      options: item.options.map((option) => option.option_id),
      quantity: item.quantity,
      note: item.note ?? '',
    })) ?? []
  )
}
export function defaultLine(product: HighlandsProduct): LiveFoodLine {
  return {
    productId: product.id,
    size: (product.sizes.find((s) => s.code === 'M') ?? product.sizes[0])?.code ?? '',
    options: (product.option_groups ?? []).flatMap((g) =>
      g.options.filter((o) => o.is_default && o.available).map((o) => o.id),
    ),
    quantity: 1,
    note: '',
  }
}
export function validOptions(product: HighlandsProduct, line: LiveFoodLine) {
  const groups = product.option_groups ?? []
  const all = groups.flatMap((g) => g.options.filter((o) => o.available).map((o) => o.id))
  return (
    product.available &&
    product.sizes.some((s) => s.code === line.size) &&
    new Set(line.options).size === line.options.length &&
    line.options.every((id) => all.includes(id)) &&
    groups.every((g) => {
      const selected = g.options.filter((o) => line.options.includes(o.id)).length
      return (
        selected >= (g.required ? Math.max(1, g.min_select) : g.min_select) &&
        selected <= g.max_select
      )
    })
  )
}
