# 07 — Đặc tả: Sơ đồ ghế và giữ ghế (M07, M10, M11)

## Mô hình
- Ghế: `seats(hall_id, row_label, seat_number, seat_type ∈ {STANDARD, VIP, COUPLE}, active)`.
- Claim: `booking_seats(showtime_id, seat_id, active)`; bất biến cốt lõi là `CREATE UNIQUE INDEX uq_booking_seats_live ON booking_seats(showtime_id, seat_id) WHERE active` (`NEMA/backend/src/main/resources/db/migration/V1__schema.sql`).
- Trạng thái ghế hiển thị (`ShowtimeService.seatMap` `:104-129`): BLOCKED (ghế tắt), BOOKED (đơn CONFIRMED), HELD (PENDING còn hạn), AVAILABLE; cờ `mine` cho ghế của chính người xem.

## Hết hạn giữ ghế
Ba cơ chế cùng đưa `active = false`:
1. Lazy trong `hold()` cho đúng các ghế đang được chọn (`expireStaleHolds`).
2. Khi thao tác trên đơn (`requireLivePending` → `HOLD_EXPIRED`).
3. Job `expireAll` mỗi 30s.

Giữa lúc hết hạn và lúc job chạy, `seatMap` vẫn hiển thị AVAILABLE (do kiểm tra `hold_expires_at > now()`), và `hold()` tự nhả claim cũ trước khi chèn, nên không có "khoảng chết".

## Quy tắc chưa có (cần stakeholder)
- Ghế COUPLE là **một ghế đơn lẻ** trong dữ liệu, không có liên kết cặp. Nếu ghế đôi vật lý được mô hình bằng 2 bản ghi thì có thể đặt lẻ (F-018).
- Không chặn để trống 1 ghế lẻ giữa hai ghế đã đặt.
- Không giới hạn số lần giữ/huỷ lặp lại của một khách (có thể giữ ghế liên tục để chặn người khác; mỗi lần tối đa 8 ghế, 1 đơn/suất/khách, nhưng nhiều tài khoản thì không giới hạn). Không có rate limit cho `/api/bookings/hold`.

## Rủi ro khi admin sửa ghế
`PUT /api/admin/seats/{id}` (`N/cinema/CinemaController.java:160-166`) cho phép tắt ghế hoặc đổi loại ghế **kể cả khi ghế đã bán** cho suất tương lai. Vé đã bán vẫn hợp lệ (giá đã snapshot) nhưng sơ đồ hiển thị BLOCKED và không có cảnh báo/xử lý cho khách (F-012).
