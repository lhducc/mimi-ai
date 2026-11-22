export type Movie = {
  id: string
  title: string
  genre: string
  duration: number
  rating: string
  age: string
  poster: string
  color: string
}
export type Booking = { movieId: string; theater: string; time: string; seats: string[] }
export type DemoOrder = {
  id: string
  title: string
  detail: string
  amount: number
  kind: 'cinema' | 'food'
  createdAt: string
}
export type Profile = {
  name: string
  email: string
  phone: string
  area: string
  genres: string[]
  ready: boolean
}
