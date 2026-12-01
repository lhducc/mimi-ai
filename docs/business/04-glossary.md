# 04 — Thuật ngữ

| Thuật ngữ | Định danh | Nghĩa trong code |
|---|---|---|
| Suất chiếu | `showtimes` | Phim × phòng × giờ bắt đầu; `ends_at = starts_at + duration_minutes` |
| Thời gian dọn phòng | `ShowtimeService.TURNAROUND` | 15 phút, hằng số cố định |
| Giữ ghế | `booking_seats.active = true` thuộc booking `PENDING_PAYMENT` | Hết hạn tại `bookings.hold_expires_at` (mặc định 5 phút, `app.hold-minutes`) |
| Claim sống | `uq_booking_seats_live` | Unique `(showtime_id, seat_id) WHERE active`: mỗi ghế của một suất chỉ có tối đa 1 claim đang hiệu lực |
| Đơn | `bookings` | PENDING_PAYMENT, CONFIRMED, CANCELLED, EXPIRED, REFUNDED |
| Vé | `tickets` | Mỗi ghế đã xác nhận có 1 vé; VALID, USED, CANCELLED |
| Đơn MoMo | `momo_orders` | CREATED, PAID, FAILED, NOT_APPLIED (= đã trả tiền nhưng không áp vào đơn được → phải hoàn) |
| Snapshot giá | `booking_seats.price`, `booking_concessions.unit_price` | Giá chốt tại thời điểm giữ ghế/chọn combo |
| Giá gốc ghế (LUMIO) | `booking_seats.base_price` | Giá theo loại ghế trước khi trừ ưu đãi loại vé |
| Điểm (LUMIO) | `users.points` | 1 điểm = 1.000đ khi dùng; tích theo % của hạng |
| Điểm (LOTTE) | `memberships.points` | 1 điểm cho mỗi 1.000đ đã trả; chưa có chức năng dùng điểm |
| Idempotency-Key | header HTTP | Khoá chống xử lý trùng cho `/api/demo-payments/{id}/simulate` |
| Hold MoMo | `app.momo.pay-hold-minutes` | Khi tạo đơn MoMo, giữ ghế được gia hạn tới ít nhất now()+15 phút |
