import type { ReactNode } from 'react'
import { useEffect, useRef } from 'react'
import { Icon } from '@/shared/ui/Icon'
import styles from './Account.module.css'

export function AccountDialog({
  title,
  children,
  close,
}: {
  title: string
  children: ReactNode
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    const previousFocus = document.activeElement
    dialog?.showModal()
    return () => {
      dialog?.close()
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected)
        previousFocus.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      onCancel={close}

      aria-labelledby="account-dialog-title"
    >
      <div className={styles.dialogHeader}>
        <h2 id="account-dialog-title">{title}</h2>
        <button type="button" className={styles.close} aria-label="Đóng" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  )
}
export function PrivacyPolicy({ close }: { close: () => void }) {
  return (
    <AccountDialog title="Chính sách dữ liệu của MiMi" close={close}>
      <div className={styles.policy}>
        <p className={styles.note}>Phiên bản 03/12/2026</p>
        <p>
          Tài khoản, hồ sơ, địa chỉ và lịch cá nhân được lưu trên máy chủ MiMi. Số điện thoại dùng
          để đăng nhập và chưa được xác minh qua SMS.
        </p>
        <h3>Thông tin và mục đích sử dụng</h3>
        <p>
          Mật khẩu được băm trên máy chủ. Hồ sơ và địa chỉ hỗ trợ điền thông tin dịch vụ. MiMi đọc
          lịch đã lưu để trả lời câu hỏi, phát hiện xung đột và gợi ý khung giờ trong hội thoại. Nội
          dung liên quan có thể được gửi đến nhà cung cấp AI đang phục vụ MiMi. Không sử dụng lịch
          để quảng cáo.
        </p>
        <h3>Lưu ở đâu, trong bao lâu?</h3>
        <p>
          Dữ liệu tài khoản và lịch được giữ trên máy chủ tới khi bạn xóa. Trình duyệt giữ phiên
          đăng nhập trong tab và có thể giữ bản lưu hồ sơ, lựa chọn dịch vụ từ các phiên trước. Đăng
          xuất kết thúc phiên hiện tại. Lời nhắc đến giờ hiển thị khi bạn mở MiMi, thông báo khi
          đóng ứng dụng chưa được hỗ trợ.
        </p>
        <h3>Vị trí là lựa chọn riêng của bạn</h3>
        <p>
          Chỉ khi bạn bấm “Lấy vị trí hiện tại” và cho phép trình duyệt, MiMi mới lấy một lần tọa độ
          và độ chính xác để gắn vào địa chỉ đang nhập. Không theo dõi nền. Khi bạn bấm nút lấy vị
          trí, tọa độ được gửi đến Photon (komoot) để tra địa chỉ từ OpenStreetMap; dịch vụ cũng
          nhận địa chỉ IP khi xử lý yêu cầu. Không gửi tên, số điện thoại hoặc email kèm yêu cầu tra
          địa chỉ. Tọa độ chỉ lưu khi bạn lưu địa chỉ. Bạn luôn có thể nhập tay hoặc gỡ tọa độ trước
          khi lưu.
        </p>
        <h3>Chỉnh sửa, rút đồng ý và xóa</h3>
        <p>
          Bạn có thể xem, sửa hồ sơ, thêm hoặc xóa địa chỉ ở Cá nhân. Để rút lại đồng ý và xóa thông
          tin tài khoản trên máy chủ, chọn “Xóa tài khoản” trong hồ sơ. Việc này kết thúc phiên và
          xóa hồ sơ, địa chỉ, lịch của tài khoản. Quyền vị trí có thể thu hồi trong cài đặt trình
          duyệt.
        </p>
        <p>
          Nếu chưa đồng ý, bạn có thể quay về trang giới thiệu và hoàn tất thiết lập sau. GPS không
          phải điều kiện tạo tài khoản.
        </p>
        <p className={styles.note}>
          Chính sách mô tả cách MiMi xử lý dữ liệu tài khoản và lịch cá nhân. Nội dung sẽ được cập
          nhật khi có thay đổi về cách lưu trữ và kết nối dịch vụ.
        </p>
        <a
          href="https://vanban.chinhphu.vn/?docid=214590&pageid=27160"
          target="_blank"
          rel="noreferrer"
        >
          Tham khảo Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15
        </a>
      </div>
      <button className="primary-button full" onClick={close}>
        Đã đọc chính sách
      </button>
    </AccountDialog>
  )
}
