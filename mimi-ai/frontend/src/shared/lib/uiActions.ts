import type { Service } from '@/shared/types/services'

export type UiPatch = {
  origin?: string
  destination?: string
  date?: string
  count?: number
  theater?: string
  movieId?: string
  time?: string
  seats?: string[]
  suggestedSeats?: string[]
  suggestionReason?: string
  tripId?: string
  productId?: string
  quantity?: number
  fulfillment?: 'pickup' | 'delivery'
  storeId?: string
  size?: string
  ice?: string
  sugar?: string
  step?: string
}
export type UiState = Record<string, unknown>
export type UiActionResult = { ok: boolean; error?: string; state?: UiState }
export type UiHandler = (patch: UiPatch) => UiActionResult | Promise<UiActionResult>
export type UiController = {
  register: (service: Service, handler: UiHandler) => () => void
  publish: (service: Service | null, state: UiState) => void
}
export type UiAction = {
  actionId: string
  service: Service
  patch: UiPatch
  expectedRevision: number | null
}

export function parseUiAction(raw: Record<string, unknown>): UiAction | null {
  if (
    raw.catalogVersion !== 'mimi-sandbox-v1' ||
    typeof raw.actionId !== 'string' ||
    !/^[a-zA-Z0-9_-]{1,64}$/.test(raw.actionId) ||
    !['bus', 'cinema', 'highlands'].includes(String(raw.service)) ||
    !(
      raw.expectedRevision === null ||
      (Number.isSafeInteger(raw.expectedRevision) && Number(raw.expectedRevision) >= 0)
    ) ||
    !raw.patch ||
    typeof raw.patch !== 'object' ||
    Array.isArray(raw.patch)
  )
    return null
  const allowed: Record<string, string[]> = {
    bus: ['origin', 'destination', 'date', 'count', 'tripId', 'seats', 'step'],
    cinema: [
      'theater',
      'movieId',
      'date',
      'time',
      'count',
      'seats',
      'suggestedSeats',
      'suggestionReason',
      'step',
    ],
    highlands: ['productId', 'quantity', 'fulfillment', 'storeId', 'size', 'ice', 'sugar', 'step'],
  }
  const patch = raw.patch as Record<string, unknown>
  const steps: Record<string, string[]> = {
    bus: ['search', 'trips', 'seats', 'review'],
    cinema: ['theaters', 'movies', 'times', 'seats', 'review'],
    highlands: ['menu', 'review'],
  }
  if (patch.step !== undefined && !steps[String(raw.service)]!.includes(String(patch.step)))
    return null
  if ((patch.productId === undefined) !== (patch.quantity === undefined)) return null
  if ((patch.suggestedSeats === undefined) !== (patch.suggestionReason === undefined)) return null
  if (
    ['size', 'ice', 'sugar'].some((key) => patch[key] !== undefined) &&
    patch.productId === undefined
  )
    return null
  if (
    patch.fulfillment !== undefined &&
    !['pickup', 'delivery'].includes(String(patch.fulfillment))
  )
    return null
  if (
    !Object.keys(patch).length ||
    Object.entries(patch).some(([key, value]) => {
      if (!allowed[String(raw.service)]!.includes(key)) return true
      if (key === 'count')
        return (
          !Number.isInteger(value) ||
          Number(value) < 1 ||
          Number(value) > (raw.service === 'bus' ? 4 : 10)
        )
      if (key === 'quantity')
        return !Number.isInteger(value) || Number(value) < 0 || Number(value) > 10
      if (key === 'seats' || key === 'suggestedSeats')
        return (
          !Array.isArray(value) ||
          value.length > 10 ||
          value.some((v) => typeof v !== 'string' || !/^[A-Z][0-9]{1,2}$/.test(v))
        )
      return typeof value !== 'string' || !value.trim() || value.length > 120
    })
  )
    return null
  return raw as unknown as UiAction
}
