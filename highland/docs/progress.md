# Tiến độ Highlands Sandbox

Cập nhật: 30/11/2026. Phạm vi: Sandbox Module 02 (Beverage Ordering) và Payment Simulation dùng chung, theo `mimi-ai-context.md`. Movie Booking không thuộc phạm vi.

## Cấu trúc

| Thư mục | Nội dung |
|---|---|
| `backend/` | Spring Boot 3.5 / Java 21, cổng 8080. API duy nhất, phục vụ ảnh `/images/**` và `/uploads/**` |
| `frontend/` | Một app Vite + React 19, cổng 5173, ba entry: `/` khách, `/admin/` (`src/admin`), `/shipper/` (`src/shipper`) |
| `docs/` | Đặc tả API, tài liệu tích hợp MiMi, tiến độ |
| `docker-compose.yml` + `.env.example` | postgres 16 + api + web (cổng 8088), volume dữ liệu và ảnh upload |

Đăng nhập chung ở `/dang-nhap`: token `hl_token` và user `hl_user` dùng chung (`src/shared/session.ts`). Sau đăng nhập: CUSTOMER → `/`, ADMIN → `/admin/`, SHIPPER → `/shipper/`. Sai vai trò → trang 403. Chưa đăng nhập → `/dang-nhap`. Khách vẫn đặt hàng được không cần tài khoản (`X-Session-Id`).

| Tài khoản | Số điện thoại | Mật khẩu |
|---|---|---|
| ADMIN | 0900000001 | admin123 |
| SHIPPER (5 người) | 0900000101 … 0900000105 | shipper123 |
| CUSTOMER (hạng Vàng, có điểm và đơn mẫu) | 0900000201 | user123 |

## Đã xong

### Backend

- **Catalog:** 10 cửa hàng TP.HCM (giờ mở cửa, tọa độ, giao/tự lấy), 6 danh mục, 43 món, size S/M/L, nhóm tùy chọn đá, đường, topping. Tìm món không dấu. Sắp xếp cửa hàng theo khoảng cách khi gửi `lat`/`lng`.
- **Giá:** chỉ tính ở backend, kiểm tra tùy chọn theo từng món, nhóm bắt buộc tự lấy mặc định.
- **Giỏ hàng:** thêm, sửa, xóa, gộp món trùng, tính lại giá mỗi lần đọc, trả `ready_to_checkout` và `issues[]`.
- **Giao hàng:** 15.000đ cho 3 km đầu, +5.000đ mỗi km, tối đa 10 km. Hạng GOLD giảm 5% phí ship, DIAMOND miễn phí ship đơn từ 100.000đ.
- **Mã ưu đãi:** 13 mã, đủ loại phần trăm, số tiền, miễn phí ship, đơn đầu tiên, theo hạng, theo danh mục, theo khung giờ, và đủ trạng thái ACTIVE / UPCOMING / EXPIRED / EXHAUSTED. Mỗi điều kiện có mã lỗi riêng.
- **Đơn hàng:** lưu snapshot giá, `expected_total`, `status` và `payment_status` riêng, `allowed_actions`. Chưa trả tiền 15 phút thì tự hủy.
- **Thanh toán giả lập:** PENDING → SUCCESS / FAILED / CANCELLED / EXPIRED, `checkout_url`, trả lại được sau khi lỗi, nhật ký `payment_event`, dùng chung qua `PaymentReferenceHandler`.
- **Đăng nhập:** BCrypt + token trong `auth_session` (7 ngày), ba vai trò. Header cũ `X-Admin-Key` vẫn dùng được cho `/api/v1/admin/*`.
- **Khách hàng:** sổ địa chỉ, điểm và hạng (MEMBER / SILVER / GOLD / DIAMOND), ví voucher, đánh giá món và shipper.
- **Giao hàng và shipper:** tự gán shipper online gần cửa hàng nhất, shipper nhận/lấy/giao/báo thất bại, tối đa 2 đơn cùng lúc, theo dõi vị trí mô phỏng, thu nhập theo km.
- **Admin:** dashboard tổng hợp, đơn (lọc, phân trang, gán shipper, mô phỏng shipper), CRUD danh mục, món, nhóm tùy chọn, cửa hàng, mã ưu đãi, shipper, danh sách khách, đánh giá, cấu hình phí, upload ảnh (kiểm tra kích thước và magic bytes), reset dữ liệu demo.
- **Đường đi thật (OSRM):** khoảng cách, thời gian và đường đi lấy từ OSRM public, có cache. Phí ship và thu nhập shipper tính theo km đường phố. Shipper chạy dọc polyline. Lỗi OSRM thì quay về đường chim bay × 1,3.
- **Vai trò STORE:** 10 tài khoản quán `0900000301`–`310`. Quán nhận đơn, báo pha xong, từ chối, báo hết món, bật/tắt trực. Quán đang trực thì bộ đếm không tự đẩy đơn.
- **Dữ liệu cho MiMi (mục 11):** gợi ý mã giảm cho giỏ kèm "thêm bao nhiêu nữa", món bán chạy và hay đặt, đặt lại đơn cũ, tìm cửa hàng theo tỉnh/quận/đang mở, địa điểm giao gần đây, hẹn giờ nhận (15 phút – 7 ngày, bước 5 phút), dùng điểm giảm tiền, mã đơn `ddMMyy-XXXNNNN`, thông báo cho khách và webhook đẩy sang MiMi.
- **Hạ tầng:** lỗi RFC 7807 kèm `code`, log có `request_id`/`session_id`, Swagger `/swagger-ui.html`, Flyway V1–V6, chạy H2 (mặc định) hoặc PostgreSQL (profile `shared`).
- **Test:** 38 integration test qua trên H2, cộng bộ test mục 11 và webhook.

