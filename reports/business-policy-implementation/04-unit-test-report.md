# 04 — Báo Cáo Unit Test

- Trong đợt triển khai này, các chính sách nghiệp vụ mới (`MovieAgeRestrictionPolicy`, `StaffCinemaService`, `TicketController` check-in window, `CommerceService`, `BookingService`) được xác minh trực tiếp qua **Integration Test trên Embedded PostgreSQL + Spring MockMvc** (`BusinessRulesIntegrationTest` trên cả 3 hệ thống), bao phủ toàn bộ logic miền nghiệp vụ cùng ràng buộc CSDL thực tế.
- Các lớp unit test thuần không cần Spring context hiện có (`GeoTest`) không bị thay đổi và biên dịch sạch (`mvn test-compile` 0 lỗi).
- **Trạng thái unit test chạy riêng:** Chưa chạy riêng `GeoTest` trong lệnh `-Dtest=BusinessRulesIntegrationTest`; các ca biên nghiệp vụ (`-61m / -59m`, `T18/K/P`, `1..999đ`, `partial refund`) đã chạy và PASS trong `BusinessRulesIntegrationTest`.
