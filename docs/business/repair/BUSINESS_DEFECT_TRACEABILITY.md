# Truy vết lỗi
Tái hiện = test đỏ trên bản gốc. Hồi quy = `BusinessRulesIntegrationTest` (a–i), `PaymentGatewayIntegrationTest` (PG), `AdminCrudIntegrationTest`.

| Lỗi | Rạp | Mức | Nguyên nhân gốc | File | Hồi quy | Trạng thái |
|---|---|---|---|---|---|---|
| F-001 simulator | 3 | Critical | Endpoint mở cho mọi khách | BookingController, application*.yml | PG f001 | Đã sửa |
| F-002 hoàn ↔ soát | 3 | High | Hai thao tác khoá hai bảng | TicketController, CommerceService | e09, i26, i25 | Đã sửa |
| F-003 lượt voucher | LOTTE | High | Đếm cả đơn chết | BookingService.applyVoucher | g05–g08, i27 | Đã sửa |
| N-1 MoMo lỗi→thành công | 3 | High | FAILED bị coi là cuối; trùng idempotency key | MomoService.apply | d09, i01, i02, i07 | Đã sửa |
| N-2 hoàn sau chiếu | LOTTE | High | Thiếu kiểm tra ends_at | BookingService.refund | e11 | Đã sửa |
| N-3 BR-04 | 3 | Medium | Huỷ rồi chèn không khoá | BookingService.hold, V20 | a19, i16–i19 | Đã sửa |
| N-4 đổi giờ suất | 3 | Medium | Không khoá suất | ShowtimeService, hold | f12, i21 | Đã sửa |
| N-5 trả sau khi chiếu | 3 | Medium | Thiếu kiểm tra | BookingService | c09, i08, i22, i23 | Đã sửa |
| N-6 tiền sai số bị bỏ rơi | 3 | Medium | Sai tiền nhưng đã ký: để CREATED | MomoService.apply | i05 | Đã sửa |
| F-009 sửa giỏ | 3 | Medium | Không khoá giỏ | BookingService, CommerceService | d08, i13–i15 | Đã sửa |
| F-010 đối soát | 3 | Medium | Không có API/màn hình | MomoController/Service, ReconciliationPage | d10, i11, i12 | Đã sửa |
| F-011 check | 3 | Medium | Chỉ hỏi đơn mới nhất | MomoService.checkLatest | PG f011 | Đã sửa; trước sửa chỉ xác nhận qua đọc code |
| F-005 điểm | CGV | Medium | recompute không kẹp | CommerceService | g17, i29 | Đã sửa |
| F-006 lượt/người | CGV | Medium | Không kiểm khi xác nhận | CommerceService.onConfirmed | g09, i30 | Đã sửa |
| F-008 hiển thị loại vé | CGV | Medium | Trả seat_type | TicketController | g21 | Đã sửa |
| N-7 hạ hạng | LOTTE | Medium | Không tính lại | BookingService.refund | g12 | Đã sửa |
| F-017 idempotency UI | 3 | Low | Khoá có Date.now() | BookingPages.tsx | tsc, E2E | Đã sửa cả 3 |
| F-015 ghi nhận hoàn | 3 | Low | REFUND/REFUNDED, dấu khác nhau | — | i28 | Một phần: thêm refund_amount LOTTE; outcome/dấu chưa chuẩn hoá |
| F-014 nhân viên theo chi nhánh | 3 | Medium | Không có dữ liệu phân công | — | — | Còn mở, xem POLICY |
| F-008 T18, F-004, F-007, F-012, F-013, F-016, F-021, SD-05 | | | Chính sách chưa chốt | | @Disabled POLICY | Chờ quyết định |
| N-8 đơn 0đ không có đường xác nhận khi tắt simulator | 3 | — | Hệ quả của sửa F-001 | confirm-free | i24, i29 | Đã xử lý |
