
# API v2 contract (Bamboo Bean Sandbox, bản đầy đủ)

Nguồn sự thật duy nhất cho backend và 3 frontend. API hiện có (`/api/v1/beverage/*`, `/api/v1/payments`, `/api/v1/sandbox/*`) **giữ nguyên và tương thích ngược**; chỉ **thêm** field mới. JSON dùng `snake_case`, tiền là số nguyên VND, thời gian ISO-8601 UTC. Lỗi theo RFC 7807 kèm `code` như hiện tại.

## 0. Kiến trúc

| App | Thư mục | Cổng dev | Vai trò |
|---|---|---|---|
| Backend Spring Boot | `backend/` | 8080 | API duy nhất, phục vụ ảnh tại `/images/**` và `/uploads/**` |
| Web (3 khu vực) | `frontend/` | 5173 | `/` khách, `/admin/` quản trị, `/shipper/` người giao hàng, `/dang-nhap` đăng nhập chung |

> Ban đầu đặc tả này tách admin và shipper thành hai app riêng (`admin-web/` cổng 5174, `shipper-web/` cổng 5175). Hai thư mục đó đã bị gộp vào `frontend/` (`src/admin`, `src/shipper`) và xóa. Phân quyền theo vai trò của tài khoản sau khi đăng nhập.

`frontend/` là một app Vite + React + TypeScript với ba entry HTML, proxy `/api`, `/images`, `/uploads` về `http://localhost:8080`. Mỗi khu vực chỉ import CSS của mình. Bản đồ dùng **Leaflet + OpenStreetMap** (không cần key). Tìm địa chỉ dùng Nominatim phía frontend (debounce, có địa chỉ mẫu dự phòng).

## 1. Xác thực

Token ngẫu nhiên lưu trong bảng `auth_session` (hết hạn 7 ngày), gửi bằng `Authorization: Bearer <token>`. Mật khẩu băm BCrypt. Vai trò: `CUSTOMER`, `ADMIN`, `SHIPPER`. Khách vẫn đặt được không cần đăng nhập (`X-Session-Id` như cũ); nếu có Bearer thì đơn gắn với `user_id`. Header cũ `X-Admin-Key` vẫn dùng được cho `/api/v1/admin/*` (test cũ không vỡ).

```
POST /api/v1/auth/register  {name, phone, password, email?}        -> AuthResponse   (chỉ tạo CUSTOMER)
POST /api/v1/auth/login     {phone, password}                      -> AuthResponse
POST /api/v1/auth/logout                                           -> 204
GET  /api/v1/auth/me                                               -> User
AuthResponse = { token, expires_at, user: User }
User = { id, name, phone, email, role, avatar_url, created_at }
```

Tài khoản seed (reset demo tạo lại):

| Vai trò | SĐT | Mật khẩu |
|---|---|---|
| ADMIN | 0900000001 | admin123 |
| SHIPPER | 0900000101 … 0900000105 | shipper123 |
| CUSTOMER | 0900000201 | user123 |

Quy tắc phân quyền: sai vai trò → 403 `FORBIDDEN_ROLE`; thiếu/hết hạn token → 401 `UNAUTHENTICATED`.

## 2. Khách hàng (cần Bearer CUSTOMER, trừ khi ghi chú)

```
GET    /api/v1/me/addresses                       -> Address[]
POST   /api/v1/me/addresses   {label, address_line, latitude, longitude, receiver_name?, receiver_phone?, note?, is_default?}
PATCH  /api/v1/me/addresses/{id}
DELETE /api/v1/me/addresses/{id}
Address = {id, label, address_line, latitude, longitude, receiver_name, receiver_phone, note, is_default}

GET    /api/v1/me/loyalty   -> {points, tier, tier_label, next_tier, points_to_next, history:[{id, delta, reason, order_code, created_at}]}
GET    /api/v1/me/vouchers  -> Voucher[]          # ví voucher: các mã đang áp dụng được cho user
GET    /api/v1/me/orders    -> Order[]            # đơn của user (mới nhất trước)
POST   /api/v1/beverage/orders/{id}/review {stars 1-5, comment?, shipper_stars?, shipper_comment?}  -> Review   # chỉ đơn COMPLETED của chính mình, 1 lần
GET    /api/v1/beverage/orders/{id}/tracking  -> Tracking          # công khai theo id (như GET order)
GET    /api/v1/beverage/reviews?product_id=   -> Review[]          # công khai
```

Hạng thành viên (điểm tích lũy trọn đời): `MEMBER` 0, `SILVER` 500, `GOLD` 1500, `DIAMOND` 4000. Tích 1 điểm / 1.000đ tiền hàng (trước ship) khi đơn `COMPLETED`; hoàn lại khi đơn bị hủy sau khi đã tích. Hạng GOLD giảm 5% phí ship, DIAMOND miễn phí ship đơn từ 100.000đ (cộng vào `PricingService`, hiện ở `delivery_fee_discount` của giỏ).

`Review = {id, order_id, order_code, user_name, stars, comment, shipper_stars, shipper_comment, created_at}`

## 3. Khuyến mãi và voucher (mở rộng bảng `promotion`)

Thêm cột: `type` (`PERCENT` | `FIXED` | `FREE_SHIP`), `discount_amount` (cho FIXED, và là số giảm tối đa phí ship cho FREE_SHIP), `valid_from`, `valid_to`, `usage_limit` (tổng), `per_user_limit`, `used_count`, `first_order_only`, `fulfillment_type` (null = cả hai | `PICKUP` | `DELIVERY`), `category_id` (null = toàn menu; có = chỉ tính trên các món thuộc danh mục), `min_tier` (null hoặc `SILVER`/`GOLD`/`DIAMOND`), `image_url`.

