# 14 — Đặc tả: Bắp nước (M13, M14)

- Danh mục `concessions(category ∈ COMBO|POPCORN|DRINK|SNACK, price, available)`; admin CRUD tại `/api/admin/concessions`.
- Trong đơn: `booking_concessions(quantity 1–20, unit_price snapshot, UNIQUE(booking_id, concession_id))`. Chỉ thay được khi đơn PENDING còn hạn.
- Không có: tồn kho, theo rạp (món bán ở mọi rạp), trạng thái chuẩn bị/đã nhận tại quầy, đơn F&B không kèm vé, mã nhận đồ. Vé soát xong không đánh dấu đã nhận combo.
- State machine FoodOrder: hiện chỉ "đi theo" Booking (xem 17). Nếu cần nhận đồ tại quầy thì đây là thiếu yêu cầu (`24-missing-requirements.md`).
- Rủi ro: đổi combo sau khi tạo đơn MoMo → `AMOUNT_MISMATCH` → `NOT_APPLIED` (F-009). LOTTE: đổi combo còn xoá voucher đã áp, nên người dùng mất mã nếu không áp lại.
