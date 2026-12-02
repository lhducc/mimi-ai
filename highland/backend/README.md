# Highlands Sandbox — Backend

Spring Boot 3.5 / Java 21. Đây là API đặt đồ uống giả lập của Highlands Coffee (bản giả lập, không phải hệ thống thật), để MiMi Agent và web storefront cùng gọi vào.

> Demo Sandbox. Dữ liệu và giao dịch chỉ phục vụ MoMo Tech Contest 2026. Đây là bản giả lập cho MoMo Tech Contest 2026, không phải hệ thống thật của Highlands Coffee. Không xử lý tiền thật.

## Chạy

```powershell
mvn spring-boot:run          # http://localhost:8080, H2 in-memory, tự seed dữ liệu
mvn test                     # 52 integration test (xem cuối file)
```

- Swagger UI: http://localhost:8080/swagger-ui.html
- OpenAPI JSON: http://localhost:8080/v3/api-docs
- Health: http://localhost:8080/actuator/health

Dùng PostgreSQL (Shared Sandbox):

```powershell
docker compose up -d
$env:DB_URL="jdbc:postgresql://localhost:5432/highlands"; $env:DB_USERNAME="highlands"; $env:DB_PASSWORD="highlands-local"
$env:SPRING_PROFILES_ACTIVE="shared"; $env:SANDBOX_ADMIN_KEY="<khóa bí mật>"
mvn spring-boot:run
```

Schema do Flyway quản lý (`src/main/resources/db/migration`). Khi bảng `store` trống, dữ liệu demo được nạp từ `SeedService`.

## Cấu hình (biến môi trường)

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `SANDBOX_ADMIN_KEY` | `local-dev-admin-key` chỉ ở profile `local`, các profile khác để trống | Khóa cho `/api/v1/admin/**`. Để trống thì các endpoint admin bị tắt. |
| `SANDBOX_UPLOADS_DIR` | `uploads` | Thư mục lưu ảnh upload (phục vụ tại `/uploads/**`) |
| `SANDBOX_CORS_ORIGINS` | `http://localhost:5173` | Danh sách origin, phân cách bằng dấu phẩy |
| `SANDBOX_FRONTEND_URL` | `http://localhost:5173` | Dùng để tạo `checkout_url` |
| `SANDBOX_ENFORCE_OPENING_HOURS` | `true` | `false` cho phép đặt ngoài giờ mở cửa (tiện khi quay demo buổi tối) |
| `SANDBOX_PAYMENT_SIMULATION` | `true` | Bật hoặc tắt endpoint giả lập thanh toán |
| `SANDBOX_AUTO_ADVANCE` | `true` | Tự chuyển đơn đã thanh toán qua các bước pha chế, giao và hoàn tất |
| `SANDBOX_PROGRESS_STEP_SECONDS` | `30` | Số giây giữa mỗi bước tự chuyển |
| `SANDBOX_ROUTING_URL` | `https://router.project-osrm.org/route/v1/driving` | Base URL OSRM; backend nối thêm `/{lng1},{lat1};{lng2},{lat2}?overview=full&geometries=geojson` (hoặc truyền template chứa `{lng1},{lat1};{lng2},{lat2}`) |
| `SANDBOX_ROUTING_ENABLED` | `true` | `false` thì không gọi OSRM, luôn dùng dự phòng haversine x 1.3 (`route_source=FALLBACK`). Profile test đặt `false`. |
| `SANDBOX_ROUTING_TIMEOUT_MS` | `3000` | Timeout mỗi lần gọi OSRM; lỗi/quá chậm thì dùng dự phòng và tạm bỏ OSRM 30 giây |
| `SANDBOX_SCHEDULED_LEAD_MINUTES` | `10` | Thời gian pha: đơn hẹn giờ chỉ vào màn hình quán, được tự đẩy và nhận nhắc `SCHEDULED_REMINDER` từ `scheduled_at` trừ số phút này |
| `SANDBOX_PARTNER_WEBHOOK_URL` | rỗng | URL webhook của MiMi. Rỗng = không gọi ra ngoài, chỉ ghi log. Profile test luôn để rỗng |
| `SANDBOX_PARTNER_WEBHOOK_SECRET` | rỗng | Khóa ký `X-Signature = hex(HMAC-SHA256(body, secret))`. Rỗng thì không gắn header chữ ký |
| `SANDBOX_PARTNER_WEBHOOK_RETRIES` | `3` | Số lần thử lại sau lần gọi đầu thất bại (tổng 1 + 3 = 4 lần gọi) |
| `SANDBOX_PARTNER_WEBHOOK_RETRY_DELAY_MS` | `2000` | Khoảng cách giữa các lần thử lại |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | H2 in-memory | Kết nối database |

