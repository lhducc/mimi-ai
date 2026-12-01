# 23 — Phát hiện: lỗi xác nhận (qua đọc code)

"Xác nhận" ở đây nghĩa là lỗi suy ra trực tiếp từ code, có đường đi cụ thể. **Chưa tái hiện bằng test trong phiên này**: độ tin cậy ghi theo mức chắc chắn của suy luận.
Lỗi đã sửa ở phiên trước (MoMo theo số tiền cũ, trả tiền sau hết hạn, trả trùng 2 đơn MoMo, gia hạn giữ ghế, admin huỷ đơn CONFIRMED) không lặp lại ở đây.

---
### F-001 — Khách tự xác nhận đơn không cần trả tiền qua simulator
- **Module:** M15 · **Project:** cả 3 · **Severity:** Critical nếu chạy ngoài local / quyết định stakeholder nếu chỉ là sandbox
- **Rule:** Đơn chỉ CONFIRMED khi có bằng chứng thanh toán từ bên thứ ba đã xác thực.
- **Expected:** Simulator chỉ bật ở profile demo/local hoặc chỉ ADMIN dùng được. **Actual:** Mọi CUSTOMER gọi được `POST /api/demo-payments/{id}/simulate {"outcome":"SUCCESS"}`, và UI checkout gọi trực tiếp.
- **Vị trí:** `N/booking/BookingController.java:45-50`, `N/booking/BookingService.java:184-219`, `*/frontend/src/pages/BookingPages.tsx:193-195` (LOTTE `:217`); LUMIO `BookingService.java:215` cộng điểm, LOTTE `:212-217` cộng điểm.
- **Tái hiện:** Đăng nhập khách → giữ ghế → gọi API trên với `Idempotency-Key` bất kỳ → nhận vé VALID; LUMIO/LOTTE thêm điểm và có thể lên hạng.
- **Impact:** Mất doanh thu; điểm thưởng sinh ra không tốn tiền. **Root cause:** Simulator dùng chung đường dẫn với luồng thật, không có cờ cấu hình.
- **Đề xuất:** Cờ `app.demo-payments.enabled` (mặc định false ngoài local) + `@ConditionalOnProperty`, hoặc chỉ cho ADMIN; UI ẩn nút khi tắt.
- **Test cần có:** Integration test: cờ tắt → 404/403; cờ bật → hành vi hiện tại. **Độ tin cậy:** Cao.

### F-002 — Race hoàn tiền ↔ soát vé: hoàn 100% dù vé đã USED
- **Module:** M18, M20 · **Project:** cả 3 (LUMIO nặng hơn) · **Severity:** High
- **Rule:** Vé đã soát thì không hoàn; vé đã hoàn thì không soát.
- **Actual:** `refund` khoá dòng `bookings` rồi đếm vé USED. `redeem` cập nhật `tickets` bằng `UPDATE … FROM bookings` **không khoá dòng booking**. Read Committed: (1) refund đếm USED = 0; (2) redeem commit VALID→USED (vẫn thấy `b.status='CONFIRMED'`); (3) refund đặt REFUNDED, hoàn toàn bộ `total`. NEMA/LOTTE bỏ qua vé USED (`WHERE status='VALID'`) → đơn REFUNDED có vé USED. LUMIO `UPDATE tickets SET status='CANCELLED' WHERE booking_id=?` (không lọc) → vé USED bị đổi thành CANCELLED, mất dấu đã soát.
- **Vị trí:** `N/ticket/TicketController.java:74-79`; `N/booking/BookingService.java:262-267`; `LU/loyalty/CommerceService.java:256-262`; `LO/booking/BookingService.java:288-303`.
- **Tái hiện:** CT-07 trong `18-concurrency-test-scenarios.md`. **Impact:** Khách vừa xem phim vừa được hoàn tiền; mất audit.
- **Root cause:** Hai thao tác khoá hai bảng khác nhau.
- **Đề xuất:** Trong `redeem`, `SELECT … FROM bookings WHERE id = (SELECT booking_id FROM tickets WHERE code=?) FOR UPDATE` trước khi UPDATE; hoặc trong refund `SELECT … FROM tickets WHERE booking_id=? FOR UPDATE` trước khi đếm. LUMIO thêm `AND status='VALID'`.
- **Test:** CT-07 lặp nhiều lần. **Độ tin cậy:** Cao (cơ chế khoá Postgres rõ ràng).

