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