`Promotion` công khai (`GET /api/v1/beverage/promotions`) thêm các field trên + `status` (`ACTIVE|UPCOMING|EXPIRED|EXHAUSTED`) + `condition_text` (một câu mô tả điều kiện). Áp mã vào giỏ kiểm tra tất cả điều kiện, lỗi trả `code` cụ thể: `PROMO_NOT_FOUND`, `PROMO_EXPIRED`, `PROMO_NOT_STARTED`, `PROMO_EXHAUSTED`, `PROMO_MIN_SUBTOTAL`, `PROMO_FIRST_ORDER_ONLY`, `PROMO_WRONG_FULFILLMENT`, `PROMO_TIER_REQUIRED`, `PROMO_USER_LIMIT`, `PROMO_NO_ELIGIBLE_ITEMS`. `used_count` tăng khi đơn thanh toán thành công, giảm khi hoàn.

Seed tối thiểu 9 mã: 4 mã `BBSANDBOX5/10/15/20` cũ giữ nguyên, thêm `FREESHIP` (FREE_SHIP, đơn giao), `GIAM20K` (FIXED 20.000, đơn từ 99.000), `NEWUSER` (first_order_only, 30%, tối đa 40.000), `TRAME` (PERCENT 15% chỉ danh mục Trà), `GOLDONLY` (min_tier GOLD, 10%), `HAPPYHOUR` (giảm theo khung giờ do `valid_from/valid_to` + giờ trong ngày nếu cần, tùy backend, tối thiểu có 1 mã UPCOMING và 1 mã EXPIRED để demo trạng thái).

`Voucher = Promotion + {usable: boolean, unusable_reason: string|null}`.

## 4. Giao hàng và shipper

Trạng thái đơn (`OrderStatus`) giữ nguyên các giá trị cũ. Thêm **delivery** cho đơn `DELIVERY`:

```
DeliveryStatus = UNASSIGNED | ASSIGNED | PICKED_UP | DELIVERED | FAILED
Order.delivery = null (đơn PICKUP) | {
  status, shipper: Shipper|null, assigned_at, picked_up_at, delivered_at,
  distance_km, eta_minutes, shipping_fee, failure_reason,
  pickup: {store_id, store_name, latitude, longitude},
  dropoff: {address_line, latitude, longitude, receiver_name, receiver_phone, note}
}
Shipper = {id, name, phone, avatar_url, vehicle_type, plate_number, rating, latitude, longitude, online}
Tracking = {order_id, order_code, status, delivery, shipper_location: {latitude, longitude, updated_at}|null, path: [{latitude, longitude, at}], events: [{status, label, at}]}
```

Luồng: đơn giao hàng khi chuyển `READY_FOR_PICKUP` thì hệ thống **tự gán** shipper online, rảnh và gần cửa hàng nhất (`delivery.status=ASSIGNED`, ghi chú `auto_assigned=true`); nếu không có ai thì `UNASSIGNED` và hiện ở danh sách "việc chờ nhận" cho shipper tự nhận, admin cũng gán tay được. Shipper bấm "Đã lấy hàng" → `PICKED_UP` và đơn sang `DELIVERING`; "Đã giao" → `DELIVERED` và đơn `COMPLETED` (tích điểm); "Giao thất bại" (kèm lý do) → `FAILED`, đơn `CANCELLED` kèm cờ cần hoàn tiền. Mỗi shipper tối đa 2 đơn đang giao cùng lúc. Chế độ demo (`SANDBOX_PROGRESS_STEP_SECONDS`) vẫn tự đẩy đơn đến `READY_FOR_PICKUP`; sau đó shipper thật (hoặc nút "mô phỏng shipper" của admin) hoàn tất. Khi shipper `PICKED_UP`, backend mô phỏng vị trí dọc đường thẳng từ cửa hàng đến khách theo thời gian (mỗi lần gọi tracking nội suy theo `eta_minutes` đã rút ngắn bằng `SANDBOX_PROGRESS_STEP_SECONDS`) khi shipper chưa gửi vị trí thật; nếu shipper gửi vị trí thì dùng vị trí thật.

```
# Shipper (Bearer SHIPPER)
GET   /api/v1/shipper/me                    -> {shipper, today:{delivered, earnings, distance_km}, active_jobs: Job[]}
PATCH /api/v1/shipper/me/status   {online}  -> Shipper
POST  /api/v1/shipper/me/location {latitude, longitude} -> 204
GET   /api/v1/shipper/jobs?scope=available|active|history   -> Job[]
POST  /api/v1/shipper/jobs/{orderId}/accept  -> Job          # chỉ job UNASSIGNED; kiểm tra tối đa 2 job
POST  /api/v1/shipper/jobs/{orderId}/pickup  -> Job
POST  /api/v1/shipper/jobs/{orderId}/deliver {cod_collected?} -> Job
POST  /api/v1/shipper/jobs/{orderId}/fail    {reason}        -> Job
GET   /api/v1/shipper/earnings?from=&to=  -> {total, jobs, per_day:[{date, jobs, earnings}], per_job:[{order_code, delivered_at, fee, distance_km}]}
Job = {order_id, order_code, status, order_status, items_summary, total, payment_status, delivery (như trên), customer:{name, phone}, shipper_fee, created_at}
```

