# Báo cáo sửa lỗi
| | NEMA | CGV | LOTTE |
|---|---|---|---|
| Baseline nghiệp vụ (đạt/không đạt) | 63/13 | 81/21 | 72/21 |
| Trong số không đạt: đã sửa | 8 | 11 | 13 |
| Trong số không đạt: chờ chính sách | 5 | 10 | 8 |
| Test backend có sẵn (đạt/tổng) trước | 36/36 | 43/43 | 39/41 |
| Full backend hiện tại | 223 chạy, 184 đạt, 0 lỗi, 39 bỏ qua | 230 chạy, 215 đạt, 0 lỗi, 15 bỏ qua | 228 chạy, 206 đạt, 0 lỗi, 22 bỏ qua |
| Migration thêm | V20 | V20 | V20 |

Baseline đếm **ca**; "full backend" đếm **lượt** (gồm @RepeatedTest). "Bỏ qua" gồm ca không áp dụng cho rạp và ca chờ chính sách; không ca nào bị xoá.
Thay đổi kỳ vọng test có chủ ý: `c08` chuyển sang PaymentGatewayIntegrationTest (simulator tắt); `d10` trỏ endpoint đối soát; `momoPaymentForAStaleAmount…` nay khẳng định thêm giỏ bị khoá.

## Việc vận hành cần biết
- Simulator **mặc định tắt**. Local demo: `NEMA_DEMO_PAYMENTS=true`, `LUMIO_DEMO_PAYMENTS=true`, `LOTTE_DEMO_PAYMENTS=true`. Profile `embedded` bật sẵn. `.env` không bị sửa.
- Khởi động lại backend sẽ chạy V20 trên DB đang cấu hình: huỷ đơn PENDING trùng (giữ đơn mới nhất) và thêm ràng buộc.
- "Ghi nhận đã hoàn" chỉ lưu sổ, không gọi API hoàn của MoMo (MR-01).

## File đã ghép
```
MERGED NEMA/backend/src/main/java/com/sandbox/cinema/booking/BookingController.java
MERGED NEMA/backend/src/main/java/com/sandbox/cinema/booking/BookingService.java
MERGED NEMA/backend/src/main/java/com/sandbox/cinema/payment/MomoController.java
MERGED NEMA/backend/src/main/java/com/sandbox/cinema/payment/MomoService.java
MERGED NEMA/backend/src/main/java/com/sandbox/cinema/showtime/ShowtimeService.java
ADDED NEMA/backend/src/main/resources/db/migration/V20__transaction_integrity.sql
ADDED NEMA/backend/src/test/java/com/sandbox/cinema/AdminCrudIntegrationTest.java
MERGED NEMA/backend/src/test/java/com/sandbox/cinema/BookingFlowIntegrationTest.java
ADDED NEMA/backend/src/test/java/com/sandbox/cinema/BusinessRulesIntegrationTest.java
ADDED NEMA/backend/src/test/java/com/sandbox/cinema/BusinessRulesSupport.java
ADDED NEMA/backend/src/test/java/com/sandbox/cinema/PaymentGatewayIntegrationTest.java
MERGED NEMA/frontend/src/main.tsx
CONFLICT NEMA/frontend/src/pages/admin/AdminPages.tsx
ADDED NEMA/frontend/src/pages/admin/ReconciliationPage.tsx
MERGED NEMA/frontend/src/pages/BookingPages.tsx
ADDED NEMA/frontend/e2e/transaction-integrity.spec.ts
MERGED CGV/backend/src/main/java/com/sandbox/cinema/booking/BookingController.java
MERGED CGV/backend/src/main/java/com/sandbox/cinema/booking/BookingService.java
MERGED CGV/backend/src/main/java/com/sandbox/cinema/loyalty/CommerceService.java
MERGED CGV/backend/src/main/java/com/sandbox/cinema/payment/MomoController.java
MERGED CGV/backend/src/main/java/com/sandbox/cinema/payment/MomoService.java
MERGED CGV/backend/src/main/java/com/sandbox/cinema/showtime/ShowtimeService.java
MERGED CGV/backend/src/main/java/com/sandbox/cinema/ticket/TicketController.java
ADDED CGV/backend/src/main/resources/db/migration/V20__transaction_integrity.sql
ADDED CGV/backend/src/test/java/com/sandbox/cinema/AdminCrudIntegrationTest.java
MERGED CGV/backend/src/test/java/com/sandbox/cinema/BookingFlowIntegrationTest.java
ADDED CGV/backend/src/test/java/com/sandbox/cinema/BusinessRulesIntegrationTest.java
ADDED CGV/backend/src/test/java/com/sandbox/cinema/BusinessRulesSupport.java
ADDED CGV/backend/src/test/java/com/sandbox/cinema/PaymentGatewayIntegrationTest.java
MERGED CGV/frontend/src/main.tsx
CONFLICT CGV/frontend/src/pages/admin/AdminPages.tsx
ADDED CGV/frontend/src/pages/admin/ReconciliationPage.tsx
MERGED CGV/frontend/src/pages/BookingPages.tsx
ADDED CGV/frontend/e2e/transaction-integrity.spec.ts
MERGED LOTTE/backend/src/main/java/com/sandbox/lotte/booking/BookingController.java
MERGED LOTTE/backend/src/main/java/com/sandbox/lotte/booking/BookingService.java
MERGED LOTTE/backend/src/main/java/com/sandbox/lotte/payment/MomoController.java
MERGED LOTTE/backend/src/main/java/com/sandbox/lotte/payment/MomoService.java
MERGED LOTTE/backend/src/main/java/com/sandbox/lotte/showtime/ShowtimeService.java
ADDED LOTTE/backend/src/main/resources/db/migration/V20__transaction_integrity.sql
ADDED LOTTE/backend/src/test/java/com/sandbox/lotte/AdminCrudIntegrationTest.java
MERGED LOTTE/backend/src/test/java/com/sandbox/lotte/BookingFlowIntegrationTest.java
ADDED LOTTE/backend/src/test/java/com/sandbox/lotte/BusinessRulesIntegrationTest.java
ADDED LOTTE/backend/src/test/java/com/sandbox/lotte/BusinessRulesSupport.java
MERGED LOTTE/backend/src/test/java/com/sandbox/lotte/GeoProxyIntegrationTest.java
ADDED LOTTE/backend/src/test/java/com/sandbox/lotte/PaymentGatewayIntegrationTest.java
MERGED LOTTE/frontend/src/main.tsx
CONFLICT LOTTE/frontend/src/pages/admin/AdminPages.tsx
ADDED LOTTE/frontend/src/pages/admin/ReconciliationPage.tsx
CONFLICT LOTTE/frontend/src/pages/BookingPages.tsx
ADDED LOTTE/frontend/e2e/transaction-integrity.spec.ts
```
