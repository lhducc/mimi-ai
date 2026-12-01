import type { Movie } from '@/features/cinema/types'
import dunePoster from '@/shared/assets/posters/dune.jpg'
import insideOutPoster from '@/shared/assets/posters/inside-out.jpg'
import deadpoolPoster from '@/shared/assets/posters/deadpool.jpg'
// Demo catalog, not live prices, availability or cinema ratings.
import fixture from '../../../fixtures/services.json' with { type: 'json' }
const posters: Record<string, string> = {
  dune: dunePoster,
  'inside-out': insideOutPoster,
  deadpool: deadpoolPoster,
}
export const movies: Movie[] = fixture.movies.map((movie) => ({
  ...movie,
  poster: posters[movie.id]!,
}))
export const theaters = fixture.theaters
export const showtimes = fixture.showtimes
export const seatPrice = fixture.seatPrice
export const products = fixture.products.map((product) => ({
  ...product,
  art: product.art as 'coffee' | 'latte',
}))
export function money(amount: number) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount)
}
