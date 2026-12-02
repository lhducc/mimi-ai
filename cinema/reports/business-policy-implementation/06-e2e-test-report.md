# 06 — Báo Cáo E2E & Frontend Build

## Frontend Build & TypeScript Check
Cả 3 frontend đều đã được đồng bộ UI soát vé (`TOO_EARLY`, cảnh báo `requiresCounterVerification` cho đơn toàn `CHILD` trên CGV) và build thành công với `tsc -b && vite build`:
- **LOTTE (`LOTTE/frontend`)**: ✅ PASS (`exit 0`, 5.67s)
- **CGV (`CGV/frontend`)**: ✅ PASS (`exit 0`, 7.31s)
- **CINESTAR (`CINESTAR/frontend`)**: ✅ PASS (`exit 0`, 6.92s)

## Full Browser E2E (Playwright)
- **Trạng thái trong lượt này:** Chưa chạy lại bộ Playwright E2E trình duyệt với backend mới biên dịch (các backend đang chạy trên máy cục bộ cần khởi động lại để nạp JAR/migration `V21`/`V22` mới).
- Toàn bộ API end-to-end (Hold → Ticket Types → Concessions → Voucher → Payment/Confirm-Free → QR Ticket → Staff Verify/Redeem → Refund → Admin Reconciliation) đã được kiểm thử thực tế qua Spring Boot MockMvc + Embedded PostgreSQL trong `BusinessRulesIntegrationTest` (477/477 PASS).