### F-003 — LOTTE: lượt voucher bị chiếm bởi đơn hết hạn và không được trả khi hoàn
- **Module:** M21 · **Severity:** High · *(đã biết từ phiên trước, chưa sửa)*
- **Rule:** Lượt voucher chỉ tính cho đơn đã thanh toán và được trả lại khi hoàn.
- **Actual:** `applyVoucher` chèn `voucher_redemptions` ngay khi đơn PENDING. `expireAll`, `expireStaleHolds`, `requireLivePending` (hết hạn), `releasePendingOfUser` không xoá; `refund` không xoá. Chỉ `cancelInternal`, `setConcessions`, `applyVoucher` xoá.
- **Vị trí:** `LO/booking/BookingService.java:114-150, 288-306, 311-336, 339-341`.
- **Tái hiện:** CT-11. **Impact:** Mã giới hạn hết lượt sớm; người dùng bị từ chối sai. **Root cause:** Ghi lượt sớm, không có job dọn.
- **Đề xuất:** Chỉ ghi redemption trong giao dịch SUCCESS (như LUMIO) với `FOR UPDATE` voucher; refund xoá hoặc đánh dấu REVERSED. Migration dọn dữ liệu cũ.
- **Test:** CT-11 + hoàn vé trả lượt. **Độ tin cậy:** Cao.

### F-005 — LUMIO: điểm đã gắn có thể vượt số tiền phải trả *(đã biết)*
- **Module:** M24 · **Severity:** Medium · **Vị trí:** `LU/loyalty/CommerceService.java:118-129, 132-145`
- **Tái hiện:** Đơn 200.000đ, dùng 200 điểm → áp voucher 50.000đ → `total = max(0, 150.000 − 200.000) = 0`; thanh toán trừ đủ 200 điểm (giá trị 50.000đ bị mất).
- **Đề xuất:** Trong `recompute`, kẹp `points_used = min(points_used, floor((subtotal − discount)/1000))`, hoặc báo lỗi yêu cầu chỉnh điểm. **Test:** property test ở 19. **Độ tin cậy:** Cao.

### F-006 — LUMIO: giới hạn lượt/người bị vượt khi thanh toán song song
- **Module:** M21 · **Severity:** Medium · **Vị trí:** `CommerceService.java:167-169` (chỉ ở `evaluate`), `:193-200` (`onConfirmed` không kiểm lượt/người)
- **Tái hiện:** CT-10. **Đề xuất:** Trong `onConfirmed`, sau khi `FOR UPDATE` voucher, đếm redemption USED của user và so `per_user_limit`. **Độ tin cậy:** Cao.

### F-007 — LUMIO: voucher không được kiểm lại hiệu lực lúc thanh toán
- **Severity:** Low–Medium · **Vị trí:** `CommerceService.java:132-145, 193-200` · **Đề xuất:** Gọi lại `evaluate` (trừ điều kiện lượt/người đã tính) trong `onConfirmed`; nếu không hợp lệ thì gỡ voucher và báo khách. **Độ tin cậy:** Cao.

### F-008 — LUMIO: loại vé không theo phân loại tuổi; soát vé hiển thị sai trường *(đã biết)*
- **Severity:** Medium · **Vị trí:** `CommerceService.setTicketTypes` `:77-90`; `TicketController.java:29, 46` dùng `bs.seat_type` cho `ticketType`; `LUMIO/frontend/src/pages/staff/StaffPage.tsx:48`
- **Đề xuất:** TicketController trả thêm `bs.ticket_type` + `requires_id`; chặn CHILD khi `age_rating ∈ {T16, T18}` (danh sách cần stakeholder chốt). **Độ tin cậy:** Cao.

