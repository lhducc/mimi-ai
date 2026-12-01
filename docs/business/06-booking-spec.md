# 06 — Đặc tả: Đơn đặt vé (M12)

## Mục tiêu
Khách chọn suất → chọn ghế → (tuỳ chọn) combo, loại vé, voucher, điểm → thanh toán → nhận vé.

## Luồng chính (như code)
1. `POST /api/bookings/hold` `{showtimeId, seatIds[], cinemaId?}` → `BookingService.hold` (`N/booking/BookingService.java:58-112`).
   - Kiểm tra BR-01..BR-03; `cinemaId` (nếu gửi) phải khớp rạp của suất (`CINEMA_MISMATCH`).
   - Huỷ đơn PENDING cũ của chính khách ở cùng suất (BR-04); nhả các claim hết hạn của các ghế đang chọn.
   - Tạo `bookings` (PENDING_PAYMENT, `hold_expires_at = now + 5'`), chèn `booking_seats` với snapshot giá. Trùng ghế → unique index → `409 SEAT_UNAVAILABLE`.
2. `PUT /api/bookings/{id}/concessions` → thay toàn bộ combo, tính lại tổng.
   - LOTTE: đổi combo **xoá voucher đã áp** (`LO/booking/BookingService.java` trong `setConcessions`).
   - LUMIO: gọi `CommerceService.recompute` (voucher bị gỡ nếu không còn đạt đơn tối thiểu).
3. LUMIO: `PUT /api/bookings/{id}/ticket-types`, `PUT/DELETE /api/bookings/{id}/voucher`, `PUT /api/bookings/{id}/points`. LOTTE: `POST /api/bookings/{id}/voucher`.
4. Thanh toán: `/api/demo-payments/{id}/simulate` hoặc MoMo test (xem 08).
5. `GET /api/bookings/{id}`, `GET /api/my/bookings`, `GET /api/my/tickets`.

## Tính tiền
- NEMA: `total = seats_total + concessions_total`.
- LOTTE: `total = seats_total + concessions_total − discount`.
- LUMIO: `total = max(0, seats_total + concessions_total − discount_total − points_used × 1000)` (`LU/loyalty/CommerceService.java:132-145`).
- Mọi số tiền là `INT` VND.

## Tiêu chí chấp nhận (đề xuất, đo được)
- AC-1: Hai khách giữ cùng ghế cùng lúc → đúng 1 thành công, 1 nhận 409.
- AC-2: Sau `hold_expires_at`, ghế hiển thị AVAILABLE và giữ lại được.
- AC-3: Đổi combo/voucher/điểm/loại vé sau khi đã tạo đơn MoMo phải bị chặn hoặc huỷ đơn MoMo cũ (**hiện chưa có**: F-009).
- AC-4: Tổng hiển thị trên UI = `bookings.total` = số tiền gửi sang cổng.

## Lỗ hổng liên quan
F-001, F-009, F-005, F-018 (xem `23-findings-confirmed-bugs.md`).
