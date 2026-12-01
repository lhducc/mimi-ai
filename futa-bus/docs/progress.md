# Tiến độ FUTA Bus Sandbox

Cập nhật: 01/12/2026. Phạm vi: sandbox đặt vé xe khách Phương Trang (Bus Booking, P1) cho MiMi. Đặc tả: `docs/api-contract.md`.

> **Ghi chú trung thực.** Tại thời điểm viết, backend, web và ảnh do các worker khác (A, B, C, D) đang làm song song. Worker E (tài liệu) **không kiểm chứng được** phần đó. Mục "Đang làm" chỉ nói theo phân công, không phải kết quả đã chạy thử.

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `backend/` | Spring Boot, Java 21, cổng 8081 |
| `frontend/` | Một app Vite + React 19, cổng 5174, bốn khu vực: `/` khách, `/quay/`, `/tai-xe/`, `/admin/` |
| `docs/` | Đặc tả API, tài liệu tích hợp MiMi, tiến độ |
| `RUN.md` | Lệnh chạy cả ba phần, chép dán từng cửa sổ |

Tài khoản thử: Admin `0900000001`/`admin123`; Phòng vé `0900000101`–`103`/`staff123`; Tài xế `0900000201`–`206`/`driver123`; Khách `0900000301`/`user123` (hạng Vàng), `0900000302` (Member), `0900000303` (khách mới), cùng mật khẩu `user123`.

## Đã xong

### Tài liệu và script (Worker E)

- `docs/mimi-integration.md`: tiếng Việt, cho đội MiMi. Có luồng 10 bước kèm request và response mẫu (đăng nhập, tìm chuyến, sơ đồ chỗ, giữ chỗ, báo giá, tạo đơn, thanh toán, vé điện tử, theo dõi, hủy, đổi), cách đọc `issues[]`, bảng **22 mã lỗi** (6 chỗ/chuyến, 5 giá/đơn, 11 `PROMO_*`), thời hạn giữ chỗ 10 phút và đơn chưa trả tiền 15 phút, bảng hoàn tiền 90/70/0%, thông báo và webhook `X-Futa-Signature` (kèm mã kiểm tra Python và Node), 13 nhu cầu mục 11.3 ánh xạ sang endpoint, tài khoản thử và 11 mã giảm giá (3 mã cố ý hỏng).
- `docs/mimi-tool-schemas.json`: **22 tool**, đã parse thành công bằng PowerShell `ConvertFrom-Json` và Python `json.load`. Bốn tool buộc xác nhận người dùng: `create_booking`, `pay_booking`, `cancel_booking`, `change_booking`. Mục `not_exposed_to_agent` ghi rõ `simulate`, `/admin/*`, `/staff/*`, `/driver/*`.
- `RUN.md`: đã parse thành công bằng `[System.Management.Automation.Language.Parser]::ParseFile` (0 lỗi, file thuần ASCII). **Chưa chạy thật** vì backend và web chưa xong.
- `README.md`: tiếng Việt, mô tả dự án, công nghệ, cách chạy, bốn khu vực, tài khoản, cấu trúc, tài liệu, chủ quyền bản đồ.
- `docs/progress.md`: file này.

### Đã có sẵn từ đầu (không phải việc của Worker E)

- `docs/api-contract.md` (đã chốt), `docs/WORKER-RULES.md`.
- File dùng chung của web: `client.ts`, `types.ts`, `AuthContext.tsx`, `Shared.tsx`, `MapView.tsx`, `theme.css`, `mapTiles.ts`, `mapBase.ts`, `mapSovereignty.ts`, cấu hình Vite với 4 điểm vào và proxy sang 8081.
- `backend/pom.xml`, `backend/src/main/resources/application.yml`, `.env.example`.

## Đang làm bởi worker khác (chưa kiểm chứng)

| Phần | Worker | Trạng thái |
|---|---|---|
| Backend: API tra cứu, giữ chỗ, báo giá, đặt vé, thanh toán giả lập, phòng vé, tài xế, theo dõi, admin, thông báo và webhook, dữ liệu mẫu, Flyway | A | **ĐANG LÀM** |
| Web khách: tìm chuyến, sơ đồ chỗ 2 tầng, thanh toán, vé điện tử, vé của tôi, theo dõi, khuyến mãi, thành viên | B | **ĐANG LÀM** |
| Web admin, phòng vé (`/quay/`), tài xế (`/tai-xe/`, PWA) | C | **ĐANG LÀM** |
| Ảnh thật (tuyến, xe, bến, khuyến mãi, hero, sơ đồ chỗ) trong `static/images/` | D | **ĐANG LÀM** |

## Còn lại

1. Khi backend xong: chạy `RUN.md` (cả chế độ PostgreSQL và `-H2`) và sửa nếu có lệch (tên file jar, thời gian khởi động).
2. Đối chiếu `docs/mimi-integration.md` mục 9 với backend thật: đường dẫn `quote`, HTTP status các mã lỗi, mức `ERROR`/`WARN` trong `issues[]`, định dạng chữ ký webhook, tên tham số `promo-suggestions`, cách lấy `payment_id`.
3. Chạy thử luồng đặt vé bằng `curl` theo đúng ví dụ trong tài liệu, dán kết quả thật, sửa response mẫu nếu khác.
4. Kiểm tra mọi `id` ví dụ trong `docs/mimi-tool-schemas.json` (đang là id minh họa).
5. Xác nhận bản đồ hiển thị đúng Hoàng Sa, Trường Sa, Biển Đông trên web.
6. Cập nhật mục "Đang làm" ở trên thành "Đã xong" khi từng phần có bằng chứng chạy thật.

## Ghi chú máy dev

- Ổ C gần đầy (~24 GB trống). Mọi file nháp ở `D:\bus\.tmp`. Trước Maven/npm phải đặt `TEMP`, `TMP`, `MAVEN_OPTS` và `npm_config_cache='D:\highland\.tmp\npm-cache'` (script đã làm sẵn).
- **Không build ảnh Docker, không `docker compose`.** Docker chỉ chạy container `futa-pg` (`postgres:16`, cổng 5433, volume `futa-pgdata`, db/user `futa`, mật khẩu `futa-local`).
- Cổng 8080 và 5173 thuộc `D:\highland`; sandbox này dùng 8081 và 5174.
- Không viết test. Không thêm cache mới (dùng lại `~/.m2` và cache npm sẵn có).
- Không xóa hoặc sửa gì ngoài `D:\bus`. `D:\highland` chỉ đọc.
- Cấu hình thời hạn: giữ chỗ `SANDBOX_SEAT_HOLD_SECONDS` (600), đơn chưa trả tiền `SANDBOX_BOOKING_EXPIRE_SECONDS` (900), bước giả lập chuyến chạy `SANDBOX_PROGRESS_STEP_SECONDS` (5).

## Nhật ký

- **01/12/2026**: Worker E viết `docs/mimi-integration.md`, `docs/mimi-tool-schemas.json` (22 tool), `RUN.md`, `README.md`, `docs/progress.md` dựa trên `api-contract.md`, `application.yml`, `.env.example` và bản Highlands làm mẫu. Kiểm tra: JSON parse được, script parse được. Chưa chạy được gì cần backend. Ghi lại 8 điểm contract chưa chốt (mục 9 trong tài liệu tích hợp) để đối chiếu khi backend xong.