### F-009 — Đổi đơn sau khi tạo đơn MoMo dẫn tới tiền về nhưng không có vé
- **Module:** M12, M15 · **Project:** cả 3 · **Severity:** Medium
- **Actual:** Sau `create` MoMo, khách vẫn đổi được combo/voucher/điểm/loại vé, hoặc giữ ghế mới cùng suất (`releasePendingOfUser` huỷ đơn cũ). Khi khách trả trên trang MoMo, `apply` gặp `AMOUNT_MISMATCH`/`NOT_PENDING` → `NOT_APPLIED`. Dữ liệu an toàn (nhờ sửa ở phiên trước) nhưng khách mất tiền cho tới khi được hoàn thủ công, mà hoàn thủ công thì chưa có (F-010).
- **Vị trí:** `N/booking/BookingService.java:90, 114-122, 155-173`; `LU/loyalty/CommerceService.java:76-129`.
- **Đề xuất:** Khi có `momo_orders` CREATED chưa hết hạn: chặn sửa giỏ (409 `PAYMENT_IN_PROGRESS`) hoặc chủ động huỷ đơn MoMo cũ trước khi cho sửa. UI: phía client chưa xác minh (UNKNOWN).
- **Test:** CT-06 + test "đổi combo sau create → 409". **Độ tin cậy:** Cao (server); UNKNOWN (UI).

### F-010 — Đơn MoMo NOT_APPLIED không có quy trình xử lý
- **Module:** M16, M20 · **Severity:** Medium (High khi có tiền thật)
- **Actual:** Chỉ ghi log và trạng thái; không API/màn hình admin, không hoàn tự động, không thông báo khách, không có trong thống kê. **Vị trí:** `N/payment/MomoService.java:141-149`; `AdminStatsController`.
- **Đề xuất:** Màn "Thanh toán cần xử lý" + nút hoàn (gọi API refund của MoMo test) + trạng thái REFUNDED cho `momo_orders`. **Độ tin cậy:** Cao.

### F-011 — `checkLatest` chỉ hỏi đơn MoMo mới nhất
- **Severity:** Medium · **Vị trí:** `N/payment/MomoService.java:109-123`
- **Tái hiện:** Tạo đơn MoMo A, đóng tab; tạo B; trả A trên app MoMo; ở local không có IPN → `check` chỉ hỏi B → A mãi CREATED dù đã trả.
- **Đề xuất:** Hỏi mọi đơn CREATED của booking; thêm job đối soát định kỳ cho đơn CREATED quá X phút. **Độ tin cậy:** Cao.

### F-012 — Tắt rạp/phòng/ghế hoặc ẩn suất đã bán vé mà không xử lý khách
- **Module:** M05–M08, M35 · **Severity:** Medium
- **Vị trí:** `N/cinema/CinemaController.java:88-108, 145-166`; `N/showtime/ShowtimeService.java:148-162`.
- **Actual:** Không cảnh báo, không chặn, không hoàn. Vé vẫn VALID (soát được) dù suất đã bị ẩn hoặc phòng tắt.
- **Đề xuất:** Chặn khi có vé VALID tương lai, hoặc thêm luồng "Huỷ suất chiếu" (hoàn hàng loạt + thông báo). Chính sách bồi hoàn do stakeholder quyết. **Độ tin cậy:** Cao.

### F-013 — Soát vé không giới hạn thời điểm và rạp
- **Severity:** Low–Medium · **Vị trí:** `N/ticket/TicketController.java:70-88`
- **Đề xuất:** Chỉ soát trong khoảng `[starts_at − X', ends_at]` và đúng rạp của nhân viên (sau F-014). X do stakeholder chốt. **Độ tin cậy:** Cao.

### F-014 — Nhân viên không bị giới hạn theo chi nhánh
- **Severity:** Medium · **Vị trí:** `users` không có `cinema_id`; `BookingController.java:68-71`; `TicketController` · **Đề xuất:** Thêm `staff_cinemas` và lọc mọi `/api/staff/**` theo đó. **Độ tin cậy:** Cao.

### F-015 — Ghi nhận hoàn tiền không thống nhất
- **Severity:** Low · `payments.outcome` REFUND/REFUNDED, dấu ± khác nhau; LOTTE thiếu `refund_amount`. **Đề xuất:** Chuẩn hoá trước khi làm báo cáo đối soát.

### F-017 — Idempotency-Key ở UI sinh mới mỗi lần bấm
- **Severity:** Low · `*/frontend/src/pages/BookingPages.tsx:194` (`${idemKey}-${outcome}-${Date.now()}`) · Server vẫn chặn được xác nhận trùng nhờ trạng thái. **Đề xuất:** Một khoá cho mỗi lần thử thanh toán.
