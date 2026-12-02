import type { HighlandsProduct, LiveFoodLine } from './highlandsPartnerApi'

export function foodUnitTarget(lines: LiveFoodLine[], unitIndex: number) {
  if (!Number.isInteger(unitIndex) || unitIndex < 1) return -1
  let total = 0
  return lines.findIndex((line) => {
    total += line.quantity
    return unitIndex <= total
  })
}

export function replaceFoodUnit(
  lines: LiveFoodLine[],
  unitIndex: number,
  replacement: LiveFoodLine,
) {
  const index = foodUnitTarget(lines, unitIndex)
  if (index < 0 || ![0, 1].includes(replacement.quantity)) return null
  return lines.flatMap((line, i) =>
    i !== index
      ? [line]
      : [
          ...(line.quantity > 1 ? [{ ...line, quantity: line.quantity - 1 }] : []),
          ...(replacement.quantity ? [replacement] : []),
        ],
  )
}

export function numberedFoodLines(lines: LiveFoodLine[]) {
  let total = 0
  return lines.map(({ productId, size, options, quantity }, i) => {
    const firstUnit = total + 1
    total += quantity
    return { index: i + 1, firstUnit, lastUnit: total, productId, size, options, quantity }
  })
}

export function highlandsContext(
  product: HighlandsProduct | undefined,
  lines: LiveFoodLine[],
  focusLine: number | null,
) {
  return {
    productId: product?.id ?? null,
    title: product?.name ?? null,
    // Size prices exclude chargeable options; never described as the cart total.
    sizes: product?.sizes.map((s) => ({ code: s.code, label: s.label, basePrice: s.price })) ?? [],
    optionGroups: product?.option_groups ?? [],
    focusLine,
    lines: numberedFoodLines(lines),
  }
}