> `docker-compose.yml` ở thư mục gốc chưa chuyển tiếp các biến `SANDBOX_PARTNER_WEBHOOK_*` và `SANDBOX_SCHEDULED_LEAD_MINUTES` vào container `api`; thêm vào mục `environment` của `api` khi cần bật webhook.

### Đường đi thật (OSRM)

Backend gọi OSRM công khai (frontend không gọi), cache theo cặp tọa độ làm tròn 4 chữ số, TTL 24 giờ. Polyline tối đa 200 điểm, định dạng `[[lat,lng],...]`.

- Giỏ hàng giao hàng: `delivery.distance_km` (km đường đi), `duration_minutes`, `route_source` (`OSRM`|`FALLBACK`), `route`. Công thức phí giữ nguyên, dùng km đường đi.
- `GET /api/v1/beverage/stores?lat=&lng=`: `distance_km`, `duration_minutes`, `route_source`; chỉ 5 cửa hàng gần nhất theo haversine được hỏi OSRM, còn lại `FALLBACK`.
- `GET /api/v1/beverage/orders/{id}/tracking`: `route`, `eta_minutes` (theo phần route còn lại), `route_source`; `shipper_location` nội suy dọc route khi shipper chưa gửi vị trí thật. Route lưu theo đơn (bảng `delivery`, migration V4) nên tracking không gọi lại OSRM.
- Thu nhập shipper mỗi đơn dùng km đường đi.

Chạy test trên PostgreSQL (đã kiểm tra, 14/14 qua):

```powershell
docker compose exec -T postgres psql -U highlands -d highlands -c "CREATE DATABASE highlands_test"
$env:SPRING_DATASOURCE_URL="jdbc:postgresql://localhost:5432/highlands_test"; $env:SPRING_DATASOURCE_USERNAME="highlands"; $env:SPRING_DATASOURCE_PASSWORD="highlands-local"
mvn test
```

Nếu ổ C đầy, chuyển thư mục tạm sang ổ D trước khi chạy `mvn` hoặc `npm`:

```powershell
$env:TEMP="$PWD\.tmp"; $env:TMP=$env:TEMP; $env:npm_config_cache="$env:TEMP\npm-cache"; $env:JAVA_TOOL_OPTIONS="-Djava.io.tmpdir=$env:TEMP"
```

Các tham số khác (phí ship, bán kính giao, thời gian giữ payment) nằm trong `application.yml`, nhóm `sandbox.*`.

## Cấu trúc

```
catalog/   cửa hàng, danh mục, sản phẩm, size, nhóm tùy chọn; PricingService (giá), DeliveryService (phí ship),
           PromotionService (mã ưu đãi)
cart/      giỏ hàng, chỉ lưu lựa chọn, giá luôn được tính lại khi đọc
order/     đơn hàng (snapshot giá), state machine, job hết hạn và tự chuyển trạng thái
payment/   thanh toán giả lập dùng chung qua PaymentReferenceHandler
admin/     seed, reset, bật/tắt món và cửa hàng, đẩy trạng thái đơn
common/    lỗi RFC 7807, request tracing, idempotency helpers
```

## Quy tắc nghiệp vụ chính

