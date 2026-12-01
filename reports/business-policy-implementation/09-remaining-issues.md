# 09 — Các Vấn Đề Tồn Đọng & Blocker (Remaining Issues)

1. **Playwright Browser E2E chưa chạy lại sau bản vá backend:** Cần khởi động lại 3 Spring Boot backend (8088, 8089, 8091) để nạp migration `V21`/`V22` mới rồi chạy lại bộ Playwright E2E đầy đủ.
2. **Các test class phụ khác chưa chạy trong lượt này:** Mới chạy `BusinessRulesIntegrationTest` (526 test, 477 PASS) + `npm run build` cả 3 frontend; chưa chạy lại `BookingFlowIntegrationTest`, `AdminCrudIntegrationTest`, `AnalyticsIntegrationTest`, `CommerceIntegrationTest`, `LotteFeaturesIntegrationTest` (một số test cũ có thể cần cập nhật fixture `staff_cinemas` và `openCheckin()` tương tự `BusinessRulesSupport`).
3. **Giao diện Admin quản lý phân công nhân viên (`staff_cinemas`):** API `/api/admin/staff-cinemas` (GET/POST/DELETE) đã hoàn thiện ở backend cả 3 rạp; màn hình Admin UI cho bảng gán rạp nhân viên chưa được bổ sung form riêng trên frontend.
4. **Xác minh pháp lý & hợp đồng cổng thanh toán production:** Ngưỡng MoMo (`1.000đ`) và quy định phân loại phim (Luật Điện ảnh 2022 / Thông tư 05/2023/TT-BVHTTDL) cần bộ phận pháp chế/vận hành xác nhận lại trước khi lên production.
