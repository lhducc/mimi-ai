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
        <p className={styles.note}>Phiên bản 23/11/2026</p>
        <p>
          MiMi hiện lưu tài khoản trên thiết bị. Số điện thoại chưa được xác minh quyền sở hữu qua
          SMS. Tính năng thanh toán và gửi đơn đến cửa hàng đang phát triển.
        </p>
        <h3>Thông tin và mục đích sử dụng</h3>
        <p>
          Số điện thoại làm tên đăng nhập, mật khẩu được lưu dạng băm trên thiết bị để kiểm tra
          trong bản demo FE. Tài khoản demo cũ dùng mật khẩu 123456. Không dùng mật khẩu thật của
          dịch vụ khác. Tên, email và địa chỉ giúp quản lý hồ sơ, điền sẵn thông tin khi trải nghiệm
          đặt vé hoặc đồ uống. Các lựa chọn đã lưu giúp bạn tiếp tục tác vụ, xem lại lịch sử. Danh
          sách việc cần nhớ và thời gian bạn chọn giúp quản lý kế hoạch cá nhân ngay trên thiết bị;
          chưa gửi thông báo nền. Không sử dụng để quảng cáo.
        </p>
        <h3>Lưu ở đâu, trong bao lâu?</h3>
        <p>
          Hồ sơ, địa chỉ, thời điểm đồng ý, việc cần nhớ và lựa chọn đã lưu được lưu trong trình
          duyệt trên thiết bị này cho tới khi bạn xóa tài khoản hoặc xóa dữ liệu trang. Đăng xuất
          kết thúc phiên nhưng giữ tài khoản để đăng nhập lại. Người có quyền truy cập trình duyệt
          có thể đọc dữ liệu này; đây chưa phải hệ thống tài khoản được bảo mật bằng máy chủ.
        </p>
        <p>
          MiMi không gửi các trường thông tin này đến máy chủ MiMi, MoMo, rạp hay cửa hàng. Trang
          web và tài nguyên vẫn được tải qua dịch vụ lưu trữ website; không có dịch vụ phân tích
          hoặc quảng cáo được gắn thêm vào luồng này.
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
          tin tài khoản khỏi trình duyệt này, chọn “Xóa tài khoản” trong hồ sơ. Việc này kết thúc
          phiên và xóa hồ sơ, địa chỉ, lựa chọn đã lưu của tài khoản; không ảnh hưởng tài khoản khác
          trên cùng trình duyệt. Quyền vị trí có thể thu hồi trong cài đặt trình duyệt.
        </p>
        <p>
          Nếu chưa đồng ý, bạn có thể quay về trang giới thiệu và hoàn tất thiết lập sau. GPS không
          phải điều kiện tạo tài khoản.
        </p>
        <p className={styles.note}>
          Chính sách mô tả cách MiMi xử lý dữ liệu hiện tại trên thiết bị. Nội dung sẽ được cập nhật
          khi có thay đổi về cách lưu trữ và kết nối dịch vụ.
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
