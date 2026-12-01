# 05 — Danh mục quy tắc nghiệp vụ (như code đang thực thi)

Cột "Nguồn": nơi quy tắc được thực thi. "Chưa có" = quy tắc thường gặp nhưng code không thể hiện; cần stakeholder quyết định, không tự suy ra chính sách.

| Mã | Quy tắc | NEMA | LUMIO | LOTTE | Nguồn |
|---|---|---|---|---|---|
| BR-01 | Mỗi đơn 1–8 ghế, không trùng ghế | ✓ | ✓ | ✓ | `BookingService.hold` (`MAX_SEATS = 8`) |
| BR-02 | Chỉ giữ ghế của suất đã publish, chưa bắt đầu, rạp/phòng đang hoạt động | ✓ | ✓ | ✓ | `N/booking/BookingService.java:64-72` |
| BR-03 | Ghế phải thuộc phòng của suất, đang active, có giá cấu hình | ✓ | ✓ | ✓ | `:77-87` |
| BR-04 | Mỗi khách chỉ có 1 đơn PENDING mỗi suất; giữ ghế mới sẽ huỷ đơn cũ | ✓ | ✓ | ✓ | `releasePendingOfUser` `:114-122` |
| BR-05 | Thời gian giữ ghế 5 phút (cấu hình được) | ✓ | ✓ | ✓ | `app.hold-minutes` |
| BR-06 | Tạo đơn MoMo gia hạn giữ ghế tới ≥ 15 phút | ✓ | ✓ | ✓ | `N/payment/MomoService.java:87-88` |
| BR-07 | Combo: 0–20 mỗi món, không trùng món, món phải đang bán | ✓ | ✓ | ✓ | `setConcessions` `:155-173` |
| BR-08 | Thanh toán thành công chỉ áp cho đơn PENDING còn hạn và đúng số tiền | ✓ | ✓ | ✓ | `applyGatewayResult` `:238-249` |
| BR-09 | Thanh toán thất bại giữ ghế tới hết hạn | ✓ | ✓ | ✓ | `simulatePayment` case FAILED |
| BR-10 | Mỗi ghế đã xác nhận sinh đúng 1 vé | ✓ | ✓ | ✓ | `tickets.booking_seat_id UNIQUE` + `ON CONFLICT DO NOTHING` |
| BR-11 | Khách không tự huỷ đơn CONFIRMED | ✓ | ✓ (dùng hoàn vé) | ✓ (dùng hoàn vé) | `cancel` `:278-279` |
| BR-12 | Khách tự hoàn vé trước giờ chiếu X phút | Chưa có | 60 phút | 120 phút | `LU/loyalty/CommerceService.java:26`, `LO/booking/BookingService.java` `REFUND_CUTOFF_MINUTES` |
| BR-13 | Admin hoàn đơn CONFIRMED khi suất chưa kết thúc và chưa có vé USED | ✓ | ✓ | ✓ (không giới hạn thời gian) | `N/booking/BookingService.java:258-271` |
| BR-14 | Hoàn tiền = toàn bộ `bookings.total` (không hoàn một phần) | ✓ | ✓ | ✓ | như trên |
| BR-15 | Soát vé chỉ khi vé VALID, đơn CONFIRMED, suất chưa kết thúc | ✓ | ✓ | ✓ | `ticket/TicketController.java:74-79` |
| BR-16 | Lịch chiếu không chồng trong cùng phòng, cộng 15 phút dọn hai đầu | ✓ | ✓ | ✓ | `ShowtimeService.validateSlot` `:195-204` |
| BR-17 | Không đổi phim/phòng/giờ của suất đã có claim sống; chỉ được ẩn/hiện | ✓ | ✓ | ✓ | `ShowtimeService.update` `:152-153` |
| BR-18 | Không xoá suất đã có đơn | ✓ | ✓ | ✓ | `ShowtimeService.delete` |
| BR-19 | Giá vé 0–5.000.000đ | ✓ | ✓ | ✓ | `savePrices` |
| BR-20 | Voucher: còn hạn, active, chưa hết lượt, đạt đơn tối thiểu | — | ✓ | ✓ | `CommerceService.evaluate`, `LO BookingService.applyVoucher` |
| BR-21 | Voucher: giới hạn lượt/người, hạng tối thiểu, ngày trong tuần, phim, rạp | — | ✓ | Chưa có | `LU/loyalty/CommerceService.java:154-183` |
| BR-22 | Loại vé giảm % trên giá loại ghế, làm tròn 1.000đ | — | ✓ | — | `setTicketTypes` `:84-86` |
| BR-23 | Điểm dùng ≤ số dư và ≤ số tiền phải trả (tại thời điểm đặt điểm) | — | ✓ | — | `setPoints` `:117-129` |
| BR-24 | Tích điểm theo % hạng trên số tiền thực trả | — | ✓ | 1 điểm/1.000đ | `onConfirmed`; `LO BookingService.java:212` |
| BR-25 | Hoàn vé thu hồi điểm đã tích, trả điểm đã dùng, trả lượt voucher | — | ✓ | Chỉ thu hồi điểm | `CommerceService.refund`; `LO BookingService.java:304` |
| BR-26 | Giới hạn độ tuổi theo phân loại phim | Chưa có | Chưa có | Chưa có | `age_rating` chỉ để hiển thị |
| BR-27 | Ghế đôi phải đặt cả cặp; không để trống 1 ghế lẻ | Chưa có | Chưa có | Chưa có | — |
| BR-28 | Huỷ suất chiếu thì hoàn tiền/bồi hoàn cho khách | Chưa có | Chưa có | Chưa có | — |
