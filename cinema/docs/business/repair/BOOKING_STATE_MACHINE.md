# Trạng thái đơn
```mermaid
stateDiagram-v2
  [*] --> PENDING_PAYMENT: giữ ghế
  PENDING_PAYMENT --> CONFIRMED: cổng đã xác thực, hoặc tổng 0đ
  PENDING_PAYMENT --> CANCELLED: khách/admin huỷ, giữ ghế mới
  PENDING_PAYMENT --> EXPIRED: hết hạn
  CONFIRMED --> REFUNDED: hoàn (chưa soát, chưa hết suất)
```
- Một đơn PENDING cho mỗi (khách, suất): advisory lock + unique index một phần `uq_bookings_one_pending`. Đơn CONFIRMED không bị giới hạn (BR-04).
- Có order MoMo CREATED: giỏ đóng băng, `PAYMENT_IN_PROGRESS`; được huỷ đơn. Không lưu bảng snapshot riêng: giỏ đóng băng và tổng tiền được so lại khi xác nhận.
- Không thanh toán khi `ends_at <= now`. Mốc chặn sớm hơn (giờ bắt đầu) chưa có quy tắc.
