# 07 — Báo Cáo Kiểm Toán Bảo Mật (Security Audit)

1. **Chống IDOR & Leo thang đặc quyền nhân viên (F-014 / MR-05):**
   - Tạo bảng `staff_cinemas(staff_id, cinema_id, assigned_at, assigned_by, status)` trên cả 3 rạp.
   - Nhân viên chưa được phân công rạp nhận `403 STAFF_CINEMA_FORBIDDEN` khi gọi `/api/staff/tickets/verify`, `/api/staff/tickets/redeem`, `/api/tickets/{id}` hoặc `/api/staff/bookings/{reference}`.
   - `GET /api/staff/showtimes/today` lọc chỉ trả về suất thuộc rạp nhân viên được phân công (trả mảng rỗng nếu chưa phân công).
   - Migration không tự động cấp quyền toàn rạp cho tài khoản `STAFF` cũ.
   - API gán/thu hồi (`/api/admin/staff-cinemas`) nằm dưới `/api/admin/**` (chỉ `ADMIN` truy cập được, đã kiểm chứng `CUSTOMER`/`STAFF` bị `403`).
2. **Không bypass chính sách độ tuổi qua API (F-008):**
   - `MovieAgeRestrictionPolicy` thực thi tại backend ở cả `PUT /api/bookings/{id}/ticket-types`, `POST /api/demo-payments/{id}/simulate` và `pendingForPayment` (MoMo).
3. **Toàn vẹn giao dịch & chống race condition:**
   - Giữ ghế: `pg_advisory_xact_lock` + `uq_bookings_one_pending` + `uq_booking_seats_live`.
   - Voucher `per_user_limit`: `SELECT ... FROM vouchers ... FOR UPDATE` ngăn double-apply/double-redeem đồng thời.
   - Soát vé & hoàn vé đồng thời: khoá hàng `bookings FOR UPDATE` trước khi cập nhật `tickets.status = 'USED'` / `'CANCELLED'`.
   - Không lưu secret thật, không gọi cổng MoMo production.