- Giá chỉ tính ở backend. Giỏ hàng tính lại giá mỗi lần đọc. Đơn hàng lưu snapshot giá tại thời điểm đặt.
- Tùy chọn được kiểm tra theo từng sản phẩm. Ví dụ đồ nóng không có nhóm "Lượng đá", và topping trà không gắn được vào cà phê. Nhóm bắt buộc mà client không gửi sẽ tự lấy giá trị mặc định.
- Giao hàng cần địa chỉ có tọa độ và nằm trong bán kính 10 km. Phí ship là 15.000đ cho 3 km đầu, sau đó +5.000đ mỗi km.
- Mã ưu đãi giảm theo % trên tạm tính (không gồm phí ship), có ngưỡng tạm tính tối thiểu. Nếu giỏ tụt dưới ngưỡng sau khi áp mã, mã vẫn gắn nhưng `applied=false` và không giảm. Tổng = tạm tính − giảm giá + phí ship.
- `expected_total` khác tổng backend tính thì trả `409 PRICE_CHANGED`.
- Trạng thái đơn (`status`) và trạng thái thanh toán (`payment_status`) là hai trường riêng.
- Đơn chỉ chuyển sang `CONFIRMED`/`PAID` khi payment chuyển sang `SUCCESS`.
- Đơn chưa thanh toán sau 15 phút bị hủy và `payment_status` thành `EXPIRED`. Payment PENDING hết hạn sau 10 phút.
- Hủy đơn chỉ được làm ở `PENDING_PAYMENT` hoặc `CONFIRMED`. Hủy đơn đã trả tiền thì `payment_status` thành `REFUND_PENDING` (sandbox không giả lập hoàn tiền).
- Tạo đơn và tạo payment hỗ trợ header `Idempotency-Key`. Gửi lại cùng key và cùng nội dung sẽ nhận lại kết quả cũ (HTTP 200, `Idempotent-Replayed: true`). Cùng key nhưng khác nội dung thì nhận `422 IDEMPOTENCY_KEY_REUSED`.
- Mỗi giỏ hàng chỉ tạo được một đơn. Mỗi đơn chỉ có tối đa một payment PENDING.

Hướng dẫn tích hợp cho MiMi Agent: xem [`../docs/mimi-integration.md`](../docs/mimi-integration.md).

## API v2 (tài khoản, giao hàng, admin)

Hợp đồng đầy đủ: [`../docs/api-v2-contract.md`](../docs/api-v2-contract.md). Swagger UI có nút **Authorize** cho `bearerAuth` (token từ `/api/v1/auth/login`) và `adminKey`.

### Tài khoản seed (tạo lại mỗi lần khởi động và mỗi lần `POST /api/v1/admin/reset`)

| Vai trò | SĐT | Mật khẩu |
|---|---|---|
| ADMIN | 0900000001 | admin123 |
| SHIPPER (5 người, đang online) | 0900000101 ... 0900000105 | shipper123 |
| CUSTOMER (hạng Vàng, ~1.600 điểm, 3 địa chỉ, 6 đơn mẫu) | 0900000201 | user123 |
| CUSTOMER (ít đơn) | 0900000202, 0900000203 | user123 |
| STORE (10 quán, mỗi tài khoản gắn một cửa hàng theo id tăng dần; tạo lại khi reset) | 0900000301 ... 0900000310 | store123 |

Seed còn có 6 danh mục, 43 món (ảnh `/images/products/<id>.jpg`), 10 cửa hàng ở TP.HCM, 13 mã ưu đãi (đủ trạng thái ACTIVE / UPCOMING / EXPIRED / EXHAUSTED), 11 đơn mẫu (10 hoàn tất, 1 hủy) và 7 đánh giá. Id của danh mục, món và cửa hàng nằm trong `SeedService`.

### Cấu trúc thêm

```
auth/      đăng ký, đăng nhập, phiên Bearer (BCrypt, bảng auth_session, hết hạn 7 ngày), AuthInterceptor phân quyền theo tiền tố
           /api/v1/me -> CUSTOMER, /api/v1/shipper -> SHIPPER, /api/v1/store -> STORE (hoặc ADMIN kèm store_id), /api/v1/admin -> ADMIN hoặc X-Admin-Key
loyalty/   hạng thành viên và điểm (1 điểm / 1.000đ tiền hàng khi đơn COMPLETED)
me/        địa chỉ, ví voucher, lịch sử đơn của khách
delivery/  gán shipper gần nhất, việc của shipper, theo dõi vị trí (mô phỏng), thu nhập
review/    đánh giá đơn và shipper
settings/  bảng app_setting (phí ship, bán kính, thời hạn thanh toán, thu nhập shipper)
admin/     reset + seed, CRUD danh mục/món/nhóm tùy chọn/cửa hàng/khuyến mãi/shipper, dashboard, khách hàng, upload ảnh
```

### Quy tắc nghiệp vụ thêm

