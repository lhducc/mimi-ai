# 09 — Đặc tả: Vé điện tử và soát vé (M17, M18)

## Phát hành vé
- Khi đơn → CONFIRMED: mỗi `booking_seats` active sinh 1 `tickets(VALID)` với mã `PREFIX-<base64url 18 byte ngẫu nhiên>` (`N/booking/BookingService.java:205-209, 320-324`). Tiền tố: `NEMA-`, `LUMIO-`, `LTS-DEMO-`.
- Mã không chứa dữ liệu cá nhân; xác minh luôn đi qua backend.

## Soát vé (`N/ticket/TicketController.java`)
- `POST /api/staff/tickets/verify` (`:62-67`): chỉ phân loại, không đổi trạng thái; có rate limit 20/phút/IP.
- `POST /api/staff/tickets/redeem` (`:70-88`): một câu `UPDATE … SET status='USED' WHERE t.status='VALID' AND b.status='CONFIRMED' AND s.ends_at > now()`. Hai lần soát đồng thời → chỉ 1 thành công. ✓ QR không dùng lại được. ✓
- Vé của đơn REFUNDED/CANCELLED có `status = CANCELLED` → không soát được. ✓

## Thiếu sót
- F-013: không có mốc sớm nhất (soát được từ lúc mua, nhiều ngày trước suất); không kiểm rạp của nhân viên; `redeem` không có rate limit.
- F-002: soát vé chạy song song với hoàn tiền có thể khiến đơn bị hoàn 100% trong khi vé đã USED (LUMIO còn đổi vé USED thành CANCELLED).
- F-008 (LUMIO): bảng kết quả soát hiển thị `seat_type` dưới nhãn `ticketType` (`TicketController.java:29` lấy `bs.seat_type`; `LUMIO/frontend/src/pages/staff/StaffPage.tsx:48`), nên nhân viên không biết vé STUDENT/CHILD/SENIOR cần kiểm giấy tờ (`ticket_types.requires_id`).
