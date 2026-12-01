# 19 — Audit giá và khuyến mãi

## Thứ tự tính (LUMIO)
`base_price (theo loại ghế)` → `− % loại vé, làm tròn 1.000đ` = `price` mỗi ghế → `seats_total + concessions_total = subtotal` → `− voucher (≤ subtotal)` → `− điểm × 1.000` → `total = max(0, …)`.
Voucher tính trên **cả vé và bắp nước**. Đây có phải chính sách mong muốn không thì cần stakeholder xác nhận.

## Phát hiện
| ID | Project | Vấn đề | Bằng chứng | Mức |
|---|---|---|---|---|
| F-005 | LUMIO | `setPoints` chỉ kiểm điểm ≤ phải trả **tại lúc đặt điểm**. Sau đó áp voucher, đổi loại vé hay bớt combo làm `subtotal − discount` giảm, nhưng `points_used` giữ nguyên; `recompute` kẹp `total` ở 0 → khách bị trừ nhiều điểm hơn giá trị dùng | `LU/loyalty/CommerceService.java:118-129, 142-144` | Medium |
| F-006 | LUMIO | `per_user_limit` chỉ kiểm ở `evaluate` (lúc áp mã, đếm redemption USED). `onConfirmed` chỉ khoá và kiểm tổng lượt → 2 đơn song song của cùng khách đều dùng được mã giới hạn 1 lần/người | `:167-169` vs `:193-200` | Medium |
| F-007 | LUMIO | Voucher đã gắn không được kiểm lại `active`, `starts_at/ends_at`, hạng, phạm vi khi `recompute`/thanh toán; chỉ kiểm `min_order` và tổng lượt → admin tắt mã hoặc mã hết hạn trong lúc giữ ghế vẫn được giảm | `:132-145, 193-200` | Low–Medium |
| F-008 | LUMIO | Vé CHILD (−30%) chọn được cho phim T16/T18; `requires_id` không hiển thị khi soát | `:77-90`; `TicketController.java:29` | Medium |
| F-003 | LOTTE | Redemption chèn ngay khi áp mã trên đơn PENDING; đơn EXPIRED (`expireAll`, `expireStaleHolds`) hoặc bị thay (`releasePendingOfUser`) **không xoá** redemption → chiếm lượt vĩnh viễn; hoàn vé cũng không trả lượt | `LO/booking/BookingService.java:114-150, 288-306, 311-336` | High |
| F-004 | LOTTE | Không giới hạn lượt theo khách; PERCENT không có trần (mã 100% → tổng 0đ) | `:330`; V4 `vouchers` | Medium (stakeholder) |
| F-020 | Cả 3 | Không có giá theo khung giờ/ngày lễ, không phụ thu loại phòng (IMAX/3D) ngoài việc admin nhập tay mỗi suất | `ShowtimeService.DEFAULT_PRICES` | Thiếu yêu cầu |
| — | Cả 3 | Đơn PENDING giữ giá cũ khi admin đổi giá trong lúc giữ ghế | snapshot | Hành vi hợp lý; ghi lại |
| — | LUMIO | Làm tròn loại vé `round(x/1000)*1000`: 75.000 × 0,7 = 52.500 → 53.000 (làm tròn lên ở .5) | `:85` | Cần xác nhận quy tắc làm tròn |
| F-016 | LUMIO, LOTTE | Thu hồi điểm khi hoàn dùng `greatest(0, …)` | `CommerceService.java:273`; `LO BookingService.java:304` | Low (stakeholder) |

## Kiểm tra nhanh nên có
- Bảng quyết định (decision table) cho `evaluate`: mỗi điều kiện sai trả đúng lý do.
- Property test: với mọi chuỗi thao tác (loại vé, voucher, điểm, combo), luôn có `total = max(0, subtotal − discount − points×1000)` **và** `points×1000 ≤ subtotal − discount`.