- Mọi chuyển trạng thái đơn đi qua `OrderLifecycle`, phát `OrderStatusChanged` (đồng bộ, cùng transaction) cho: tích điểm khi `COMPLETED`, hoàn điểm và hoàn `used_count` khi hủy, tăng `used_count` khi thanh toán thành công, gán shipper khi `READY_FOR_PICKUP`, đóng giao hàng khi đơn bị hủy.
- Đơn `DELIVERY`: `PREPARING -> READY_FOR_PICKUP` tự chạy theo `SANDBOX_PROGRESS_STEP_SECONDS`. Từ đó shipper (hoặc `POST /admin/orders/{id}/simulate-shipper`, hoặc `/advance`) hoàn tất. Hệ thống tự gán shipper online, đang rảnh, gần cửa hàng nhất (`auto_assigned=true`); không có ai thì `UNASSIGNED` và hiện trong `GET /shipper/jobs?scope=available`. Mỗi shipper tối đa 2 đơn cùng lúc.
- Voucher: lỗi `422` có `code` cụ thể (`PROMO_NOT_FOUND`, `PROMO_EXPIRED`, `PROMO_NOT_STARTED`, `PROMO_EXHAUSTED`, `PROMO_MIN_SUBTOTAL`, `PROMO_FIRST_ORDER_ONLY`, `PROMO_WRONG_FULFILLMENT`, `PROMO_TIER_REQUIRED`, `PROMO_USER_LIMIT`, `PROMO_NO_ELIGIBLE_ITEMS`). `delivery_fee_discount` (hạng Vàng -5% ship, Kim cương miễn ship từ 100.000đ) nằm trong `pricing`.
- Tracking: nếu shipper chưa gửi vị trí thật, backend mô phỏng chuyển động cửa hàng -> khách trong `min(eta, 4 x step)` giây.
- Upload: `POST /api/v1/admin/uploads` (multipart `file`): tối đa 2MB, kiểm tra magic bytes jpg/png/webp, tên file ngẫu nhiên, lưu vào `uploads/` (đổi bằng `SANDBOX_UPLOADS_DIR`), phục vụ tại `/uploads/**`. Ảnh tĩnh ở `src/main/resources/static/images` phục vụ tại `/images/**`.
- Xóa danh mục/món/nhóm tùy chọn/cửa hàng/mã/shipper đang được tham chiếu trả `409 IN_USE`.
- Vai trò STORE (màn hình quán `/quan/`): migration V5 thêm `app_user.store_id` và bảng `store_duty` (`on_duty`, `last_seen_at`). Đăng nhập STORE bật trực, đăng xuất tắt trực; không gọi `/api/v1/store/*` quá 5 phút cũng coi là tắt. Job tự động (`SANDBOX_AUTO_ADVANCE`) BỎ QUA `CONFIRMED -> PREPARING` và `PREPARING -> READY_FOR_PICKUP` của quán đang trực (quán tự bấm), các bước khác giữ nguyên nên demo chỉ dùng timer vẫn chạy khi quán tắt trực. `READY_FOR_PICKUP` vẫn tự gán shipper gần nhất.
- Endpoint quán (Bearer STORE; ADMIN gọi kèm `?store_id=`): `GET /store/me`, `POST /store/me/duty {on_duty}`, `GET /store/orders?scope=new|preparing|ready|history`, `POST /store/orders/{id}/accept|ready`, `POST /store/orders/{id}/reject {reason}` (hủy + `REFUND_PENDING`), `PATCH /store/products/{id} {available}` (món dùng chung mọi cửa hàng). Lỗi: `ORDER_NOT_IN_THIS_STORE` 403, `ORDER_INVALID_STATE` 409, `STORE_NOT_ON_DUTY` 409, `FORBIDDEN_ROLE` 403. Admin: `GET/POST/PATCH/DELETE /admin/store-accounts[/{id}]`, `GET /admin/orders?store_id=` (mỗi đơn có `store.id`, `store.name`).

### Phần MiMi cần (mục 11 của hợp đồng)

MiMi làm AI và hội thoại; backend chỉ cung cấp dữ liệu và API (không có AI, LLM hay chat endpoint). Migration `V6__mimi_section11.sql` thêm cột `scheduled_at`, `points_to_use` / `points_discount` và bảng `notification`, `webhook_delivery`.

