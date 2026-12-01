# 26 — Nợ kỹ thuật

| ID | Nợ | Vị trí | Tác động | Đề xuất |
|---|---|---|---|---|
| TD-01 | Ba bản sao gần như giống hệt của lõi booking/MoMo/ticket | `NEMA/`, `LUMIO/`, `LOTTE/` backend | Sửa lỗi phải làm 3 lần; đã lệch nhau (refund, outcome, voucher) | Tách module dùng chung hoặc chấp nhận và có checklist đồng bộ khi sửa |
| TD-02 | `applyGatewayResult` dựng `AppPrincipal` giả với vai trò CUSTOMER của chủ đơn | `N/booking/BookingService.java:238-249` | Khó đọc; audit ghi actor là khách thay vì "gateway" | Tách hàm nội bộ không cần principal; actor = null/system |
| TD-03 | Hằng chính sách trong code (`TURNAROUND`, `REFUND_CUTOFF_MINUTES`, `MAX_SEATS`, `DEFAULT_PRICES`) | `ShowtimeService`, `CommerceService`, `BookingService` | Đổi chính sách phải deploy | Đưa vào cấu hình (M37) |
| TD-04 | Trộn JPA và JdbcTemplate trong cùng giao dịch | `ShowtimeService` | Dễ lệch cache Hibernate với SQL thuần | Thống nhất một cách truy cập cho mỗi aggregate |
| TD-05 | Rate limit trong bộ nhớ, theo `remoteAddr` | `RateLimitFilter` | Không chạy được đa node; sau proxy mọi người chung 1 IP | Redis/bucket4j + `X-Forwarded-For` tin cậy |
| TD-06 | Khoá MoMo test làm giá trị mặc định | `MomoService` | Thói quen xấu khi chuyển prod | Bắt buộc cấu hình qua env |
| TD-07 | Không có ràng buộc DB chống chồng lịch | DB-01 | Phụ thuộc kỷ luật ứng dụng | `EXCLUDE USING gist` |
| TD-08 | Truy vấn `SUMMARY_SQL` dùng subquery đếm cho mỗi suất | `ShowtimeService` | Chậm khi nhiều suất | Gộp bằng `GROUP BY` hoặc view |
| TD-09 | `GlobalExceptionHandler` + thông điệp lỗi tiếng Việt cứng trong service | nhiều nơi | Khó i18n | Mã lỗi + bản dịch ở client |
| TD-10 | File log (`backend-run.log`, `backend-test.log`, `frontend-run.log`) nằm trong thư mục project | `LOTTE/`, `NEMA/` | Rác khi commit | `.gitignore` |
