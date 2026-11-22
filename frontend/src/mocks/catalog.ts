import type { Movie } from '@/features/cinema/types'
import dunePoster from '@/shared/assets/posters/dune.jpg'
import insideOutPoster from '@/shared/assets/posters/inside-out.jpg'
import deadpoolPoster from '@/shared/assets/posters/deadpool.jpg'
// Demo catalog, not live prices, availability or cinema ratings.
export const movies: Movie[] = [
  {
    id: 'dune',
    title: 'Dune: Phần Hai',
    genre: 'Khoa học viễn tưởng',
    duration: 166,
    rating: '8.8',
    age: 'T16',
    poster: dunePoster,
    color: '#9e491c',
  },
  {
    id: 'inside-out',
    title: 'Những mảnh ghép cảm xúc 2',
    genre: 'Hoạt hình · Gia đình',
    duration: 96,
    rating: '8.6',
    age: 'P',
    poster: insideOutPoster,
    color: '#7565ca',
  },
  {
    id: 'deadpool',
    title: 'Deadpool & Wolverine',
    genre: 'Hành động · Hài',
    duration: 128,
    rating: '8.2',
    age: 'T18',
    poster: deadpoolPoster,
    color: '#b84d3d',
  },
]
export const theaters = ['Cinestar Quốc Thanh', 'Cinestar Hai Bà Trưng', 'Cinestar Sinh Viên']
export const showtimes = ['18:00', '19:15', '20:30', '21:15']
export const seatPrice = 65000
export const products = [
  {
    id: 'burger',
    brand: 'Jollibee',
    title: 'Burger bò phô mai',
    subtitle: 'Bánh mềm, bò và phô mai',
    price: 45000,
    art: 'burger' as const,
  },
  {
    id: 'combo',
    brand: 'Jollibee',
    title: 'Combo burger vui vẻ',
    subtitle: '2 burger bò phô mai',
    price: 85000,
    art: 'burgerDuo' as const,
  },
  {
    id: 'coffee',
    brand: 'Highlands',
    title: 'Phin sữa đá',
    subtitle: 'Cà phê đậm vị · cỡ vừa',
    price: 39000,
    art: 'coffee' as const,
  },
  {
    id: 'latte',
    brand: 'Highlands',
    title: 'Bạc xỉu đá',
    subtitle: 'Thơm cà phê, ngọt dịu vị sữa',
    price: 45000,
    art: 'latte' as const,
  },
]
export function money(amount: number) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount)
}