### Web

- **Khách:** thực đơn, trang danh mục, popup chọn món, giỏ (tự lấy/giao), sổ địa chỉ + chọn trên bản đồ (Leaflet + OpenStreetMap, tìm địa chỉ qua Nominatim), ví voucher, trang khuyến mãi, hạng thành viên, cổng thanh toán giả lập, theo dõi đơn và shipper trên bản đồ, đánh giá, lịch sử đơn, đặt lại đơn cũ, tìm cửa hàng.
- **Admin:** đăng nhập, dashboard (KPI, biểu đồ doanh thu, theo giờ, theo trạng thái, món bán chạy, theo cửa hàng và danh mục, dùng mã), đơn, bản đồ giao hàng trực tiếp, món, danh mục, nhóm tùy chọn, cửa hàng, khuyến mãi, shipper, khách, đánh giá, cấu hình, công cụ demo.
- **Shipper:** PWA (scope `/shipper/`), bật/tắt online, việc chờ nhận, việc đang làm với bản đồ và các bước, lịch sử, thu nhập, trang cá nhân, gửi vị trí mỗi 5 giây (GPS thật hoặc giả lập).
- **Quán (`/quan/`):** màn hình máy tính bảng, ba cột Đơn mới / Đang pha / Chờ lấy, nút Nhận đơn, Pha xong, Từ chối, báo hết món, công tắc trực, chuông và rung khi có đơn mới, số đơn và doanh thu hôm nay.
- **Phần 11 trên web:** `PromoSuggestions` (gợi ý mã trong giỏ), `PointsRedeem` (dùng điểm), `ScheduleChooser` (hẹn giờ nhận), `StoreFilters` (lọc cửa hàng), `NotificationBell` (thông báo), `MenuExtras` (bán chạy, hay đặt, đặt lại).
- **Chọn cửa hàng:** không còn trang `/cua-hang` riêng. Bấm tên quán trên thanh đầu trang là mở bảng chọn ngay tại chỗ: tìm kiếm, lọc thành phố/quận, đang mở cửa, giao hàng/tự đến lấy, danh sách gần nhất kèm km và phút, bản đồ nhỏ. Giống app thật: khách chọn quán trong lúc đặt món, không phải thoát ra tab khác.
- Nhãn "Demo Sandbox" trên mọi trang. Chạy được trên máy tính và điện thoại.
- **Ảnh thật:** 77 ảnh trong `backend/src/main/resources/static/images` (nguồn trong `CREDITS.md`). Vài ảnh món chỉ gần đúng.
- **Test E2E:** một `frontend/playwright.config.ts` (`workers: 1`): spec khách, admin, shipper và `roles.spec.ts`. 30 test qua, 2 test chụp ảnh chỉ chạy khi đặt `SHOTS=1`. Chạy: `cd frontend; npm run e2e`.

