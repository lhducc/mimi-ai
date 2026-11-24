import { useApp } from '@/app/AppContext'
import { ProductArt } from '@/shared/ui/Brand'
import { Icon } from '@/shared/ui/Icon'
import styles from './PartnerModule.module.css'

export function JollibeePage() {
  const { go } = useApp()
  return (
    <div className="page-stack">
      <div className="back-heading">
        <button className="icon-button" aria-label="Về trang chủ" onClick={() => go('home')}>
          <Icon name="arrowLeft" />
        </button>
        <h1>Jollibee</h1>
      </div>
      <section className={`glass ${styles.developing}`} aria-labelledby="jollibee-status">
        <ProductArt kind="jollibee" className={styles.logo} />
        <span className={styles.badge}>Đang phát triển</span>
        <h2 id="jollibee-status">Chưa hỗ trợ đặt món</h2>
        <p>Menu và chức năng đặt món chưa khả dụng.</p>
        <div className={styles.actions}>
          <button className="primary-button" onClick={() => go('highlands')}>
            Thử Highlands <Icon name="coffee" size={18} />
          </button>
          <button className="soft-button" onClick={() => go('cinema')}>
            Chọn vé xem phim <Icon name="ticket" size={18} />
          </button>
        </div>
      </section>
    </div>
  )
}
