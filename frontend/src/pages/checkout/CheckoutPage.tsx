import { useState } from 'react'
import { useApp } from '@/app/AppContext'
import { Icon } from '@/shared/ui/Icon'
import { movies, money, seatPrice } from '@/mocks/catalog'
export function CheckoutPage() {
  const { booking, profile, go, addOrder } = useApp()
  const [contact, setContact] = useState({
    name: profile.name,
    phone: profile.phone,
    email: profile.email,
  })
  const [stage, setStage] = useState<'review' | 'waiting' | 'success' | 'failed' | 'expired'>(
    'review',
  )
  const movie = movies.find((item) => item.id === booking.movieId) ?? movies[0]!
  const amount = booking.seats.length * seatPrice
  if (!booking.seats.length)
    return (
      <div className="empty-state">
        <Icon name="ticket" size={54} />
        <h1>Bạn chưa chọn ghế</h1>
        <p>Mình quay lại chọn chỗ ngồi nhé.</p>
        <button className="primary-button" onClick={() => go('seats')}>
          Chọn ghế
        </button>
      </div>
    )
  function success() {
    addOrder({
      id: `DEMO-${crypto.randomUUID().slice(0, 8)}`,
      title: movie.title,
      detail: `${booking.theater} · ${booking.time} · Ghế ${booking.seats.join(', ')}`,
      amount,
      kind: 'cinema',
      createdAt: new Date().toISOString(),
    })
    setStage('success')
  }
  return (
    <div className={`page-stack checkout-page checkout-${stage}`}>
      <div className="back-heading">
        <button className="icon-button" onClick={() => go('seats')} aria-label="Quay lại chọn ghế">
          <Icon name="arrowLeft" />
        </button>
        <h1>
          {stage === 'success'
            ? 'Chiếc hẹn đã sẵn sàng!'
            : stage === 'review'
              ? 'Xem lại trước khi thanh toán'
              : 'Thanh toán demo'}
        </h1>
      </div>
      {stage === 'review' ? (
        <div className="checkout-review-grid">
          <section className="glass receipt">
            <div className="receipt-movie">
              <img src={movie.poster} alt="" />
              <div>
                <span className="ticket-status">Vé phim · Demo</span>
                <h2>{movie.title}</h2>
                <span className="receipt-format">2D · Phòng 02</span>
              </div>
            </div>
            <div className="receipt-row">
              <span>Rạp chiếu</span>
              <strong>{booking.theater}</strong>
            </div>
            <div className="receipt-row">
              <span>Suất chiếu</span>
              <strong>Hôm nay · {booking.time} · 2D</strong>
            </div>
            <div className="receipt-row">
              <span>Ghế ngồi</span>
              <strong>{booking.seats.join(', ')}</strong>
            </div>
            <div className="receipt-row receipt-total">
              <span>Tổng thanh toán</span>
              <strong>{money(amount)}</strong>
            </div>
            <button className="text-button receipt-edit" onClick={() => go('seats')}>
              Đổi ghế hoặc suất chiếu <Icon name="chevronRight" size={16} />
            </button>
          </section>
          <form
            className="glass profile-form"
            onSubmit={(e) => {
              e.preventDefault()
              setStage('waiting')
            }}
          >
            <h2>Thông tin nhận vé</h2>
            <p className="checkout-contact-note">
              Đã điền từ hồ sơ. Bạn có thể sửa cho riêng đơn này.
            </p>
            <label>
              Họ tên
              <input
                required
                value={contact.name}
                maxLength={60}
                onChange={(e) => setContact({ ...contact, name: e.target.value })}
              />
            </label>
            <div className="form-grid">
              <label>
                Email nhận vé
                <input
                  required
                  type="email"
                  value={contact.email}
                  onChange={(e) => setContact({ ...contact, email: e.target.value })}
                />
              </label>
              <label>
                Số điện thoại
                <input
                  required
                  type="tel"
                  pattern="0[0-9]{9}"
                  title="10 chữ số, bắt đầu bằng 0"
                  value={contact.phone}
                  onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                />
              </label>
            </div>
            <p className="privacy-note">
              <Icon name="shield" size={17} />
              Chỉ sửa thông tin đơn này. Hồ sơ của bạn không thay đổi.
            </p>
            <div className="payment-method">
              <span className="momo-mark">momo</span>
              <div>
                <strong>Thanh toán qua MoMo</strong>
                <small>Luồng mô phỏng · Không trừ tiền</small>
              </div>
              <Icon name="check" size={20} />
            </div>
            <button className="primary-button full" type="submit">
              Xem bước thanh toán demo <Icon name="arrowRight" size={18} />
            </button>
          </form>
        </div>
      ) : (
        <section className={`payment-state glass state-${stage}`}>
          <div className="state-icon">
            <Icon
              name={stage === 'success' ? 'check' : stage === 'waiting' ? 'wallet' : 'clock'}
              size={34}
            />
          </div>
          <h2>
            {
              {
                waiting: 'Chờ bạn xác nhận',
                success: 'Đã hoàn tất trải nghiệm',
                failed: 'Thanh toán chưa hoàn tất',
                expired: 'Phiên trải nghiệm đã hết hạn',
              }[stage]
            }
          </h2>
          <p>
            {stage === 'success'
              ? 'Vé demo đã nằm trong Tiện ích của bạn. Vé này không dùng để vào rạp.'
              : 'Đây là màn hình mô phỏng. Chưa tạo đơn Cinestar hay kết nối cổng thanh toán MoMo.'}
          </p>
          {stage === 'waiting' && (
            <>
              <div className="desktop-payment">
                <div className="qr-placeholder">
                  <Icon name="wallet" size={48} />
                  <strong>Vị trí mã QR MoMo</strong>
                  <span>Chưa phát hành mã thanh toán</span>
                </div>
                <p>Trên máy tính: quét QR do đối tác cung cấp.</p>
              </div>
              <div className="mobile-payment">
                <span className="momo-mark large">momo</span>
                <p>Trên điện thoại: mở link thanh toán của đơn trong MoMo khi có tích hợp thật.</p>
              </div>
              <div className="demo-scenarios">
                <span className="small-label">THỬ TRẠNG THÁI GIAO DIỆN</span>
                <button className="primary-button full" onClick={success}>
                  Mô phỏng thành công <Icon name="check" size={18} />
                </button>
                <div>
                  <button className="soft-button" onClick={() => setStage('failed')}>
                    Không thành công
                  </button>
                  <button className="soft-button" onClick={() => setStage('expired')}>
                    Hết hạn
                  </button>
                </div>
              </div>
            </>
          )}
          {stage === 'success' ? (
            <button className="primary-button" onClick={() => go('tickets')}>
              Xem vé trải nghiệm <Icon name="ticket" size={18} />
            </button>
          ) : (
            stage !== 'waiting' && (
              <button className="primary-button" onClick={() => setStage('review')}>
                Kiểm tra lại đơn <Icon name="arrowRight" size={18} />
              </button>
            )
          )}
        </section>
      )}
    </div>
  )
}
