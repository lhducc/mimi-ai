# 01 — Phạm vi hệ thống và phương pháp audit

## Đối tượng
Ba sandbox đặt vé xem phim trong repo `mimi-ai` (thư mục chưa commit; mọi thay đổi trong đó được coi là của người dùng):

| Project | Backend | Frontend | Đặc thù |
|---|---|---|---|
| `NEMA/` | Spring Boot, JdbcTemplate + JPA, PostgreSQL/Flyway (V1–V10), package `com.sandbox.cinema` | React/Vite | Lõi tối thiểu: giữ ghế, bắp nước, thanh toán demo + MoMo test, soát vé, admin hoàn tiền (V10) |
| `LUMIO/` | Như NEMA + `loyalty/CommerceService` (V8) | React/Vite + trang thành viên | Loại vé (ADULT/STUDENT/CHILD/SENIOR), voucher, hạng thành viên, điểm, khách tự hoàn vé, thông báo |
| `LOTTE/` | Như NEMA, package `com.sandbox.lotte` + `promo/SandboxController` (V4–V6) | React/Vite | Voucher đơn giản, membership theo điểm, khách tự hoàn vé (trước 120 phút), khuyến mãi, nguồn dữ liệu |

Ba project dùng chung lõi gần như giống hệt: `BookingService`, `MomoService`, `TicketController`, `ShowtimeService`, `SecurityConfig`. Khác biệt được nêu rõ trong từng tài liệu.

## Phương pháp
- **Chỉ đọc mã nguồn** (backend Java, migration SQL, route frontend). Không sửa code, không cài thêm gì.
- **Phiên audit này không chạy test.** Kết quả test nhắc tới ở đây là do phiên trước báo cáo (LUMIO/NEMA pass, LOTTE đang chạy), chưa được xác minh lại.
- Thay đổi chưa commit của phiên trước (REQUIRES_NEW cho `applyGatewayResult`, kiểm tra `AMOUNT_MISMATCH`, `NOT_APPLIED`, `app.momo.pay-hold-minutes`, admin hoàn tiền, `V10__admin_refund.sql`) được coi là trạng thái hiện tại của code.
- Không bịa chính sách: chỗ nào code không thể hiện quy tắc thì ghi là *cần stakeholder quyết định*.
- Dẫn chứng theo `file:line` tại thời điểm đọc (2026-11-27). Đường dẫn rút gọn: `N/` = `NEMA/backend/src/main/java/com/sandbox/cinema/`, `LU/` = `LUMIO/backend/src/main/java/com/sandbox/cinema/`, `LO/` = `LOTTE/backend/src/main/java/com/sandbox/lotte/`.

## Ngoài phạm vi
- Tích hợp thật (MoMo production, email/SMS, hoá đơn điện tử): code chỉ có MoMo **môi trường test** (`MomoService` chặn mọi endpoint khác `test-payment.momo.vn`).
- Ứng dụng MiMi (`src/` ở gốc repo): không liên quan nghiệp vụ đặt vé.
- Kiểm thử xâm nhập thực tế: chỉ rà theo tham chiếu OWASP ASVS/WSTG ở mức đọc code.

## Giả định về danh sách tài liệu và module
Brief nói "30 file theo đúng danh sách người dùng đưa" và "37 module M01 Auth … M37 System Config", nhưng danh sách đầy đủ không được chuyển tới phiên này. Tên file và danh mục M02–M36 ở đây là **suy luận** từ phạm vi brief. Người dùng cần đối chiếu; nếu khác thì đổi tên/ánh xạ lại (xem `30-final-audit-report.md`).