Thu nhập shipper mỗi đơn: `15.000 + 3.000 × km` (làm tròn 500đ). Phí giao cho khách giữ công thức hiện có (15.000đ cho 3 km đầu, +5.000đ/km, bán kính tối đa 10 km).

## 5. Admin (Bearer ADMIN hoặc `X-Admin-Key`)

Tất cả dưới `/api/v1/admin`. Endpoint cũ giữ nguyên (`reset`, `orders`, `orders/{id}/advance`, `products/{id}` PATCH, `stores/{id}` PATCH).

```
GET  /dashboard?from=&to=      -> {kpis:{revenue, orders, aov, completed, cancelled, new_customers, active_shippers},
                                   revenue_per_day:[{date, revenue, orders}], orders_by_status:{...}, orders_by_hour:[{hour, orders}],
                                   top_products:[{product_id, name, quantity, revenue}], revenue_by_store:[{store_id, name, revenue}],
                                   revenue_by_category:[{category_id, name, revenue}], promo_usage:[{code, used, discount_total}]}
GET  /orders?status=&store_id=&fulfillment_type=&q=&from=&to=&page=&size=  -> {items: Order[], total, page, size}
GET  /orders/{id}              -> Order (kèm status_history[], payment, delivery)
POST /orders/{id}/cancel {reason}  -> Order
POST /orders/{id}/assign-shipper {shipper_id} -> Order
POST /orders/{id}/simulate-shipper {action: pickup|deliver}  -> Order   # demo: thay shipper

GET/POST/PATCH/DELETE /categories[/{id}]   {id, name, sort_order, image_url, active}
GET/POST/PATCH/DELETE /products[/{id}]     {id, name, description, category_id, base_price, image_url, available, featured, sizes:[{code, label, extra_price}], option_group_ids:[...]}
GET/POST/PATCH/DELETE /option-groups[/{id}] {id, name, required, min_select, max_select, items:[{id, name, extra_price, available}]}
GET/POST/PATCH/DELETE /stores[/{id}]       {id, name, address_line, latitude, longitude, phone, status, supports_pickup, supports_delivery, hours:[{day_of_week, open, close}]}
GET/POST/PATCH/DELETE /promotions[/{code}] (đủ field mục 3)
GET/POST/PATCH/DELETE /shippers[/{id}]     {id, name, phone, password?(chỉ khi tạo/đổi), vehicle_type, plate_number, active, online, latitude, longitude, rating, jobs_today, jobs_total}
GET  /customers?q=&page=&size= -> {items:[{id, name, phone, email, tier, points, orders, total_spent, created_at}], total, page, size}
GET  /customers/{id}           -> chi tiết + đơn gần đây + địa chỉ
GET  /reviews?stars=&page=     -> {items: Review[], total}
GET  /settings   /  PUT /settings   {delivery_base_fee, delivery_base_km, delivery_extra_fee_per_km, delivery_max_km, payment_expiry_minutes, shipper_base_pay, shipper_pay_per_km}
POST /uploads (multipart `file`, ≤2MB, jpg/png/webp, kiểm tra magic bytes) -> {url}   # lưu vào `backend/uploads/`, phục vụ ở /uploads/**
```

Xóa danh mục/món/cửa hàng/mã đang được tham chiếu → `409 IN_USE` (khuyên chuyển sang `active=false`). Cấu hình giao hàng đọc từ bảng `app_setting` thay cho hằng số.

## 6. Ảnh

Ảnh **thật** (ảnh chụp đồ uống/bánh/quán cà phê, không dùng logo, bảng hiệu hay bao bì của thương hiệu thật), tải về một lần và lưu trong `backend/src/main/resources/static/images/` với cấu trúc:

```
images/products/<product_id>.jpg    (mỗi món một ảnh riêng, 800x800 vuông, <150KB)
images/categories/<category_id>.jpg (600x400)
images/stores/<store_id>.jpg        (800x500)
images/banners/<name>.jpg           (1600x600, hero và banner khuyến mãi)
images/avatars/<name>.jpg           (shipper và khách mẫu, 200x200)
images/CREDITS.md                   (nguồn từng ảnh)
```

Trường `image_url` trong API là đường dẫn tương đối (`/images/products/xxx.jpg` hoặc `/uploads/xxx.jpg`). Frontend nào cũng hiển thị trực tiếp (proxy dev, Nginx prod).

## 7. Phạm vi đã triển khai

- **Backend**: mục 1–5, migration Flyway V3+ (không sửa V1/V2), seed, test tích hợp (đăng nhập, phân quyền, voucher, giao hàng đến COMPLETED, review, dashboard, admin CRUD), Swagger.
- **Khu vực khách** (`frontend/src`): đăng nhập/đăng ký, sổ địa chỉ + chọn trên bản đồ, ví voucher và trang khuyến mãi, hạng thành viên, theo dõi shipper trên bản đồ, đánh giá món và shipper, lịch sử đơn, đặt lại đơn cũ.
- **Khu vực admin** (`frontend/src/admin`): mục 5 đầy đủ.
- **Khu vực shipper** (`frontend/src/shipper`): mục 4 phía shipper, mobile-first.

## 8. Ghi chú triển khai backend (khác biệt so với đặc tả)

