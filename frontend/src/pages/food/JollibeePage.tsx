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
        <p>Chờ MiMi thêm chút nha, mình uống cà phê hay xem phim trước nhé?</p>
        <div className={styles.actions}>
          <button className={styles.service} onClick={() => go('highlands')}>
            <span aria-hidden="true">
              <ProductArt kind="highlands" />
            </span>
            <span>Highlands Coffee</span>
          </button>
          <button className={styles.service} onClick={() => go('cinema')}>
            <span aria-hidden="true">
              <ProductArt kind="popcorn" />
            </span>
            <span>Vé xem phim</span>
          </button>
        </div>
      </section>
    </div>
  )
}
