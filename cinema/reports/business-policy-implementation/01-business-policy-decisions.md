# 01 — Quyết Định Nghiệp Vụ Đã Triển Khai (Business Policy Decisions)

Tất cả 14 quyết định nghiệp vụ chính thức đã được triển khai trực tiếp vào mã nguồn backend, Flyway migration, frontend sync và kiểm thử tích hợp trên PostgreSQL thật cho 3 hệ thống **CGV**, **LOTTE**, **CINESTAR**:

| Mã | Phạm vi | Quyết định đã triển khai | Trạng thái |
|---|---|---|---|
| **F-004 / SD-07** | LOTTE | Thêm `vouchers.per_user_limit` (mặc định `1`, admin cấu hình được), kiểm tra atomic dưới `FOR UPDATE` tính cả lượt đang giữ + đã thanh toán. | ✅ Hoàn thành |
| **F-007** | CGV, LOTTE | Lưu snapshot giảm giá (`voucher_discount_snapshot`, `voucher_reserved_at`, `voucher_reservation_expires_at`). Đơn đang giữ hợp lệ vẫn thanh toán được dù admin tắt voucher; đơn mới bị chặn. | ✅ Hoàn thành |
| **F-008 / SD-08** | CGV | Tạo `MovieAgeRestrictionPolicy` hỗ trợ `P, K, T13, T16, T18, C`. Chặn phim `C`, chặn vé `CHILD` cho `T13/T16/T18`, thực thi tại backend ở cả `setTicketTypes` và `payment`. | ✅ Hoàn thành |
| **Đơn toàn CHILD** | CGV | Phim `K` toàn `CHILD` bị chặn (`GUARDIAN_REQUIRED_FOR_K`); phim `P` toàn `CHILD` được phép kèm cờ `child_only_warning` & `requires_counter_verification` hiển thị cho nhân viên soát vé. | ✅ Hoàn thành |
| **F-012 / SD-10** | Cả 3 rạp | Chặn vô hiệu hoá phòng chiếu (`ROOM_HAS_ACTIVE_BOOKINGS`), ẩn suất chiếu (`SHOWTIME_HAS_PAID_TICKETS`), khoá/đổi loại ghế đã bán/đang giữ (`SEAT_ALREADY_SOLD`) với HTTP `409`. | ✅ Hoàn thành |
| **F-013 / SD-11** | Cả 3 rạp | Cửa sổ soát vé `[starts_at - 60m, ends_at)` với `Clock` có thể inject; trả về `TOO_EARLY` trước 60 phút, `REDEEMED` trong khung, `EXPIRED` từ `ends_at`. | ✅ Hoàn thành |
| **F-014 / MR-05** | Cả 3 rạp | Bảng `staff_cinemas` (không tự động cấp quyền toàn rạp), API admin gán/thu hồi rạp, chặn `403 STAFF_CINEMA_FORBIDDEN` trên `/api/staff/**` nếu nhân viên chưa được phân công. | ✅ Hoàn thành |
| **F-016 / SD-04** | CGV, LOTTE | Bỏ `greatest(0, points - ?)`; ghi nhận số dư âm/công nợ điểm chính xác vào sổ cái (`users.points` / `memberships.points` + `loyalty_ledger` / `loyalty_transactions`). | ✅ Hoàn thành |
| **SD-05** | CGV (và LOTTE) | Tính lại `annual_spend` và hạ/nâng hạng thành viên sau hoàn tiền + lưu lịch sử vào `membership_tier_history`. | ✅ Hoàn thành |
| **F-021 / SD-15** | Cả 3 rạp | Chặn tạo suất chiếu mới và chặn giữ ghế/bán vé cho phim `ARCHIVED` (`409 MOVIE_ARCHIVED`), ẩn khỏi danh sách công khai nhưng giữ nguyên vé & lịch sử đã mua. | ✅ Hoàn thành |
| **F-015** | Cả 3 rạp | Chuẩn hoá bảng `payments` với `tx_type IN ('PAYMENT','REFUND')`, `tx_status IN ('PENDING','SUCCESS','FAILED')`, `amount` luôn lưu số dương; migrate dữ liệu cũ bảo toàn giá trị. | ✅ Hoàn thành |
| **Payment Cutoff** | Cả 3 rạp | Ngừng tạo và xác nhận thanh toán mới khi `now >= starts_at` (`409 SHOWTIME_STARTED`). | ✅ Hoàn thành |
| **Đơn 1đ–999đ** | CGV, LOTTE | Tự động điều chỉnh đơn `1..999đ` (dưới ngưỡng MoMo `1.000đ`) về `0đ`, lưu `original_amount` và `adjustment_amount`, đi qua luồng `confirm-free`. | ✅ Hoàn thành |
| **Hoàn một phần** | Cả 3 rạp | Từ chối yêu cầu hoàn một phần (theo số tiền nhỏ hơn tổng hoặc chọn lẻ ghế/vé) với `400 PARTIAL_REFUND_NOT_SUPPORTED`. | ✅ Hoàn thành |
