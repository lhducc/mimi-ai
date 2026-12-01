import { ProductArt } from './Brand'
import { Icon } from './Icon'
import { money } from '@/mocks/catalog'
import styles from './BookingOutcome.module.css'

type Props = {
  state: 'saved' | 'failed' | 'expired'
  image?: string
  title: string
  subtitle: string
  details: string
  amount: number
  description: string
  primaryLabel?: string
  onPrimary?: () => void
  secondaryLabel?: string
  onSecondary?: () => void
}
export function BookingOutcome({
  state,
  image,
  title,
  subtitle,
  details,
  amount,
  description,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
}: Props) {
  const saved = state === 'saved'
  return (
    <section
      className={styles.card}
      aria-label={saved ? 'Lựa chọn đã lưu' : 'Trạng thái thanh toán'}
    >
      <div className={styles.content}>
        <div className={styles.art} aria-hidden="true">
          <ProductArt kind="wallet" />
          <span className={styles.badge}>
            <Icon name={saved ? 'check' : state === 'expired' ? 'clock' : 'close'} size={22} />
          </span>
        </div>
        <div className={styles.body}>
          <span className={styles.eyebrow}>MiMi · {saved ? 'Ví tiện ích' : 'Đặt vé'}</span>
          <h2>
            {saved
              ? 'Đã lưu vào Ví tiện ích'
              : state === 'expired'
                ? 'Phiên đã hết hạn'
                : 'Chưa thể hoàn tất'}
          </h2>
          <p className={styles.description}>{description}</p>
          <div className={styles.receipt}>
            {image && <img src={image} alt="" />}
            <div>
              <strong>{title}</strong>
              <p>{subtitle}</p>
              <p>{details}</p>
            </div>
          </div>
          <div className={styles.total}>
            <span>{saved ? 'Giá trị lựa chọn' : 'Tổng tiền'}</span>
            <strong>{money(amount)}</strong>
          </div>
        </div>
      </div>
      <div className={styles.actions}>
        {onSecondary && (
          <button className="soft-button" onClick={onSecondary}>
            {secondaryLabel}
          </button>
        )}
        {onPrimary && (
          <button className="primary-button" onClick={onPrimary}>
            {primaryLabel}
            <Icon name="arrowRight" size={17} />
          </button>
        )}
      </div>
    </section>
  )
}