### Tài liệu

- `docs/api-v2-contract.md`: đặc tả API đầy đủ, mục 8 ghi các chỗ lệch khi triển khai.
- `docs/mimi-integration.md`: thứ tự MiMi gọi API, cách xử lý `issues[].code`, bảng mã lỗi.
- `docs/mimi-tool-schemas.json`: 30 tool (v1.2.0) cho adapter MiMi Agent. Tool tạo đơn, payment và hủy đơn buộc xác nhận người dùng trước. Không đưa endpoint simulate payment và admin cho Agent.
- `docs/mimi-ui-contract.md`: bản đề xuất Dynamic UI, **chờ team AI Agent và Frontend duyệt**.

## Còn lại

- **Rate limiting** (mục 14.5 của context).
- **Hoàn tiền:** hủy đơn đã trả tiền chỉ đánh dấu `REFUND_PENDING`.
- **Bảo mật trước khi mở công khai:** đổi mật khẩu mẫu, đổi `SANDBOX_ADMIN_KEY`, thêm rate limit, gắn đơn với tài khoản (hiện ai có mã đơn là xem được).
- **CI/CD:** chưa có GitHub Actions. Dự định build ảnh Docker rồi deploy lên EC2 kèm Cloudflare.
- **Deploy public:** chưa có máy chủ, tên miền HTTPS và secret.
- **Chưa chạy lại:** bộ test backend và e2e sau khi thêm mục 11 (code compile sạch, web build sạch).
- **Chi tiết nhỏ:** trang Cửa hàng chưa dùng hook định vị chung; `/quan/` chưa có icon riêng; thẻ ưu đãi in điều kiện hai lần.

## Lưu ý môi trường máy dev

**Không dùng Docker để phát triển.** Mỗi lần `docker compose up --build` để lại một lớp build cache trên ổ C; sáu lần build đã ngốn 20,8 GB. Ngày 29/11 đã xóa toàn bộ build cache, image và volume của project. Chạy dev bằng PostgreSQL trong container `highlands-pg` (chỉ `docker start`/`docker run` image có sẵn, không build) + backend jar profile `shared` + Vite, xem `HANDOFF.md` mục 3. TEMP/TMP và npm cache trỏ về `D:\highland\.tmp` để chỉ ghi vào ổ D.

Ổ C gần đầy. Trước khi chạy `mvn` hoặc `npm`, chuyển thư mục tạm sang ổ D:

```powershell
$env:TEMP="$PWD\.tmp"; $env:TMP=$env:TEMP; $env:npm_config_cache="$env:TEMP\npm-cache"; $env:JAVA_TOOL_OPTIONS="-Djava.io.tmpdir=$env:TEMP"
```

Bộ e2e gọi `POST /api/v1/admin/reset` trên backend đang chạy, nên không chạy hai bộ test cùng lúc trên một backend.

## Nhật ký