- `GET /api/v1/admin/orders` trả `{items, total, page, size}` (không còn mảng trần). `page` bắt đầu từ 1.
- Đơn giao hàng: bước `PREPARING` kế tiếp là `READY_FOR_PICKUP`, **không** còn tự sang `DELIVERING`. `POST /admin/orders/{id}/advance` ở `READY_FOR_PICKUP`/`DELIVERING` sẽ mô phỏng shipper (lấy hàng/giao).
- Mã lỗi tối thiểu `PROMO_MIN_NOT_MET` đổi thành `PROMO_MIN_SUBTOTAL`. `pricing` có thêm `delivery_fee_discount`; `discount` gồm cả phần giảm phí ship của mã `FREE_SHIP`; `total = subtotal + delivery_fee - delivery_fee_discount - discount`. `shipping_fee` trong `delivery` là phí khách phải trả sau giảm theo hạng.
- Giỏ hàng: `delivery_address` nhận thêm `receiver_name`, `receiver_phone`. Order có thêm `user_id`, `delivery`, `review`, `payment` (bản sao `latest_payment`). Gửi Bearer khi tạo giỏ / áp mã / tạo đơn để gắn đơn với user (điều kiện hạng, đơn đầu tiên, giới hạn mỗi người).
- Promotion có thêm `daily_from`, `daily_to` (khung giờ hằng ngày, múi giờ Asia/Ho_Chi_Minh; ngoài khung trả `PROMO_NOT_STARTED`), `active`, `sort_order`. Danh sách công khai gồm cả mã UPCOMING/EXPIRED/EXHAUSTED. `GET /me/vouchers` nhận thêm `cart_id` để kiểm tra theo giỏ; trả Voucher = Promotion + {usable, unusable_reason} (phẳng) như đặc tả.
- Admin store: `hours` luôn trả 7 phần tử cùng giờ mở/đóng; khi ghi chỉ lấy phần tử đầu (giờ chung cả tuần). Cửa hàng Hà Nội trong seed cũ đã bỏ, thay bằng 10 cửa hàng TP.HCM.
- Số lượng seed thay đổi: 6 danh mục, 43 món, 10 cửa hàng, 13 mã. Test cũ được cập nhật con số tương ứng (và sau reset còn 11 đơn mẫu thay vì 0).
- Shipper: `PATCH /shipper/me/status {online:false}` bị từ chối `409 SHIPPER_HAS_ACTIVE_JOBS` khi còn đơn. Lỗi nhận đơn: `SHIPPER_OFFLINE`, `MAX_ACTIVE_JOBS`, `JOB_NOT_AVAILABLE`; thao tác sai trạng thái: `JOB_INVALID_STATE`. Review: `NOT_ORDER_OWNER`, `ORDER_NOT_COMPLETED`, `ALREADY_REVIEWED`. Upload: `FILE_TOO_LARGE` (413), `UNSUPPORTED_IMAGE_TYPE` (415).
- Admin `GET /customers/{id}` trả `{user, loyalty, addresses, recent_orders}`.

### 8.1 Khu vực admin (`frontend/src/admin`) đã thích ứng

- Mọi danh sách phân trang (`/admin/orders`, `/admin/customers`, `/admin/reviews`) gửi `page` bắt đầu từ 1 và đọc `{items, total}`; danh mục/món/nhóm tùy chọn/cửa hàng/mã/shipper là mảng trần.
- Form cửa hàng chỉ còn một khung giờ chung cả tuần (gửi 7 phần tử giống nhau), khớp việc backend chỉ đọc `hours[0]`.
- Form khuyến mãi có `daily_from`/`daily_to` (HH:mm).
- Chi tiết khách đọc `{user, loyalty, addresses, recent_orders}`; `total_spent` không có trong chi tiết nên tính từ các đơn `COMPLETED` gần đây.
- Đã gặp lúc tích hợp: bản jar chạy trước khi có ảnh nên `/images/**` trả 404; đã hết sau khi backend build lại.
- E2E của các app dùng chung một backend: `POST /admin/reset` (bộ e2e web khách gọi) xóa cả phiên đăng nhập lẫn dữ liệu, nên không chạy song song các bộ e2e; chạy song song sẽ gặp 401 và `409 CONCURRENT_MODIFICATION` giả.

## 9. Đường đi thật (OSRM) và chọn cửa hàng gần nhất

Mục tiêu: giống app đặt đồ uống thật. Khoảng cách và thời gian lấy theo **đường phố thật**, không phải đường chim bay. Đường đi vẽ đúng trên bản đồ.

### 9.1 Nguồn dữ liệu

- **OSRM công khai**: `https://router.project-osrm.org/route/v1/driving/{lng1},{lat1};{lng2},{lat2}?overview=full&geometries=geojson`. Miễn phí, không cần khóa, có giới hạn tần suất.
- Backend gọi OSRM, **không** để frontend gọi. Có cache theo cặp tọa độ làm tròn 4 chữ số, TTL 24 giờ, và **dự phòng haversine × 1.3** khi OSRM lỗi hoặc quá chậm (timeout 3 giây).
- Cấu hình: `SANDBOX_ROUTING_URL` (mặc định URL trên), `SANDBOX_ROUTING_ENABLED` (mặc định true), `SANDBOX_ROUTING_TIMEOUT_MS` (3000).

### 9.2 Field mới

```
# Quote giao hàng trong giỏ (cart.delivery)
delivery.distance_km        # km theo đường đi thật (hoặc dự phòng)
delivery.duration_minutes   # thời gian xe máy theo OSRM
delivery.route_source       # OSRM | FALLBACK
delivery.route              # [[lat,lng], ...] đường đi, tối đa 200 điểm

# Cửa hàng (GET /beverage/stores?lat=&lng=)
store.distance_km           # đã có, nay là đường đi thật khi gửi lat/lng
store.duration_minutes      # mới
store.route_source          # mới

# Theo dõi đơn (GET /beverage/orders/{id}/tracking)
tracking.route              # [[lat,lng], ...] đường từ quán tới khách
tracking.shipper_location   # vị trí nội suy DỌC THEO route, không phải đường thẳng
tracking.eta_minutes        # còn lại, tính theo phần route chưa đi
```

