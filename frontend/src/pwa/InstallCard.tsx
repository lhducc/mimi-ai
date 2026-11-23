import { useRef, useState } from 'react'
import { Icon } from '@/shared/ui/Icon'
import { promptInstallation, useInstallation } from './installation'
import styles from './InstallCard.module.css'

export function InstallCard() {
  const install = useInstallation()
  const dialog = useRef<HTMLDialogElement>(null)
  const ios =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const [platform, setPlatform] = useState(
    ios ? 'iphone' : /Android/.test(navigator.userAgent) ? 'android' : 'desktop',
  )
  async function installOrGuide() {
    if (!install.available || !(await promptInstallation())) dialog.current?.showModal()
  }
  return (
    <div className={styles.card} aria-label="Cài MiMi lên thiết bị">
      <img
        className={styles.appIcon}
        src="/icons/pwa-192x192.png?v=2"
        alt=""
        width={48}
        height={48}
      />
      <div className={styles.copy}>
        <strong>MiMi ngay trên màn hình chính</strong>
        <span>Mở MiMi từ icon, như một ứng dụng.</span>
      </div>
      {install.installed ? (
        <a className={styles.button} href="#home">
          Mở MiMi <Icon name="arrowRight" size={16} />
        </a>
      ) : (
        <button className={styles.button} disabled={install.busy} onClick={installOrGuide}>
          {install.busy ? 'Đang mở…' : install.available ? 'Cài MiMi' : 'Cách cài MiMi'}
          <Icon name="plus" size={16} />
        </button>
      )}
      {install.message && (
        <p className={styles.message} aria-live="polite">
          {install.message}
        </p>
      )}
      <dialog className={styles.dialog} ref={dialog} aria-labelledby="install-title">
        <div className={styles.dialogHeader}>
          <img src="/icons/pwa-192x192.png?v=2" alt="" width={52} height={52} />
          <div className={styles.dialogHeading}>
            <span>MiMi</span>
          </div>
          <button
            autoFocus
            aria-label="Đóng hướng dẫn cài MiMi"
            onClick={() => dialog.current?.close()}
          >
            <Icon name="close" />
          </button>
        </div>
        <h2 id="install-title">Thêm MiMi vào màn hình chính</h2>
        <p>Chọn thiết bị để xem cách cài.</p>
        <div className={styles.platforms}>
          {[
            ['iphone', 'iPhone / iPad'],
            ['android', 'Android'],
            ['desktop', 'Máy tính'],
          ].map(([id, label]) => (
            <button key={id} aria-pressed={platform === id} onClick={() => setPlatform(id!)}>
              {label}
            </button>
          ))}
        </div>
        {platform === 'iphone' ? (
          <ol>
            <li>Mở trang MiMi bằng Safari.</li>
            <li>
              Chọn <strong>Chia sẻ</strong> trong thanh công cụ hoặc menu trình duyệt.
            </li>
            <li>
              Chọn <strong>Thêm vào Màn hình chính</strong>, bật “Mở dưới dạng ứng dụng web” nếu có
              rồi chọn <strong>Thêm</strong>.
            </li>
          </ol>
        ) : platform === 'android' ? (
          <ol>
            <li>Mở trang MiMi bằng Chrome.</li>
            <li>
              Mở menu <strong>⋮</strong> ở góc trình duyệt.
            </li>
            <li>
              Chọn <strong>Cài đặt ứng dụng</strong> hoặc <strong>Thêm vào màn hình chính</strong>,
              rồi xác nhận.
            </li>
          </ol>
        ) : (
          <ol>
            <li>Mở MiMi bằng Chrome hoặc Edge.</li>
            <li>Chọn biểu tượng cài ứng dụng trên thanh địa chỉ, hoặc mở menu trình duyệt.</li>
            <li>
              Chọn <strong>Cài đặt MiMi</strong> nếu được hỗ trợ, rồi xác nhận.
            </li>
          </ol>
        )}
        <p className={styles.note}>
          Tên mục có thể khác theo trình duyệt. Nếu chưa thấy tùy chọn cài, bạn vẫn có thể dùng MiMi
          ngay trên web.
        </p>
        <a className={styles.button} href="#home" onClick={() => dialog.current?.close()}>
          Dùng MiMi trên web <Icon name="arrowRight" size={16} />
        </a>
      </dialog>
    </div>
  )
}
