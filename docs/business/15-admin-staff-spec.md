# 15 — Đặc tả: Quản trị và nhân viên (M03, M32–M34, M37)

## Admin (`/admin`, `/api/admin/**`)
- CRUD phim, rạp, phòng, ghế, suất chiếu, giá, combo; LUMIO/LOTTE thêm voucher; LOTTE thêm khuyến mãi, payments, tickets, users, audit, báo cáo doanh thu, import.
- Danh sách đơn có lọc trạng thái/tìm kiếm (`listAdmin`, giới hạn 200). Huỷ/hoàn đơn.
- Thống kê (`N/admin/AdminStatsController.java`): doanh thu = `sum(total)` đơn CONFIRMED (đơn REFUNDED tự động bị loại). Đơn MoMo `NOT_APPLIED` (tiền đã về nhưng chưa có vé) **không xuất hiện** ở đâu cả (F-010).

## Staff (`/staff/tickets`, `/api/staff/**`)
- Kiểm/soát vé, suất hôm nay (đếm vé bán/đã soát), tra đơn theo mã (`GET /api/staff/bookings/{reference}`) trả về họ tên + email khách.
- Không gắn với rạp: nhân viên rạp A soát được vé rạp B và tra cứu mọi đơn (F-014).

## Audit
`audit_logs(actor_id, action, entity, entity_id, details)`, ghi ở các thao tác giữ ghế, thanh toán, huỷ, hoàn, soát, CRUD admin. Không ghi thao tác xem dữ liệu khách (tra đơn); không ghi IP.

## Cấu hình
Chỉ qua env/yml: `*_HOLD_MINUTES`, `app.expiry-sweep-ms`, `app.momo.*`, `app.rate-limit-per-minute`, `app.cors-origins`. Các chính sách mốc hoàn vé (60'/120'), thời gian dọn 15', `MAX_SEATS` 8 đều là hằng trong code.
