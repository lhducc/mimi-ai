# 22 — Audit bảo mật và quyền truy cập (tham chiếu OWASP ASVS/WSTG, mức đọc code)

| ID | Hạng mục | Kết quả | Bằng chứng | Mức |
|---|---|---|---|---|
| S-01 (=F-001) | Toàn vẹn thanh toán (ASVS V11 business logic) | ❌ Khách tự gọi simulator để xác nhận đơn | `N/booking/BookingController.java:45-50`, mở cho mọi user đã đăng nhập (`SecurityConfig.java:74`) | **Critical nếu deploy ngoài máy local**; sandbox thì là quyết định có chủ đích |
| S-02 | IDOR đơn/vé | ✅ 404 khi không sở hữu | `lockOwned`, `detailFor`, `TicketController.get` | — |
| S-03 (=F-014) | Phân quyền theo chi nhánh | ❌ Staff xem mọi đơn theo mã, kèm email/họ tên | `BookingController.java:68-71` | Medium |
| S-04 | Xác thực callback | ✅ HMAC, so sánh thời gian hằng | `MomoService.java:94-105, 183-185` | — |
| S-05 | Khoá bí mật MoMo | ⚠️ Khoá test công khai hard-code làm mặc định | `MomoService.java:47-53` | Low (test env, có chặn endpoint) |
| S-06 | Open redirect ở `/momo/return` | ✅ Chỉ redirect tới origin trong whitelist `app.cors-origins` | `MomoController.java` `origin()` | — |
| S-07 | CSRF | ⚠️ Tắt; dựa vào SameSite=Strict + JSON body | `SecurityConfig.java:56` | Low |
| S-08 | Brute-force đăng nhập | ⚠️ Rate limit 20/phút/IP, bộ nhớ trong, theo `remoteAddr` (sau proxy thì chung 1 IP) | `security/RateLimitFilter.java` | Low |
| S-09 | Dò mã vé | ✅ Mã 144 bit; `verify` rate limit; `redeem` không rate limit nhưng cần quyền STAFF | `TicketController.java` | Low |
| S-10 | Lộ dữ liệu cá nhân trong audit/thống kê | ⚠️ Admin stats trả email người thao tác | `AdminStatsController.java` | Info |
| S-11 | SQL injection | ✅ Mọi truy vấn tham số hoá; `LIMIT` ép kiểu int | `listAdmin` | — |
| S-12 | Swagger công khai (LUMIO) | ⚠️ `/v3/api-docs/**`, `/swagger-ui/**` permitAll | `LU/security/SecurityConfig.java:72` | Low (tắt ở prod) |
| S-13 | Khoá phiên | ✅ HttpOnly, SameSite=Strict, đổi id khi đăng nhập, timeout 8h | `application.yml` | — |
| S-14 | Mật khẩu DB mặc định | ⚠️ `DB_PASSWORD:root` | `application.yml` | Low (local) |
| S-15 | Lạm dụng giữ ghế | ⚠️ Không giới hạn tần suất `hold` → một nhóm tài khoản có thể giữ cả phòng liên tục | `BookingService.hold` | Medium nếu public |