| Ngày | Việc |
|---|---|
| 25/11 | Bản đầu: catalog, giỏ, đơn, thanh toán giả lập, 14 test, web khách |
| 26/11 | Bản đầy đủ: đăng nhập 3 vai trò, địa chỉ, điểm thành viên, voucher, shipper, dashboard admin, 77 ảnh thật. Khi đó admin và shipper là hai app riêng (cổng 5174, 5175) |
| 29/11 | Gộp ba web thành một app một cổng, phân quyền theo vai trò. Thêm `docker-compose.yml` ở gốc. Xóa `admin-web/`, `shipper-web/`, `deploy/` |
| 29/11 | Đường đi thật qua OSRM, chọn quán gần nhất, theo dõi shipper theo đường phố, bản đồ admin (`9bd8357`) |
| 29/11 | Vai trò STORE và màn hình quán `/quan/` (`96d9b3c`) |
| 29/11 | Mục 11 cho MiMi: gợi ý mã, bán chạy/đặt lại, lọc cửa hàng, địa điểm gần đây, hẹn giờ, dùng điểm, mã đơn mới, thông báo + webhook. Xóa toàn bộ Docker cache của project, bỏ Docker khỏi quy trình dev |
| 30/11 | Bản đồ TrackAsia (nhà cung cấp VN, đúng chủ quyền) làm mặc định trong code; sửa worker maplibre cho dev (`optimizeDeps.exclude`) và production (`setWorkerUrl`) |
| 30/11 | Tài liệu MiMi: `docs/mimi-api-handoff.md`, tool schema v1.2.0 (30 tool, thêm `get_order_by_code`, `remove_promotion`), webhook dedupe `(order_id, event, occurred_at)`, compose chuyển tiếp biến webhook |
| 30/11 | Đổi thương hiệu Highlands → **Bamboo Bean Coffee** (hư cấu) để tránh rủi ro nhãn hiệu: package `com.mimi.bamboobean`, jar `bamboobean-sandbox`, id quán `bb-`, mã `BBSANDBOX*`, 17 món đặc trưng đổi tên chung, danh mục Đá Xay. Tên DB/container `highlands` giữ nguyên. **Đã hoàn tác ngày 02/12, xem dòng cuối bảng** |
| 30/11 | Thay 7 ảnh có logo/biển hiệu hãng khác bằng ảnh Unsplash; `CREDITS.md` ghi tác giả + giấy phép cho toàn bộ ảnh |
| 30/11 | Sửa lỗi giỏ: địa chỉ mặc định tự điền ghi đè địa chỉ khách vừa chọn (hàng đợi PATCH). Sửa e2e theo giao diện mới: 52 qua |
| 30/11 | Bộ chọn quán: bấm "Dùng vị trí của tôi" hoặc chọn địa điểm mẫu thì tự chọn quán gần nhất đang mở; ô địa điểm mẫu luôn hiện |
| 30/11 | Chạy được mọi nơi: README chạy nhanh (H2 / Postgres / web), bỏ đường dẫn tuyệt đối, `/actuator/health` chỉ UP sau khi seed xong. Đã thử bản clone sạch: H2 và Postgres trống đều tự seed (10 quán, 43 món, 13 mã), ảnh đủ |
| 01/12 | Catalogue 10 danh mục / 60 món, 142 kích cỡ, 13 voucher có điều kiện loại trừ danh mục (`V7`), bộ `design.css`, ảnh món dựng lại (`9ca1dd2`, `14d7d6a`, `914cde1`) |
| 02/12 | Báo cáo lỗi khi MiMi tương tác với sandbox: `docs/MIMI-INTEGRATION-ISSUES.md`. Kiểm thật trên `main` của `lhducc/mimi-ai` với giọng nói bật và DeepSeek thật |
| 02/12 | **Hoàn tác việc đổi thương hiệu ngày 30/11, theo yêu cầu người dùng.** Bamboo Bean → Highlands ở toàn bộ 121 file: package `com.mimi.highlands`, jar `highlands-sandbox`, class `HighlandsSandboxApplication`, id quán `hl-`, mã `HLSANDBOX*` và `HLORDER*`. Sửa luôn các câu nói "thương hiệu hư cấu" vì không còn đúng. Rủi ro nhãn hiệu quay lại: repo là repo công khai và "Highlands Coffee" là nhãn hiệu có thật |