Phí giao hàng vẫn theo công thức cũ nhưng dùng `distance_km` đường thật. Thu nhập shipper cũng vậy.

Khi gọi `GET /beverage/stores?lat=&lng=`: chỉ xin OSRM cho **5 cửa hàng gần nhất theo haversine**, các cửa hàng còn lại giữ `route_source=FALLBACK`. Tránh gọi 10 lần mỗi lần mở trang.

### 9.3 Giao diện cần có

- **Giỏ hàng, tự đến lấy**: danh sách cửa hàng sắp theo gần nhất, mỗi dòng có km, phút đi và trạng thái mở cửa; nút "Dùng vị trí của tôi"; bản đồ nhỏ; chọn là đổi cửa hàng của giỏ.
- **Giỏ hàng, giao hàng**: sau khi chọn địa chỉ, hiện bản đồ có đường đi thật từ quán tới địa chỉ, km, phút và phí.
- **Thanh chọn cửa hàng trên đầu**: sắp theo gần nhất khi đã biết vị trí, hiện km bên cạnh tên.
- **Theo dõi đơn**: shipper chạy dọc đường phố thật, không bay thẳng.
- **Admin, bản đồ giao hàng**: đường đi của đơn đang giao vẽ theo route thật.
- Vị trí người dùng xin một lần qua `navigator.geolocation`, lưu lại trong `localStorage`, và luôn có đường dự phòng là danh sách địa chỉ mẫu.

## 10. Màn hình cho quán (vai trò STORE)

Mục tiêu: quán nhận được đơn, có tiếng kêu, và người pha tự bấm từng bước. Không để đồng hồ tự đẩy đơn khi quán đang trực.

### 10.1 Vai trò và tài khoản

- Thêm `STORE` vào `Role`. Bảng `app_user` thêm cột `store_id` (chỉ STORE mới có). Migration mới V5+, không sửa V1–V4.
- Seed 10 tài khoản quán: `0900000301` … `0900000310`, mật khẩu `store123`, mỗi tài khoản gắn một cửa hàng theo thứ tự seed. Reset dữ liệu thì tạo lại.
- Sau đăng nhập, STORE chuyển tới `/quan/`. Vai trò khác mở `/quan/` thì thấy trang 403.

### 10.2 Luồng trạng thái đơn

Trạng thái không thêm mới. Phần quán làm là hai bước giữa:

```
PENDING_PAYMENT -> (trả tiền) -> CONFIRMED -> [quán bấm Nhận đơn] -> PREPARING
  -> [quán bấm Pha xong] -> READY_FOR_PICKUP -> (shipper, như mục 4) -> COMPLETED
                         \-> [quán bấm Từ chối] -> CANCELLED (+ cần hoàn tiền)
```

`READY_FOR_PICKUP` vẫn tự gán shipper gần nhất như mục 4.

### 10.3 Trực quán và tự đẩy đơn

- `on_duty` lưu theo cửa hàng. Đăng nhập STORE thì bật, đăng xuất thì tắt. Không gọi API quá 5 phút cũng coi là tắt.
- Job tự đẩy (`SANDBOX_AUTO_ADVANCE`) **bỏ qua** hai bước `CONFIRMED → PREPARING` và `PREPARING → READY_FOR_PICKUP` của cửa hàng đang trực. Các bước khác giữ nguyên, nên demo không cần người vẫn chạy được.

### 10.4 Endpoint (Bearer STORE; ADMIN gọi được kèm `?store_id=` để kiểm tra)

```
GET   /api/v1/store/me          -> {user, store, on_duty, today:{new_orders, preparing, ready, completed, revenue}}
POST  /api/v1/store/me/duty     {on_duty}            -> như trên
GET   /api/v1/store/orders?scope=new|preparing|ready|history   -> Order[]  (mới nhất trước)
POST  /api/v1/store/orders/{id}/accept               -> Order   # CONFIRMED -> PREPARING
POST  /api/v1/store/orders/{id}/ready                -> Order   # PREPARING -> READY_FOR_PICKUP
POST  /api/v1/store/orders/{id}/reject  {reason}     -> Order   # -> CANCELLED
PATCH /api/v1/store/products/{productId}  {available} -> ProductSummary   # báo hết món
```

Lỗi: `ORDER_NOT_IN_THIS_STORE` (403), `ORDER_INVALID_STATE` (409), `STORE_NOT_ON_DUTY` (409 khi bấm lúc đã tắt trực), `FORBIDDEN_ROLE` (403).

Ghi chú đơn giản hóa: món dùng chung cho mọi cửa hàng, nên quán báo hết món là tắt món ở tất cả cửa hàng. Đặc tả gốc không có món theo từng cửa hàng.

### 10.5 Admin thêm

- `GET/POST/PATCH/DELETE /api/v1/admin/store-accounts[/{id}]`: danh sách tài khoản quán (kèm cửa hàng, `on_duty`, lần gọi cuối), tạo, đổi mật khẩu, bật/tắt.
- Trang đơn của admin thêm bộ lọc theo cửa hàng và cột cửa hàng.

### 10.6 Giao diện `/quan/` (entry Vite thứ tư)

