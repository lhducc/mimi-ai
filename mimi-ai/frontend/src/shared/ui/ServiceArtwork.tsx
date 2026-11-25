import type { Service } from '@/shared/types/services'
import { ProductArt } from './Brand'
import bus from '@/shared/assets/services/bus.webp'

export function ServiceArtwork({ service }: { service: Service | 'jollibee' }) {
  return service === 'bus' ? (
    <img src={bus} alt="" width={80} height={80} />
  ) : (
    <ProductArt kind={service === 'cinema' ? 'popcorn' : service} />
  )
}
