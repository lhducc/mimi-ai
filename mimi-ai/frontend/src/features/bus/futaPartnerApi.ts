export type FutaStop = { station_id: string; name: string; address: string; time_local: string }
export type FutaSeat = { code: string; row: number; col: number; status: string; price: number }
export type FutaTrip = {
  id: string
  depart_at: string
  arrive_at: string
  depart_local: string
  arrive_local: string
  duration_minutes: number
  price: number
  seats_available: number
  seats_total: number
  operator: { name: string }
  bus_type: { id: string; name: string; seat_count: number; deck_count: number }
  route: { origin_city: string; dest_city: string }
}
export type FutaDetail = FutaTrip & {
  decks: { deck: number; label: string; rows: number; cols: number; seats: FutaSeat[] }[]
  pickup_points: FutaStop[]
  dropoff_points: FutaStop[]
}
export type BusQuery = { origin: string; destination: string; date: string; count: number }
export type BusQuote = {
  pricing: {
    total: number
    subtotal: number
    lines: { label: string; amount: number }[]
    issues: { code: string; message: string; severity: string }[]
    ready_to_checkout: boolean
  }
  revision: number
  expiresAt: string
}
export function tripSummary(trips: FutaTrip[]) {
  return trips.map((t) => ({
    id: t.id,
    time: t.depart_local,
    arrival: t.arrive_local,
    duration: t.duration_minutes / 60,
    price: t.price,
    type: t.bus_type.name,
    available: t.seats_available,
  }))
}