- Dành cho máy tính bảng nằm ngang, nút to, chữ lớn, dùng được bằng ngón tay. Vẫn mở được trên điện thoại và máy tính.
- Ba cột: **Đơn mới**, **Đang pha**, **Chờ lấy**. Mỗi thẻ đơn hiện mã đơn, giờ đặt, danh sách món kèm tùy chọn và ghi chú, hình thức (tự lấy / giao), tên khách, tổng tiền, và đồng hồ đếm từ lúc đặt.
- Nút trên thẻ: "Nhận đơn", "Pha xong", "Từ chối" (chọn lý do: hết món, quá tải, sắp đóng cửa, lý do khác).
- Có tiếng kêu và rung khi xuất hiện đơn mới, nút tắt tiếng, và nhãn "Đang trực / Nghỉ".
- Đầu trang: tên quán, số đơn hôm nay, doanh thu hôm nay, nút đăng xuất.
- Hỏi đơn mới mỗi 4 giây. Mất mạng thì hiện nhãn đỏ chứ không xóa đơn đang hiện.

### 10.7 Ghi chú triển khai backend (khác biệt / bổ sung so với đặc tả)

- Migration `V5__store_role.sql`: cột `app_user.store_id` và bảng `store_duty(store_id, on_duty, last_seen_at, updated_at)`. `User` (login, `/auth/me`) có thêm `store_id` (null với vai trò khác).
- Seed: tài khoản `0900000301..310` gắn 10 cửa hàng theo id tăng dần (`StoreRepository.findAllByOrderByIdAsc`). Một DB cũ đã có dữ liệu phải gọi `POST /admin/reset` một lần để có tài khoản quán (seed chỉ chạy khi DB trống).
- Trực hiệu lực = `on_duty` bật và có gọi `/api/v1/store/*` trong 5 phút. Mỗi lần STORE gọi API là một nhịp; nếu cờ còn bật thì gọi lại sau khi quá hạn bật trực trở lại. `POST /store/me/duty` trả cùng dạng `GET /store/me`.
- `GET /store/me` trả thêm `last_seen_at` và `today.orders`. `today.revenue` và `today.orders` tính đơn tạo hôm nay đã thanh toán, chưa hủy (CONFIRMED, PREPARING, READY_FOR_PICKUP, DELIVERING, COMPLETED); `today.completed` là đơn COMPLETED hôm nay.
- `scope=history` gồm DELIVERING, COMPLETED, CANCELLED; tối đa 100 đơn mỗi lần.
- `reject` chỉ cho CONFIRMED hoặc PREPARING, body `{reason}` bắt buộc (400 nếu thiếu); đơn đã trả tiền thành `payment_status=REFUND_PENDING`.
- Thứ tự kiểm tra: đơn tồn tại (404) -> thuộc quán (403 `ORDER_NOT_IN_THIS_STORE`) -> quán đang trực (409 `STORE_NOT_ON_DUTY`) -> trạng thái (409 `ORDER_INVALID_STATE`). ADMIN gọi kèm `?store_id=` được bỏ qua kiểm tra trực và không tạo nhịp trực.
- Admin: `GET/POST/PATCH/DELETE /admin/store-accounts[/{id}]` (PATCH nhận `name, phone, password, store_id, active, on_duty`); xóa cửa hàng còn tài khoản quán trả `409 IN_USE`.
- `GET /admin/orders?store_id=` đã hoạt động; mỗi đơn có `store.id` và `store.name`.
## 11. Những gì MiMi cần từ phía ta (theo luồng MoMo thật)

MiMi làm phần AI và giao diện hội thoại. Phía ta **chỉ cung cấp dữ liệu và API**, không làm AI. Mục này liệt kê các chỗ còn thiếu so với luồng đặt đồ uống thật trên MoMo.

### 11.1 Gợi ý ưu đãi cho giỏ (MiMi cần để nói "có ưu đãi 20% tối đa 20K, thêm món để đạt mốc 30K/45K")

```
GET /api/v1/beverage/carts/{cartId}/promotions   -> {
  best: {code, title, discount, condition_text} | null,
  usable:   [{code, title, discount, condition_text}],            # dùng được ngay, giảm nhiều nhất trước
  upsell:   [{code, title, add_more, discount_if_reached, condition_text}]  # thiếu bao nhiêu tiền nữa thì đạt
}
```
`add_more` là số tiền còn thiếu so với `min_subtotal`. Không cần đăng nhập; có Bearer thì lọc theo hạng và lượt dùng của người đó.

### 11.2 Món bán chạy, món gợi ý, đặt lại

```
GET  /api/v1/beverage/products/trending?store_id=&limit=   -> ProductSummary[] + {sold_count}
GET  /api/v1/me/suggestions                                -> {reorder: [{order_id, order_code, items_summary, total, store}], favorites: ProductSummary[]}
POST /api/v1/beverage/carts/from-order  {order_id, fulfillment_type?, store_id?}  -> Cart
```
`trending` tính theo số lượng bán 30 ngày gần nhất (đơn không hủy). `favorites` là món người đó đặt nhiều nhất. `from-order` dựng giỏ mới từ đơn cũ, bỏ qua món đã hết và trả `issues[]` nói rõ món nào bị bỏ.

### 11.3 Tìm và lọc cửa hàng

`GET /api/v1/beverage/stores` nhận thêm `q` (tìm theo tên hoặc địa chỉ, không dấu), `city`, `district`, `fulfillment_type`, `open_now`. Trả thêm `city`, `district`, `opening_time`, `closing_time`, `supports_delivery`, `supports_pickup` (đã có trong bảng, cần đưa ra API).

