import { useApp } from '@/app/AppContext'
import { ProductArt } from '@/shared/ui/Brand'
import travel from '@/shared/assets/services/travel.webp'
import flight from '@/shared/assets/services/flight.webp'
import train from '@/shared/assets/services/train.webp'
import bus from '@/shared/assets/services/bus.webp'
import metro from '@/shared/assets/services/metro.webp'
import hotel from '@/shared/assets/services/hotel.webp'
import vietlott from '@/shared/assets/services/vietlott.webp'
import lottery from '@/shared/assets/services/lottery.webp'
import googlePlay from '@/shared/assets/services/google-play.webp'
import appStore from '@/shared/assets/services/app-store.webp'
import starbucks from '@/shared/assets/services/starbucks.webp'
import styles from './ServiceDirectory.module.css'

const services = [
  { name: 'Du lịch - Đi lại', image: travel },
  { name: 'Vé máy bay', image: flight },
  { name: 'Vé tàu hỏa', image: train },
  { name: 'Vé xe khách', image: bus, target: 'bus' },
  { name: 'Mua vé Metro', image: metro },
  { name: 'Đặt phòng khách sạn', image: hotel },
  { name: 'Mua vé xem phim', art: 'popcorn', target: 'cinema' },
  { name: 'Vietlott SMS', image: vietlott },
  { name: 'Mua hộ vé số', image: lottery },
  { name: 'Mã thẻ Google Play', image: googlePlay },
  { name: 'App Store Card', image: appStore },
  { name: 'Jollibee Vietnam', art: 'jollibee', target: 'jollibee' },
  { name: 'Highlands Coffee', art: 'highlands', target: 'highlands' },
  { name: 'Starbucks', image: starbucks },
] as const

export function ServiceDirectory() {
  const { go, notify } = useApp()
  return (
    <section className={styles.directory} aria-label="Dịch vụ MiMi">
      <ul className={styles.grid}>
        {services.map((service) => {
          const target = 'target' in service ? service.target : undefined
          const content = (
            <>
              <span className={styles.artwork} aria-hidden="true">
                {'image' in service ? (
                  <img src={service.image} alt="" width={128} height={128} loading="lazy" />
                ) : (
                  <ProductArt kind={service.art} />
                )}
              </span>
              <span className={styles.name}>{service.name}</span>
              {!target && <span className={styles.status}>Đang phát triển</span>}
              {(target === 'bus' || target === 'jollibee') && (
                <span className={styles.status}>Sắp có</span>
              )}
            </>
          )
          return (
            <li key={service.name}>
              {target ? (
                <button
                  className={`${styles.card} glass`}
                  aria-label={service.name}
                  onClick={() => {
                    if (target === 'bus') {
                      notify('Vé xe khách đang phát triển. MiMi chưa hỗ trợ đặt vé xe.')
                    } else {
                      go(target)
                    }
                  }}
                >
                  {content}
                </button>
              ) : (
                <div className={`${styles.card} ${styles.developing}`}>{content}</div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