| Endpoint | Ghi chú |
|---|---|
| `GET /beverage/carts/{id}/promotions` | `best`, `usable[]`, `upsell[]` (`add_more`, `discount_if_reached`). Bearer tùy chọn |
| `GET /beverage/products/trending?store_id=&limit=` | Bán chạy 30 ngày (đơn đã trả tiền, không hủy), kèm `sold_count` |
| `GET /me/suggestions` | `reorder[]` (5 đơn gần nhất) và `favorites[]` |
| `POST /beverage/carts/from-order` | Dựng giỏ từ đơn cũ; món bỏ qua nằm trong `issues[]` (`ITEM_SKIPPED`) |
| `GET /beverage/stores?q=&city=&district=&fulfillment_type=&open_now=` | Lọc cửa hàng (không dấu); `GET /beverage/store-areas` |
| `GET /me/recent-locations?limit=` | Địa điểm giao gần đây, bỏ trùng địa chỉ |
| `PATCH /beverage/carts/{id}` `scheduled_at` | Đặt trước: sau 15 phút, tối đa 7 ngày, trong giờ mở cửa, làm tròn lên 5 phút; `""` = bỏ hẹn. `POST /orders` cũng nhận `scheduled_at`. Lỗi `SCHEDULED_TOO_SOON/TOO_FAR/STORE_CLOSED` |
| `GET /store/orders?scope=scheduled` | Đơn hẹn giờ sắp tới; đơn hẹn giờ chưa đến lúc không vào `scope=new` và không bị tự đẩy |
| `PATCH /beverage/carts/{id}` `points_to_use` | 1 điểm = 1đ, bội số 100, tối đa 50% tạm tính. `pricing.points_discount`, `points_available`. Lỗi `NOT_ENOUGH_POINTS`, `POINTS_LIMIT_EXCEEDED`, `POINTS_REQUIRE_LOGIN` (và `INVALID_POINTS_AMOUNT`) |
| `GET /me/notifications`, `POST /me/notifications/{id}/read`, `POST /me/notifications/read-all` | Feed thông báo theo trạng thái đơn |
| `GET /admin/webhook-deliveries?limit=` | Nhật ký webhook gửi ra MiMi |

Điểm: trừ khi tạo đơn (`loyalty_txn.reason = REDEEM`), hoàn một lần khi đơn bị hủy, hết hạn thanh toán, quán từ chối hoặc giao thất bại (`REDEEM_REVERT`). Hạng thành viên tính trên điểm tích lũy (không tính REDEEM / REDEEM_REVERT). Mã đơn mới dạng `ddMMyy-XXXNNNN` (ví dụ `291126-UAS1239`; đơn mẫu là `ddMMyy-DEM000N`). `note` của đơn tối đa 255 ký tự.

Webhook: mỗi sự kiện đơn (`PAYMENT_SUCCESS`, `PAYMENT_FAILED`, `ORDER_PREPARING`, `ORDER_READY`, `SHIPPER_ASSIGNED`, `ORDER_DELIVERING`, `ORDER_COMPLETED`, `ORDER_CANCELLED`, `SCHEDULED_REMINDER`) sinh một thông báo (nếu đơn có tài khoản) và một `POST` tới `SANDBOX_PARTNER_WEBHOOK_URL` với body `{event, order_id, order_code, status, payment_status, occurred_at, data{}}` và header `X-Signature`. Gửi sau khi commit, trên luồng riêng, thử lại 3 lần cách nhau 2 giây, mỗi lần gọi cập nhật bảng `webhook_delivery`. Test dùng server HTTP giả trên 127.0.0.1, không gọi ra internet.

Sau khi nâng cấp từ bản cũ trên một database đã có dữ liệu (PostgreSQL dùng chung), chạy `POST /api/v1/admin/reset` một lần để nạp tài khoản và dữ liệu mới.

Test: `mvn test` chạy 52 integration test (14 luồng đặt hàng + 10 API v2 + 5 routing + 9 vai trò STORE + 11 mục 11 MiMi: gợi ý ưu đãi, đặt lại, tìm cửa hàng, địa điểm gần đây, đặt trước giờ, dùng điểm, mã đơn, thông báo + 3 webhook với server giả: chữ ký, thử lại, nhật ký). Không test nào gọi ra internet.