```
GET /api/v1/beverage/store-areas -> [{city, districts: [string]}]
```

### 11.4 Địa điểm giao gần đây

```
GET /api/v1/me/recent-locations?limit=5 -> [{address_line, latitude, longitude, receiver_name, receiver_phone, last_used_at}]
```
Lấy từ các đơn giao gần nhất của người đó, bỏ trùng theo địa chỉ.

### 11.5 Đặt trước giờ nhận

- `PATCH /carts/{id}` và `POST /orders` nhận thêm `scheduled_at` (ISO-8601, null = nhận ngay).
- Quy tắc: sớm nhất sau 15 phút, muộn nhất 7 ngày, phải trong giờ mở cửa của cửa hàng, làm tròn 5 phút. Sai thì trả `SCHEDULED_TOO_SOON`, `SCHEDULED_TOO_FAR`, `SCHEDULED_STORE_CLOSED`.
- Đơn hẹn giờ: `status` vẫn đi theo luồng cũ nhưng **không** vào màn hình quán và không tự đẩy cho tới `scheduled_at - thời gian pha` (mặc định 10 phút). Trường mới `Order.scheduled_at`, `Order.is_scheduled`.
- `GET /store/orders?scope=scheduled` cho quán xem đơn hẹn giờ sắp tới.

### 11.6 Dùng điểm để giảm tiền (giống Xu của MoMo)

- `PATCH /carts/{id}` nhận `points_to_use` (số nguyên, bội số 100). 1 điểm = 1đ. Tối đa 50% tạm tính và không quá số điểm đang có.
- Giỏ trả thêm `pricing.points_discount` và `points_available`. Lỗi: `NOT_ENOUGH_POINTS`, `POINTS_LIMIT_EXCEEDED`, `POINTS_REQUIRE_LOGIN`.
- Đặt đơn thì trừ điểm; hủy đơn hoặc hoàn tiền thì trả lại điểm. Ghi vào `loyalty_history` với `reason=REDEEM` / `REDEEM_REVERT`.
- `total = subtotal + delivery_fee - delivery_fee_discount - discount - points_discount`.

### 11.7 Mã đơn

Đổi sang dạng `ddMMyy-XXXNNNN` (ví dụ `291126-UAS1239`) cho giống đơn thật. Giữ cột `code`, không đổi API. Test cũ so khớp `HL-` phải sửa theo.

### 11.8 Thông báo

```
GET   /api/v1/me/notifications?unread_only=&limit=  -> [{id, type, title, body, order_id, order_code, read, created_at}]
POST  /api/v1/me/notifications/{id}/read            -> 204
POST  /api/v1/me/notifications/read-all             -> 204
```
Sinh thông báo khi: đơn được quán nhận, đang pha, sẵn sàng, shipper nhận, đang giao, giao xong, bị hủy, thanh toán thành công hoặc thất bại, và khi đơn hẹn giờ sắp tới giờ.

**Webhook cho MiMi** (để MiMi chủ động nhắn người dùng, thay vì hỏi liên tục):
```
POST <SANDBOX_PARTNER_WEBHOOK_URL>   # ta gọi ra, ký bằng header X-Signature = HMAC-SHA256(body, SANDBOX_PARTNER_WEBHOOK_SECRET)
body = {event, order_id, order_code, status, payment_status, occurred_at, data{}}
```
Cấu hình `SANDBOX_PARTNER_WEBHOOK_URL`, `SANDBOX_PARTNER_WEBHOOK_SECRET`. Không cấu hình thì bỏ qua, chỉ ghi log. Thử lại 3 lần, giãn 2 giây, và lưu nhật ký vào bảng `webhook_delivery` để admin xem.

### 11.9 Việc kèm theo

- Cập nhật `docs/mimi-tool-schemas.json`: thêm tool cho 11.1–11.6 và thông báo. Tool đọc thì để tự do; tool tạo đơn, payment, hủy đơn, dùng điểm vẫn buộc adapter xác nhận người dùng trước.
- Cập nhật `docs/mimi-integration.md`: thứ tự gọi API cho luồng "đặt lại đơn cũ", "gợi ý ưu đãi", "hẹn giờ", "dùng điểm", và cách nhận webhook.
- Ghi chú `note` tối đa 255 ký tự cho khớp app thật.

### 11.10 Ghi chú triển khai backend (khác biệt / bổ sung so với đặc tả ở trên)

Đã triển khai đủ 11.1 đến 11.9 (migration `V6__mimi_section11.sql`). Các điểm khác hoặc bổ sung:

