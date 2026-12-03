import type { Service } from '@/shared/types/services'

export type CinemaSearchResults = {
  movie: string
  date: string
  complete: boolean
  matches: { branchId: string; movieId: string; theater: string; time: string }[]
}

export type UiPatch = {
  cinemaSearch?: CinemaSearchResults
  partnerView?: 'price' | 'duration' | 'arrival' | 'seats' | 'sizes' | 'cart' | 'clear'
  departAfter?: string
  arriveBefore?: string
  maxPrice?: number
  referenceIndex?: number
  seatOptionIndex?: number
  lineIndex?: number
  unitIndex?: number
  focusProductId?: string
  origin?: string
  destination?: string
  pickup?: string
  dropoff?: string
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
  options?: string[]
  step?: string
  contextView?: string
  comparisonScope?: 'day' | 'week'
  afterTime?: string
  endBefore?: string
  partySize?: number
  seatPreference?: 'couple' | 'adjacent'
  seatKind?: 'vip' | 'standard' | 'any'
  seatSide?: 'left' | 'right' | 'center' | 'any'
  focusDate?: string
  focusTime?: string
  optionIndex?: number
}
export type UiState = Record<string, unknown>
export type UiActionResult = { ok: boolean; error?: string; state?: UiState }
export type UiHandler = (
  patch: UiPatch,
  isCurrent?: () => boolean,
) => UiActionResult | Promise<UiActionResult>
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
    bus: [
      'origin',
      'destination',
      'date',
      'count',
      'tripId',
      'seats',
      'pickup',
      'dropoff',
      'step',
      'partnerView',
      'departAfter',
      'arriveBefore',
      'maxPrice',
      'referenceIndex',
      'seatOptionIndex',
    ],
    cinema: [
      'cinemaSearch',
      'theater',
      'movieId',
      'date',
      'time',
      'count',
      'seats',
      'suggestedSeats',
      'suggestionReason',
      'step',
      'contextView',
      'comparisonScope',
      'afterTime',
      'endBefore',
      'partySize',
      'seatPreference',
      'seatKind',
      'seatSide',
      'focusDate',
      'focusTime',
      'optionIndex',
    ],
    highlands: [
      'partnerView',
      'focusProductId',
      'lineIndex',
      'unitIndex',
      'productId',
      'quantity',
      'fulfillment',
      'storeId',
      'size',
      'ice',
      'sugar',
      'options',
      'step',
    ],
  }
  const patch = raw.patch as Record<string, unknown>
  if (
    (patch.seatKind !== undefined || patch.seatSide !== undefined) &&
    patch.contextView !== 'seats'
  )
    return null
  if (
    patch.seatPreference !== undefined &&
    (patch.contextView !== 'seats' || patch.partySize !== 2)
  )
    return null
  if (
    ['comparisonScope', 'afterTime', 'endBefore', 'focusDate', 'focusTime', 'partySize'].some(
      (key) => patch[key] !== undefined,
    ) &&
    patch.contextView === undefined
  )
    return null
  if (
    patch.optionIndex !== undefined &&
    ['seats', 'suggestedSeats', 'contextView', 'theater', 'movieId', 'date', 'time'].some(
      (key) => patch[key] !== undefined,
    )
  )
    return null
  const steps: Record<string, string[]> = {
    bus: ['search', 'trips', 'seats', 'stops', 'review'],
    cinema: ['theaters', 'movies', 'times', 'seats', 'review'],
    highlands: ['receive', 'menu', 'review'],
  }
  if (patch.step !== undefined && !steps[String(raw.service)]!.includes(String(patch.step)))
    return null
  if (
    raw.service === 'highlands' &&
    patch.lineIndex === undefined &&
    patch.unitIndex === undefined &&
    (patch.productId === undefined) !== (patch.quantity === undefined)
  )
    return null
  if (
    ['departAfter', 'arriveBefore', 'maxPrice', 'focusProductId'].some(
      (key) => patch[key] !== undefined,
    ) &&
    patch.partnerView === undefined
  )
    return null
  if (patch.partnerView !== undefined) {
    const views =
      raw.service === 'bus'
        ? ['price', 'duration', 'arrival', 'seats', 'clear']
        : raw.service === 'highlands'
          ? ['sizes', 'cart', 'clear']
          : []
    if (
      !views.includes(String(patch.partnerView)) ||
      Object.keys(patch).some(
        (k) =>
          ![
            'partnerView',
            'departAfter',
            'arriveBefore',
            'maxPrice',
            'focusProductId',
            'lineIndex',
          ].includes(k),
      )
    )
      return null
  }
  if (
    patch.unitIndex !== undefined &&
    (patch.lineIndex !== undefined ||
      (patch.quantity !== undefined && ![0, 1].includes(Number(patch.quantity))))
  )
    return null
  if (
    patch.referenceIndex !== undefined &&
    ['tripId', 'origin', 'destination', 'date', 'count', 'seats', 'seatOptionIndex'].some(
      (k) => patch[k] !== undefined,
    )
  )
    return null
  if (patch.seatOptionIndex !== undefined && Object.keys(patch).length !== 1) return null
  if ((patch.suggestedSeats === undefined) !== (patch.suggestionReason === undefined)) return null
  if (
    ['size', 'ice', 'sugar', 'options'].some((key) => patch[key] !== undefined) &&
    patch.productId === undefined &&
    patch.lineIndex === undefined &&
    patch.unitIndex === undefined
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
      if (key === 'cinemaSearch') {
        const result = value as CinemaSearchResults | null
        return !result || typeof result.movie !== 'string' || result.movie.length > 240 ||
          !/^\d{4}-\d{2}-\d{2}$/.test(result.date) || typeof result.complete !== 'boolean' ||
          !Array.isArray(result.matches) || result.matches.length > 5000 ||
          result.matches.some((s) => !s || ['branchId', 'movieId', 'theater', 'time'].some(
            (k) => typeof s[k as keyof typeof s] !== 'string' || s[k as keyof typeof s].length > 240,
          ) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s.time)) || Object.keys(patch).length !== 1
      }
      if (key === 'partnerView')
        return !['price', 'duration', 'arrival', 'seats', 'sizes', 'cart', 'clear'].includes(
          String(value),
        )
      if (['referenceIndex', 'seatOptionIndex', 'lineIndex', 'unitIndex', 'maxPrice'].includes(key))
        return (
          !Number.isInteger(value) ||
          Number(value) < (key === 'maxPrice' ? 0 : 1) ||
          Number(value) >
            ({
              referenceIndex: 100,
              seatOptionIndex: 3,
              lineIndex: 20,
              unitIndex: 400,
              maxPrice: 100000000,
            }[key] ?? 0)
        )
      if (key === 'departAfter' || key === 'arriveBefore')
        return typeof value !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)
      if (key === 'comparisonScope') return value !== 'day' && value !== 'week'
      if (key === 'seatPreference') return value !== 'couple' && value !== 'adjacent'
      if (key === 'seatKind') return !['vip', 'standard', 'any'].includes(String(value))
      if (key === 'seatSide') return !['left', 'right', 'center', 'any'].includes(String(value))
      if (key === 'contextView')
        return ![
          'schedule',
          'price',
          'availability',
          'adjacent',
          'endTime',
          'seats',
          'clear',
        ].includes(String(value))
      if (key === 'afterTime' || key === 'endBefore' || key === 'focusTime')
        return typeof value !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)
      if (key === 'focusDate')
        return typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)
      if (key === 'partySize' || key === 'optionIndex')
        return (
          !Number.isInteger(value) ||
          Number(value) < 1 ||
          Number(value) > (key === 'partySize' ? 8 : 3)
        )
      if (key === 'count')
        return (
          !Number.isInteger(value) ||
          Number(value) < 1 ||
          Number(value) > (raw.service === 'bus' ? 5 : 10)
        )
      if (key === 'quantity')
        return !Number.isInteger(value) || Number(value) < 0 || Number(value) > 20
      if (key === 'options')
        return (
          !Array.isArray(value) ||
          value.length > 10 ||
          value.some((v) => typeof v !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(v))
        )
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
