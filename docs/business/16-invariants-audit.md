# 16 — Kiểm tra bất biến then chốt

Kết luận dựa trên đọc code; **chưa** được chứng minh bằng test đồng thời trong phiên này (kịch bản ở 18).
Trạng thái: ✅ giữ được · ⚠️ giữ được nhưng có lỗ · ❌ vi phạm được · — không áp dụng.

| # | Bất biến | NEMA | LUMIO | LOTTE | Cơ chế / lỗ hổng |
|---|---|---|---|---|---|
| INV-01 | Một ghế/suất không bán hai lần | ✅ | ✅ | ✅ | Unique index một phần `uq_booking_seats_live`; độc lập với timing ứng dụng |
| INV-02 | Giữ ghế hết hạn thì ghế được nhả | ✅ | ✅ | ✅ | Lazy + job 30s; `seatMap` dùng `hold_expires_at > now()` |
| INV-03 | Callback thanh toán được xác thực | ✅ MoMo / ❌ simulator | như NEMA | như NEMA | HMAC MoMo ✓; simulator do khách gọi (F-001) |
| INV-04 | Callback idempotent | ✅ | ✅ | ✅ | `momo_orders FOR UPDATE` + status; `payments.idempotency_key UNIQUE`; `tickets.booking_seat_id UNIQUE` |
| INV-05 | Thanh toán trễ không xác nhận đơn hết hạn, có dấu vết hoàn | ⚠️ | ⚠️ | ⚠️ | REQUIRES_NEW + `NOT_APPLIED` ✓; nhưng không có quy trình xử lý (F-010), đơn MoMo cũ không được hỏi lại (F-011) |
| INV-06 | Số tiền thu = giá bất biến của đơn | ✅ | ⚠️ | ✅ | So `bookings.total` với số đã trả ✓. LUMIO: voucher hết hạn/bị tắt sau khi gắn vẫn được trừ (F-007); điểm vượt tổng (F-005) |
| INV-07 | Lịch chiếu không chồng phòng + thời gian dọn | ✅ | ✅ | ✅ | `validateSlot` + khoá `halls`; không có ràng buộc DB (F-019) |
| INV-08 | QR không dùng lại | ✅ | ✅ | ✅ | UPDATE có điều kiện `status='VALID'` |
| INV-09 | Vé đã hoàn không check-in được | ⚠️ | ⚠️ | ⚠️ | Tuần tự thì đúng; race hoàn ↔ soát (F-002) |
| INV-10 | Voucher không vượt lượt | — | ⚠️ | ❌ | LUMIO: tổng lượt ✓ (khoá voucher), lượt/người ❌ khi đồng thời (F-006). LOTTE: lượt bị chiếm bởi đơn hết hạn và không trả khi hoàn (F-003), không giới hạn theo người (F-004) |
| INV-11 | Điểm không âm | — | ✅ | ✅ | `CHECK (points >= 0)` + trừ có điều kiện; thu hồi dùng `greatest(0, …)` (F-016) |
| INV-12 | Hoàn không vượt số đã nhận | ✅ | ✅ | ✅ | Hoàn đúng 1 lần = `total` đã cố định; chưa đối chiếu `momo_orders` |
| INV-13 | Khách chỉ xem dữ liệu của mình | ✅ | ✅ | ✅ | `lockOwned`/`detailFor`/`TicketController.get` → 404 |
| INV-14 | Nhân viên chỉ thấy chi nhánh của mình | ❌ | ❌ | ❌ | Không có mô hình chi nhánh cho user (F-014) |
| INV-15 | Snapshot giá lịch sử | ✅ | ✅ | ✅ | `booking_seats.price/seat_type`, `booking_concessions.unit_price`; LUMIO thêm `base_price`, `ticket_type`, `discount_total` |
| INV-16 | Huỷ suất chiếu kèm bồi hoàn | ❌ | ❌ | ❌ | Chỉ ẩn suất/tắt phòng; không hoàn tiền hàng loạt (F-012) |
| INV-17 | Một khách một đơn PENDING mỗi suất | ✅ | ✅ | ✅ | `releasePendingOfUser`; tác dụng phụ với đơn MoMo đang chờ (F-009) |
