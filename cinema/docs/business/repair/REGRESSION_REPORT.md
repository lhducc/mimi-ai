# Hồi quy (chạy trên bản sao của backend đã ghép)

Lệnh: `mvn -B test` trong từng `backend/`.

## NEMA: 223 chạy, 184 đạt, 0 lỗi, 39 bỏ qua

| Suite | Chạy | Lỗi | Bỏ qua |
|---|---|---|---|
| AdminCrudIntegrationTest | 10 | 0 | 2 |
| BookingFlowIntegrationTest | 13 | 0 | 0 |
| BusinessRulesIntegrationTest | 171 | 0 | 37 |
| CinemaLocationIntegrationTest | 8 | 0 | 0 |
| CinemaSelectionIntegrationTest | 6 | 0 | 0 |
| GeoProxyIntegrationTest | 6 | 0 | 0 |
| GeoTest | 3 | 0 | 0 |
| PaymentGatewayIntegrationTest | 6 | 0 | 0 |

## CGV: 230 chạy, 215 đạt, 0 lỗi, 15 bỏ qua

| Suite | Chạy | Lỗi | Bỏ qua |
|---|---|---|---|
| AdminCrudIntegrationTest | 10 | 0 | 1 |
| BookingFlowIntegrationTest | 13 | 0 | 0 |
| BusinessRulesIntegrationTest | 171 | 0 | 14 |
| CinemaLocationIntegrationTest | 8 | 0 | 0 |
| CinemaSelectionIntegrationTest | 6 | 0 | 0 |
| CommerceIntegrationTest | 7 | 0 | 0 |
| GeoProxyIntegrationTest | 6 | 0 | 0 |
| GeoTest | 3 | 0 | 0 |
| PaymentGatewayIntegrationTest | 6 | 0 | 0 |

## LOTTE: 228 chạy, 206 đạt, 0 lỗi, 22 bỏ qua

| Suite | Chạy | Lỗi | Bỏ qua |
|---|---|---|---|
| AdminCrudIntegrationTest | 10 | 0 | 1 |
| BookingFlowIntegrationTest | 13 | 0 | 0 |
| BusinessRulesIntegrationTest | 171 | 0 | 21 |
| CinemaLocationIntegrationTest | 8 | 0 | 0 |
| CinemaSelectionIntegrationTest | 6 | 0 | 0 |
| GeoProxyIntegrationTest | 6 | 0 | 0 |
| GeoTest | 3 | 0 | 0 |
| LotteFeaturesIntegrationTest | 5 | 0 | 0 |
| PaymentGatewayIntegrationTest | 6 | 0 | 0 |

## Khác
- TypeScript: NEMA, CGV, LOTTE sạch sau khi ghép. Không có unit test frontend.
- App MiMi: 11/11 (chạy đầu phiên; mã MiMi không bị sửa).
- Hai test Geo LOTTE: đã sửa ở test (toạ độ đọc từ DB, chỉ xét log của chính test), không đổi code production.
- Không chạy: PIT (quá chậm với Postgres nhúng; thay bằng việc các ca đã đỏ trên bản gốc), k6, Testcontainers (Docker không chạy), REST Assured, Cucumber (trùng hạ tầng có sẵn). Không thêm dependency.
