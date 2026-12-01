# 20 — Truy vết UI → API → DB

Route frontend lấy từ `*/frontend/src` (react-router). Đường dẫn API và bảng giống nhau ở 3 project trừ khi ghi chú.

| Bước nghiệp vụ | UI (NEMA/LUMIO) | UI (LOTTE) | API | Service | Bảng |
|---|---|---|---|---|---|
| Duyệt phim | `/movies`, `/movies/:movieId` | `/movies/now-showing`, `/movies/coming-soon`, `/movies/:slug` | `GET /api/movies`, `/api/movies/{id}` | `MovieController` | `movies` |
| Tìm rạp | `/cinemas`, `/cinemas/:cinemaId` | như trên | `GET /api/cinemas`, `POST /api/cinemas/nearby`, `/api/geo/*` | `CinemaController`, `GeoController` | `cinemas` |
| Chọn suất | `/showtimes` (LUMIO), trang phim | `/booking/showtime` | `GET /api/showtimes?movieId&cinemaId&date` | `ShowtimeService.listPublic` | `showtimes`, `ticket_prices` |
| Sơ đồ ghế | `/showtimes/:showtimeId/seats` | `/booking/seats` | `GET /api/showtimes/{id}/seats` | `seatMap` | `seats`, `booking_seats`, `bookings` |
| Giữ ghế | (nút tiếp tục) | | `POST /api/bookings/hold` | `BookingService.hold` | `bookings`, `booking_seats` |
| Combo | `/checkout` | `/booking/combos` | `PUT /api/bookings/{id}/concessions` | `setConcessions` | `booking_concessions` |
| Loại vé / voucher / điểm | `/checkout` (LUMIO) | `/booking/payment` (voucher) | LUMIO: `PUT …/ticket-types`, `PUT/DELETE …/voucher`, `PUT …/points`, `POST /api/vouchers/validate`; LOTTE: `POST …/voucher` | `CommerceService` / `BookingService.applyVoucher` | `booking_seats.ticket_type`, `vouchers`, `voucher_redemptions`, `users.points` / `memberships` |
| Thanh toán demo | `/checkout` | `/booking/payment` | `POST /api/demo-payments/{id}/simulate` | `simulatePayment` | `payments`, `tickets`, (+ `loyalty_transactions`/`memberships`) |
| Thanh toán MoMo | `/checkout` → MoMo → `/booking/success/:id` hoặc `/checkout?booking=&momo=` | tương tự | `POST /api/payments/momo/{id}`, `GET /return`, `POST /ipn`, `POST /{id}/check` | `MomoService` | `momo_orders`, `payments`, `tickets` |
| Vé của tôi | `/my-tickets` | `/my-tickets`, `/profile/bookings` | `GET /api/my/tickets`, `/api/my/bookings` | `TicketController`, `listForUser` | `tickets`, `bookings` |
| Hoàn vé khách | `/my-tickets` (LUMIO) | `/profile/bookings` | `POST /api/bookings/{id}/refund` | `CommerceService.refund` / `BookingService.refund` | `bookings`, `payments`, điểm, voucher |
| Thành viên | `/membership` (LUMIO) | `/membership` | `GET /api/me/membership` / `GET /api/my/membership` | | `users`, `membership_tiers`, `loyalty_transactions` / `memberships` |
| Soát vé | `/staff/tickets` | `/staff/tickets` | `POST /api/staff/tickets/verify`, `/redeem`, `GET /api/staff/showtimes/today` | `TicketController` | `tickets` |
| Quản trị | `/admin/*` (movies, cinemas, halls, showtimes, pricing, concessions, bookings, LUMIO + vouchers) | `/admin/*` + promotions, payments, tickets, users, audit, reports | `/api/admin/**` | các controller | toàn bộ |

## Khoảng trống truy vết
- Không có UI/API nào đọc `momo_orders` với trạng thái `NOT_APPLIED`/`FAILED` → dữ liệu ghi mà không ai dùng (F-010).
- NEMA không có UI hoàn vé cho khách (khớp với việc không có API).
- LUMIO trang soát vé hiển thị `ticketType` nhưng API trả `seat_type` vào trường đó (F-008).
- Chưa đọc chi tiết component để xác nhận UI chặn đổi giỏ khi đã mở MoMo; ghi là UNKNOWN ở F-009 (phía server thì chắc chắn không chặn).