- **Bảng điểm**: đặc tả ghi `loyalty_history`; thực tế là bảng `loyalty_txn` đã có (V3). `REDEEM` / `REDEEM_REVERT` ghi ở cột `reason` (delta âm khi dùng, dương khi hoàn). Hạng thành viên tính trên điểm tích lũy, không tính các dòng `REDEEM` / `REDEEM_REVERT`, nên tiêu điểm không làm tụt hạng. `points` (điểm đang có) là số dư gồm cả các dòng này.
- **Dùng điểm**: thêm lỗi `INVALID_POINTS_AMOUNT` (422) khi `points_to_use` không phải bội số của 100. Thứ tự kiểm tra: `POINTS_REQUIRE_LOGIN`, `INVALID_POINTS_AMOUNT`, `NOT_ENOUGH_POINTS`, `POINTS_LIMIT_EXCEEDED`. Giới hạn là `min(50% tạm tính, tạm tính − discount)`. Nếu sau khi sửa giỏ mà `points_to_use` vượt giới hạn, giỏ báo issue cùng mã đó (`ready_to_checkout=false`, `points_discount=0`). Điểm hoàn lại khi đơn `CANCELLED` bởi mọi nguyên nhân (khách hủy, hết hạn thanh toán, quán từ chối, giao thất bại, admin hủy).
- **`trending`**: tính đơn đã thanh toán và không hủy (loại cả `PENDING_PAYMENT`), tức "đã bán". Chỉ trả món đang còn bán. Mỗi phần tử là ProductSummary kèm `sold_count`.
- **`from-order`**: món bị bỏ nằm trong `issues[]` của giỏ trả về với `code = ITEM_SKIPPED` (message nêu tên món và lý do). Các issue này chỉ có trong response tạo giỏ, không lưu, và không làm `ready_to_checkout` thành `false`. Đơn của một tài khoản chỉ chủ đơn dùng lại được (`403 NOT_ORDER_OWNER`); đơn của khách vãng lai dùng lại được theo `order_id`.
- **`GET /carts/{id}/promotions`**: mã giảm 0đ (ví dụ `FREESHIP` khi chưa có địa chỉ giao) không vào `usable`/`upsell`. Mã bị loại vì lý do khác thiếu tạm tính (hết hạn, sai hình thức nhận, hạng, lượt dùng, không có món áp dụng) không xuất hiện. `upsell` sắp theo `add_more` tăng dần; với mã theo danh mục, `discount_if_reached` giả định tiền thêm rơi vào danh mục đó.
- **Tìm cửa hàng**: `district` khớp đúng (không dấu, không phân biệt hoa thường), `city` khớp chứa chuỗi (như trước), `q` tìm theo từng từ trên tên + địa chỉ + quận + thành phố. `fulfillment_type` sai giá trị trả 400 `INVALID_PARAMETER`. Các field `city`, `district`, `opening_time`, `closing_time`, `supports_*` đã có sẵn trong StoreDto từ trước.
- **Đặt trước**: `PATCH /carts/{id}` nhận `scheduled_at` dạng chuỗi ISO-8601; chuỗi rỗng `""` bỏ hẹn giờ (JSON `null` không phân biệt được với "không gửi"). Làm tròn **lên** bội số 5 phút (kiểm tra "sớm nhất 15 phút" trên giờ gửi, "muộn nhất 7 ngày" trên giờ đã làm tròn). Giờ mở cửa được kiểm tra theo `opening_time`/`closing_time` kể cả khi `SANDBOX_ENFORCE_OPENING_HOURS=false`; cửa hàng `TEMPORARILY_CLOSED` luôn là `SCHEDULED_STORE_CLOSED`. Giỏ hẹn giờ không cần quán đang mở lúc này (bỏ issue `STORE_CLOSED`). Gửi `scheduled_at` trong `POST /orders` ghi đè giờ của giỏ. Chưa chọn cửa hàng mà hẹn giờ: `422 STORE_REQUIRED`. "Thời gian pha" là `SANDBOX_SCHEDULED_LEAD_MINUTES` (mặc định 10); từ `scheduled_at` trừ số phút này đơn mới vào `scope=new`, được tự đẩy và nhận `SCHEDULED_REMINDER`. `scope=scheduled` chỉ gồm đơn `CONFIRMED` chưa đến lúc. `GET /store/me` có thêm `today.scheduled`.
- **Mã đơn**: `ddMMyy-XXXNNNN` theo múi giờ Asia/Ho_Chi_Minh, 3 chữ cái (bỏ `I`, `O`) + 4 chữ số, đảm bảo không trùng. Đơn mẫu của seed: `ddMMyy-DEM000N`. Frontend/test cũ so khớp tiền tố `HL-` phải đổi.
- **Thông báo**: các `type`: `PAYMENT_SUCCESS`, `PAYMENT_FAILED`, `ORDER_PREPARING` (gộp "quán nhận" và "đang pha", vì hệ thống chỉ có một bước `PREPARING`), `ORDER_READY`, `SHIPPER_ASSIGNED`, `ORDER_DELIVERING`, `ORDER_COMPLETED`, `ORDER_CANCELLED`, `SCHEDULED_REMINDER`. Đơn vãng lai (không đăng nhập) không có dòng thông báo nhưng vẫn gửi webhook. `POST .../read` của thông báo không phải của mình: `404 NOTIFICATION_NOT_FOUND`.
- **Webhook**: body có thêm header `X-Webhook-Event`; `X-Signature` là hex thường (64 ký tự), bỏ header nếu secret rỗng. "Thử lại 3 lần" là 3 lần thử lại sau lần đầu (tổng tối đa 4 lần gọi), cấu hình `SANDBOX_PARTNER_WEBHOOK_RETRIES` / `SANDBOX_PARTNER_WEBHOOK_RETRY_DELAY_MS`. Gửi sau commit trên luồng riêng. Nhật ký: bảng `webhook_delivery` (`status` PENDING | RETRYING | SUCCESS | FAILED), xem qua `GET /admin/webhook-deliveries?limit=`. `docker-compose.yml` chưa chuyển tiếp các biến `SANDBOX_PARTNER_WEBHOOK_*` vào container.
- `PricingService` nay `noRollbackFor = ApiException` (chỉ đọc) để `from-order` bắt lỗi từng món mà không làm transaction chung rollback-only.
