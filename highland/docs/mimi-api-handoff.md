# Bàn giao API Bamboo Bean Sandbox cho MiMi

Tài liệu cho bên làm MiMi (AI + giao diện hội thoại). Bamboo Bean Coffee là thương hiệu hư cấu dùng cho demo MoMo Tech Contest 2026. Phía sandbox **chỉ cung cấp dữ liệu và API**, không làm AI.
Ví dụ JSON bên dưới lấy từ backend thật đang chạy (30/11/2026), đã rút gọn chỗ `…`.

## Lưu ý: đã đổi tên từ Highlands sang Bamboo Bean (30/11/2026)

Sandbox trước đây dùng tên và dữ liệu của Highlands Coffee. Ngày 30/11/2026 đã đổi toàn bộ sang **Bamboo Bean
Coffee** — thương hiệu hư cấu dùng cho demo MoMo Tech Contest 2026 — để tránh vi phạm bản quyền và thương hiệu.
**Luồng, đường dẫn API và cấu trúc JSON không đổi.** Chỉ có giá trị dữ liệu đổi: nếu adapter MiMi ghi cứng giá trị
cũ (id quán, mã ưu đãi, id món…) thì sửa theo bảng dưới. Dữ liệu demo đã được nạp lại (`/admin/reset`), nên các
id cũ không còn tồn tại (gọi sẽ nhận 404).

| Mục | Cũ | Mới |
|---|---|---|
| Thương hiệu | Highlands Coffee / Highlands Sandbox | Bamboo Bean Coffee / Bamboo Bean Sandbox |
| Tên quán | `Highlands Coffee Pasteur`, … | `Bamboo Bean Pasteur`, … (bỏ tiền tố, giữ tên chi nhánh) |
| Id quán | `hl-cong-hoa`, `hl-dien-bien-phu`, `hl-landmark-81`, `hl-ly-thuong-kiet`, `hl-nguyen-hue`, `hl-pasteur`, `hl-phu-my-hung`, `hl-quang-trung`, `hl-thao-dien`, `hl-vo-van-ngan` | `bb-cong-hoa`, `bb-dien-bien-phu`, `bb-landmark-81`, `bb-ly-thuong-kiet`, `bb-nguyen-hue`, `bb-pasteur`, `bb-phu-my-hung`, `bb-quang-trung`, `bb-thao-dien`, `bb-vo-van-ngan` |
| Ảnh quán | `/images/stores/hl-<tên>.jpg` | `/images/stores/bb-<tên>.jpg` |
| SĐT quán | `028 3822 0001` … | `028 0000 0001` … `028 0000 0010` (số giả) |
| Mã ưu đãi | `HLSANDBOX5`, `HLSANDBOX10`, `HLSANDBOX15`, `HLSANDBOX20` | `BBSANDBOX5`, `BBSANDBOX10`, `BBSANDBOX15`, `BBSANDBOX20` |
| Danh mục | `Freeze` (`freeze`) | `Đá Xay` (`da-xay`), ảnh `/images/categories/da-xay.jpg` |
| Dòng món / tag | `PhinDi` (tag `phindi`) | `Cà Phê Kem` (tag `ca-phe-kem`) |
| Email mẫu | `admin@highlands-sandbox.local` | `admin@bamboobean-sandbox.local` |
| Webhook mẫu (mục 6) | `/highlands/webhook`, `HIGHLANDS_WEBHOOK_SECRET` | `/bamboobean/webhook`, `BAMBOOBEAN_WEBHOOK_SECRET` (chỉ là tên trong code mẫu) |

17 món đổi tên và id (ảnh món đổi theo: `/images/products/<id mới>.jpg`):

| Cũ (id) | Mới (id) |
|---|---|
| Phin Sữa Đá (`phin-sua-da`) | Cà Phê Sữa Đá (`ca-phe-sua-da`) |
| Phin Đen Đá (`phin-den-da`) | Cà Phê Đen Đá (`ca-phe-den-da`) |
| Phin Sữa Nóng (`phin-sua-nong`) | Cà Phê Sữa Nóng (`ca-phe-sua-nong`) |
| Phin Đen Nóng (`phin-den-nong`) | Cà Phê Đen Nóng (`ca-phe-den-nong`) |
| PhinDi Hạnh Nhân (`phindi-hanh-nhan`) | Cà Phê Kem Hạnh Nhân (`ca-phe-kem-hanh-nhan`) |
| PhinDi Kem Sữa (`phindi-kem-sua`) | Cà Phê Kem Sữa (`ca-phe-kem-sua`) |
| PhinDi Choco (`phindi-choco`) | Cà Phê Kem Sô-cô-la (`ca-phe-kem-socola`) |
| Trà Sen Vàng (`tra-sen-vang`) | Trà Sen Hạt Sen (`tra-sen-hat-sen`) |
| Trà Thạch Đào (`tra-thach-dao`) | Trà Đào Thạch (`tra-dao-thach`) |
| Trà Thanh Đào (`tra-thanh-dao`) | Trà Xanh Đào (`tra-xanh-dao`) |
| Trà Thạch Vải (`tra-thach-vai`) | Trà Vải Thạch (`tra-vai-thach`) |
| Freeze Trà Xanh (`freeze-tra-xanh`) | Đá Xay Trà Xanh (`da-xay-tra-xanh`) |
| Caramel Phin Freeze (`caramel-phin-freeze`) | Đá Xay Cà Phê Caramel (`da-xay-ca-phe-caramel`) |
| Classic Phin Freeze (`classic-phin-freeze`) | Đá Xay Cà Phê (`da-xay-ca-phe`) |
| Cookies & Cream (`cookies-cream-freeze`) | Đá Xay Cookies & Cream (`da-xay-cookies-cream`) |
| Freeze Sô-cô-la (`freeze-socola`) | Đá Xay Sô-cô-la (`da-xay-socola`) |
| Matcha Freeze (`matcha-freeze`) | Đá Xay Matcha (`da-xay-matcha`) |

**Không đổi:** tài khoản demo (SĐT/mật khẩu, kể cả tài khoản quán `0900000301`–`310` theo thứ tự quán như cũ),
tên 30 tool, mọi đường dẫn `/api/v1/...`, tên trường JSON, mã lỗi (`issues[].code`, RFC 7807 `code`), sự kiện
webhook và header ký, các món tên chung chung giữ nguyên tên và id (Bạc Xỉu Đá, Cà Phê Muối Đá, Americano, Latte,
Trà Chanh Dây, Trà Xanh Đậu Đỏ, Matcha Latte, nước ép, sinh tố, bánh…), các id tùy chọn (`ice-*`, `sugar-*`,
`topping-*`).

| Tài liệu | Dùng để |
|---|---|
| `docs/mimi-tool-schemas.json` (v1.2.0, 30 tool) | Schema tool chuẩn cho adapter: input, method/path, `request_mapping`, cờ xác nhận |
| `docs/mimi-integration.md` | Thứ tự gọi API cho từng luồng, xử lý lỗi chi tiết |
| `GET /v3/api-docs`, `/swagger-ui.html` | OpenAPI đầy đủ |

## 1. Kết nối

| Mục | Giá trị |
|---|---|
| Base URL local | `http://localhost:8080` |
| Base URL public | `https://<CHƯA CÓ — điền khi deploy>` |
| Định dạng | JSON `snake_case`, tiền VND số nguyên, thời gian ISO-8601 UTC |
| Lỗi | `application/problem+json` (RFC 7807), xử lý theo trường `code` |

### Header

| Header | Bắt buộc | Ghi chú |
|---|---|---|
| `X-Session-Id` | **Mọi tool** | Mã phiên hội thoại MiMi, ghi vào log để truy vết. Gửi cùng giá trị cho `session_id` khi tạo giỏ |
| `X-Request-Id` | Nên có | Không gửi thì server tự sinh, trả lại trong lỗi (`request_id`) |
| `Idempotency-Key` | `create_order`, `create_payment` | 8–200 ký tự. Retry sau timeout **dùng lại đúng key cũ**; đổi nội dung thì phải đổi key |
| `Authorization: Bearer <token>` | Tool `auth: bearer_customer` + `set_points_to_use` | Token CUSTOMER. Gửi kèm ở tool khác thì giỏ/đơn gắn với tài khoản (hạng, lượt dùng mã, điểm) |

### Lấy token

```http
POST /api/v1/auth/login
{"phone":"0900000201","password":"user123"}
```
```json
{"token":"<32 ký tự>","expires_at":"2026-12-07T08:51:22Z",
 "user":{"id":"4f6129d5-…","name":"Nguyễn Minh Anh","phone":"0900000201","role":"CUSTOMER", "…":"…"}}
```
Token sống 7 ngày. Hết hạn/thiếu: `401 UNAUTHENTICATED`; sai vai trò: `403 FORBIDDEN_ROLE`. Tài khoản demo: `0900000201`/`user123` (hạng Vàng, có điểm, có đơn cũ), `0900000202`/`user123` (hạng thấp).

## 2. Danh sách tool

Cột **Token**: Có = bắt buộc Bearer; – = không cần. Cột **XN** = adapter phải xin xác nhận người dùng trước khi gọi.

| Nhóm | Tool | Method + path | Token | XN |
|---|---|---|---|---|
| Cửa hàng | `search_stores` | GET `/api/v1/beverage/stores` | – | |
| | `get_store_areas` | GET `/api/v1/beverage/store-areas` | – | |
| Thực đơn | `list_categories` | GET `/api/v1/beverage/categories` | – | |
| | `search_products` | GET `/api/v1/beverage/products` | – | |
| | `get_product` | GET `/api/v1/beverage/products/{product_id}` | – | |
| | `get_trending_products` | GET `/api/v1/beverage/products/trending` | – | |
| Cá nhân | `get_my_suggestions` | GET `/api/v1/me/suggestions` | Có | |
| | `get_recent_locations` | GET `/api/v1/me/recent-locations` | Có | |
| | `get_my_loyalty` | GET `/api/v1/me/loyalty` | Có | |
| Giỏ | `create_cart` | POST `/api/v1/beverage/carts` | – | |
| | `create_cart_from_order` | POST `/api/v1/beverage/carts/from-order` | Có* | |
| | `get_cart` | GET `/api/v1/beverage/carts/{cart_id}` | – | |
| | `update_cart` | PATCH `/api/v1/beverage/carts/{cart_id}` | – | |
| | `schedule_cart` | PATCH `/api/v1/beverage/carts/{cart_id}` (`scheduled_at`) | – | |
| | `set_points_to_use` | PATCH `/api/v1/beverage/carts/{cart_id}` (`points_to_use`) | Có | **Có** |
| | `add_to_cart` | POST `/api/v1/beverage/carts/{cart_id}/items` | – | |
| | `update_cart_item` | PATCH `/api/v1/beverage/carts/{cart_id}/items/{item_id}` | – | |
| | `remove_cart_item` | DELETE `/api/v1/beverage/carts/{cart_id}/items/{item_id}` | – | |
| Ưu đãi | `list_promotions` | GET `/api/v1/beverage/promotions` | – | |
| | `get_cart_promotion_suggestions` | GET `/api/v1/beverage/carts/{cart_id}/promotions` | – | |
| | `apply_promotion` | POST `/api/v1/beverage/carts/{cart_id}/promotion` | – | |
| | `remove_promotion` | DELETE `/api/v1/beverage/carts/{cart_id}/promotion` | – | |
| Đơn | `create_order` | POST `/api/v1/beverage/orders` | – | **Có** |
| | `get_order_status` | GET `/api/v1/beverage/orders/{order_id}` | – | |
| | `get_order_by_code` | GET `/api/v1/beverage/orders?code=` | – | |
| | `cancel_order` | POST `/api/v1/beverage/orders/{order_id}/cancel` | – | **Có** |
| Thanh toán | `create_payment` | POST `/api/v1/payments` | – | **Có** |
| Thông báo | `list_notifications` | GET `/api/v1/me/notifications` | Có | |
| | `mark_notification_read` | POST `/api/v1/me/notifications/{notification_id}/read` | Có | |
| | `mark_all_notifications_read` | POST `/api/v1/me/notifications/read-all` | Có | |

\* Đơn của tài khoản: phải gửi Bearer của chủ đơn (khác thì `403 NOT_ORDER_OWNER`). Đơn khách vãng lai: chỉ cần `order_id`.
Tên tham số của tool có thể khác tên query/body thật (ví dụ `query` → `q`, `latitude` → `lat`): xem `request_mapping` trong schema.

## 3. Bắt buộc xác nhận người dùng

Adapter hiện tóm tắt và nhận **đồng ý rõ ràng trong lượt hiện tại**. Không suy ra từ lượt trước.

| Tool | Tóm tắt phải đọc cho người dùng |
|---|---|
| `create_order` | Món + số lượng, cửa hàng, cách nhận (giờ hẹn nếu có), ưu đãi, điểm dùng, **tổng tiền** (`pricing.total` vừa đọc từ `get_cart`) |
| `create_payment` | Mã đơn, số tiền thanh toán |
| `cancel_order` | Mã đơn sẽ hủy, tiền/điểm được hoàn |
| `set_points_to_use` | Số điểm dùng, số tiền giảm |

Quy tắc kèm theo:
- Chỉ tạo đơn khi `get_cart` trả `ready_to_checkout = true`; gửi `expected_total` = đúng tổng vừa đọc. Nhận `409 PRICE_CHANGED` → đọc `details.actual_total`, hỏi lại, gửi lại với **key mới**.
- Chỉ nói "đặt thành công" khi `payment_status = PAID` (từ `get_order_status` hoặc webhook `PAYMENT_SUCCESS`).
- Chỉ đề xuất hành động có trong `allowed_actions` của đơn (`PAY`, `CANCEL`).
- Chỉ gửi địa chỉ người dùng đã xác nhận; chỉ dùng size/option có trong `get_product`; không tự đoán giá.

## 4. Ví dụ request / response thật

**`search_stores`** — `GET /api/v1/beverage/stores?lat=10.7721&lng=106.6578&q=pasteur&open_now=true`
```json
[{"id":"bb-pasteur","name":"Bamboo Bean Pasteur","address":"Đường Pasteur, Phường Bến Nghé",
  "district":"Quận 1","city":"TP. Hồ Chí Minh","latitude":10.7835,"longitude":106.6945,
  "opening_time":"07:00","closing_time":"22:30","status":"OPEN","is_open_now":true,
  "supports_delivery":true,"supports_pickup":true,"distance_km":5.4,"duration_minutes":7,
  "route_source":"OSRM","phone":"028 0000 0006","image_url":"/images/stores/bb-pasteur.jpg"}]
```

**`get_product`** — `GET /api/v1/beverage/products/tra-dao-thach`
```json
{"id":"tra-dao-thach","category_id":"tra","name":"Trà Đào Thạch","available":true,"price_from":45000,
 "sizes":[{"code":"S","label":"Nhỏ","price":45000},{"code":"M","label":"Vừa","price":55000},{"code":"L","label":"Lớn","price":65000}],
 "option_groups":[
  {"id":"ice","name":"Lượng đá","selection_type":"SINGLE","required":true,"min_select":1,"max_select":1,
   "options":[{"id":"ice-none","name":"Không đá","price":0,"is_default":false,"available":true},
              {"id":"ice-less","name":"Ít đá","price":0,"is_default":false,"available":true},
              {"id":"ice-normal","name":"Đá bình thường","price":0,"is_default":true,"available":true}, "…"]},
  {"id":"sugar","name":"Lượng đường","selection_type":"SINGLE","required":true, "…":"…"},
  {"id":"topping-tea","name":"Topping trà","selection_type":"MULTI","required":false,"min_select":0,"max_select":3,
   "options":[{"id":"topping-thach-vai","name":"Thạch vải","price":10000, "…":"…"}, "…"]}]}
```
Nhóm `required` mà không gửi thì server tự lấy option `is_default`.

**`create_cart`** — `POST /api/v1/beverage/carts` → `201`
```json
// request
{"store_id":"bb-pasteur","fulfillment_type":"PICKUP","session_id":"<mimi-session>"}
// response: Cart rỗng (cùng cấu trúc với add_to_cart bên dưới), "id" là cart_id
```
Giỏ chưa đủ thông tin vẫn tạo được, `issues[]` cho biết thiếu gì:
```json
{"ready_to_checkout":false,"issues":[
  {"code":"EMPTY_CART","message":"Giỏ hàng đang trống.","item_id":null},
  {"code":"STORE_REQUIRED","message":"Chưa chọn cửa hàng.","item_id":null},
  {"code":"FULFILLMENT_TYPE_REQUIRED","message":"Chưa chọn giao hàng hay tự đến lấy.","item_id":null}]}
```

**`add_to_cart`** — `POST /api/v1/beverage/carts/{cart_id}/items` → `200` (trả cả giỏ)
```json
// request
{"product_id":"tra-dao-thach","size":"M","options":["ice-less","sugar-50","topping-thach-vai"],"quantity":2,"note":"ít ngọt"}
// response (rút gọn)
{"id":"4f9c039c-…","status":"ACTIVE","fulfillment_type":"PICKUP",
 "store":{"id":"bb-pasteur","name":"Bamboo Bean Pasteur","is_open_now":true},
 "items":[{"id":"fb6ab9fa-…","product_id":"tra-dao-thach","product_name":"Trà Đào Thạch","size":"M",
   "options":[{"group_id":"ice","option_id":"ice-less","name":"Ít đá","price":0},
              {"group_id":"sugar","option_id":"sugar-50","name":"50% đường","price":0},
              {"group_id":"topping-tea","option_id":"topping-thach-vai","name":"Thạch vải","price":10000}],
   "quantity":2,"unit_price":65000,"line_total":130000,"note":"ít ngọt","valid":true,"issue_code":null}],
 "pricing":{"subtotal":130000,"delivery_fee":0,"delivery_fee_discount":0,"discount":0,"points_discount":0,"total":130000,"currency":"VND"},
 "promotion":null,"ready_to_checkout":true,"issues":[],"scheduled_at":null,"is_scheduled":false,
 "points_available":1689,"points_to_use":0}
```

**`get_cart_promotion_suggestions`** — `GET /api/v1/beverage/carts/{cart_id}/promotions` (giỏ 149.000đ, có Bearer)
```json
{"best":{"code":"HAPPYHOUR","title":"Happy Hour 14h-17h giảm 20% (tối đa 30.000đ)","discount":29800,"condition_text":"…"},
 "usable":[{"code":"HAPPYHOUR","discount":29800,"…":"…"},{"code":"GIAM20K","discount":20000,"…":"…"},
           {"code":"TRAME","discount":16500,"…":"…"},{"code":"GOLDONLY","discount":14900,"…":"…"}],
 "upsell":[{"code":"BBSANDBOX10","title":"Giảm 10% cho đơn từ 250.000đ","add_more":101000,"discount_if_reached":25000,"condition_text":"Giảm 10%, đơn từ 250.000đ."}, "…"]}
```

**`apply_promotion`** — `POST /api/v1/beverage/carts/{cart_id}/promotion` `{"code":"HAPPYHOUR"}` → giỏ:
```json
{"pricing":{"subtotal":149000,"delivery_fee":0,"delivery_fee_discount":0,"discount":29800,"points_discount":0,"total":119200,"currency":"VND"},
 "promotion":{"code":"HAPPYHOUR","title":"Happy Hour 14h-17h giảm 20% (tối đa 30.000đ)","applied":true,"discount":29800,"message":null,"reason_code":null},
 "ready_to_checkout":true,"issues":[], "…":"…"}
```
Nếu sau đó bớt món làm tạm tính tụt dưới ngưỡng: mã vẫn gắn nhưng `promotion.applied=false`, `discount=0` → luôn đọc lại `pricing.total`.

**`get_cart`** — `GET /api/v1/beverage/carts/{cart_id}`: cùng cấu trúc trên. Đây là bước bắt buộc ngay trước khi đọc tổng tiền cho người dùng.

**`create_order`** — `POST /api/v1/beverage/orders` + `Idempotency-Key: mimi-<session>-<uuid>` → `201`
```json
// request (tool gửi customer_name/customer_phone, adapter map thành customer.name/phone)
{"cart_id":"475c1d60-…","customer":{"name":"Minh","phone":"0900000201"},"expected_total":119200}
// response (rút gọn)
{"id":"4b4839ff-…","code":"301126-UFR7615","status":"PENDING_PAYMENT","status_label":"Chờ thanh toán",
 "payment_status":"UNPAID","fulfillment_type":"PICKUP","store":{"id":"bb-pasteur", "…":"…"},
 "items":[…],"pricing":{"subtotal":149000,"discount":29800,"total":119200, "…":"…"},"promo_code":"HAPPYHOUR",
 "payment_expires_at":"2026-11-30T09:06:23Z","allowed_actions":["PAY","CANCEL"],
 "status_history":[{"status":"PENDING_PAYMENT","note":"Đã tạo đơn, chờ thanh toán","at":"2026-11-30T08:51:23Z"}],
 "scheduled_at":null,"is_scheduled":false}
```
Sai tổng tiền:
```json
{"status":409,"title":"Conflict","code":"PRICE_CHANGED","detail":"Tổng tiền đã thay đổi so với lúc xác nhận. Vui lòng xác nhận lại với khách.",
 "request_id":"…","details":{"expected_total":1,"actual_total":119200}}
```

**`create_payment`** — `POST /api/v1/payments` + `Idempotency-Key` → `201`
```json
// request
{"reference_type":"BEVERAGE_ORDER","reference_id":"4b4839ff-…"}
// response
{"id":"b18c08d6-…","amount":119200,"currency":"VND","payment_method":"SANDBOX_WALLET","status":"PENDING",
 "checkout_url":"http://localhost:5173/thanh-toan/b18c08d6-…?token=…","expires_at":"2026-11-30T09:01:23Z"}
```
MiMi hiện `checkout_url` (link/nút). **Người dùng tự chọn kết quả** trên trang đó. Đơn phải trả trong `payment_expires_at` (15 phút), quá hạn thì đơn tự hủy.

**`get_order_status`** — `GET /api/v1/beverage/orders/{order_id}`: cùng cấu trúc `create_order`, thêm `latest_payment`, `delivery` (shipper, vị trí), `review`.
**`get_order_by_code`** — `GET /api/v1/beverage/orders?code=301126-UFR7615`: trả **mảng 1 đơn** (cùng cấu trúc). Không có: `404 ORDER_NOT_FOUND`.

### Trạng thái đơn

| `status` | Nghĩa | | `payment_status` | Nghĩa |
|---|---|---|---|---|
| `PENDING_PAYMENT` | Chờ trả tiền | | `UNPAID` | Chưa trả / đã hủy thanh toán |
| `CONFIRMED` | Đã trả, chờ quán nhận (đơn hẹn giờ ở đây tới gần giờ) | | `PENDING` | Đang ở trang checkout |
| `PREPARING` | Quán đang pha | | `PAID` | **Đã trả** |
| `READY_FOR_PICKUP` | Pha xong (tự lấy: mời đến quán; giao: chờ shipper) | | `FAILED` | Thanh toán thất bại (trả lại được) |
| `DELIVERING` | Shipper đang giao | | `EXPIRED` | Hết hạn thanh toán |
| `COMPLETED` | Xong | | `REFUND_PENDING` | Đơn đã trả bị hủy, chờ hoàn |
| `CANCELLED` | Đã hủy | | | |

## 5. Mã lỗi

### `issues[].code` trong giỏ (không phải lỗi HTTP; `ready_to_checkout=false` trừ `ITEM_SKIPPED`)

| Code | MiMi nên làm |
|---|---|
| `EMPTY_CART` | Hỏi món |
| `STORE_REQUIRED` / `FULFILLMENT_TYPE_REQUIRED` | Hỏi cửa hàng / giao hay tự lấy |
| `DELIVERY_ADDRESS_REQUIRED` | Hỏi địa chỉ giao (gợi ý `get_recent_locations`) |
| `OUT_OF_DELIVERY_RANGE` | Đề xuất quán gần hơn hoặc tự lấy |
| `DELIVERY_NOT_SUPPORTED` / `PICKUP_NOT_SUPPORTED` | Quán không hỗ trợ cách nhận này → đổi cách nhận hoặc quán |
| `STORE_CLOSED` | Đề xuất quán khác hoặc hẹn giờ |
| `PRODUCT_UNAVAILABLE` / `INVALID_ITEM` | Món trong giỏ đã hết / không còn hợp lệ → báo và đề xuất món khác |
| `POINTS_LIMIT_EXCEEDED` | Điểm đang dùng vượt giới hạn sau khi sửa giỏ → giảm điểm |
| `ITEM_SKIPPED` | Chỉ có khi `create_cart_from_order`: nói rõ món nào bị bỏ |

### Lỗi HTTP (`code` trong problem+json)

| HTTP | Code | Ghi chú |
|---|---|---|
| 400 | `VALIDATION_ERROR`, `MALFORMED_REQUEST`, `INVALID_PARAMETER`, `MISSING_PARAMETER`, `INVALID_IDEMPOTENCY_KEY` | Request sai. Xem `details.fields` |
| 401 | `UNAUTHENTICATED`, `INVALID_CREDENTIALS` | Thiếu/hết hạn token; sai SĐT/mật khẩu |
| 403 | `FORBIDDEN_ROLE`, `NOT_ORDER_OWNER`, `INVALID_CHECKOUT_TOKEN` | |
| 404 | `STORE_NOT_FOUND`, `PRODUCT_NOT_FOUND`, `CART_NOT_FOUND`, `CART_ITEM_NOT_FOUND`, `ORDER_NOT_FOUND`, `PAYMENT_NOT_FOUND`, `PROMO_NOT_FOUND`, `NOTIFICATION_NOT_FOUND`, `CATEGORY_NOT_FOUND`, `NOT_FOUND` | |
| 409 | `PRICE_CHANGED` | `details.actual_total` → xác nhận lại, key mới |
| 409 | `CART_ALREADY_CHECKED_OUT`, `CART_NOT_ACTIVE` | Giỏ đã thành đơn (`details.order_id`) → tạo giỏ mới |
| 409 | `ORDER_ALREADY_PAID`, `ORDER_NOT_PAYABLE`, `ORDER_PAYMENT_WINDOW_EXPIRED`, `PAYMENT_ALREADY_FINALIZED`, `PAYMENT_EXPIRED` | Không thanh toán được nữa |
| 409 | `ORDER_CANNOT_BE_CANCELLED` | Đơn đã qua bước hủy được |
| 409 | `CONCURRENT_MODIFICATION`, `CONFLICT` | Đọc lại rồi thử lại |
| 422 | `PRODUCT_UNAVAILABLE` | Gợi ý thay thế ở `details.suggestions` |
| 422 | `SIZE_REQUIRED`, `INVALID_SIZE`, `INVALID_OPTION`, `OPTION_NOT_APPLICABLE`, `OPTION_REQUIRED`, `OPTION_UNAVAILABLE`, `TOO_MANY_OPTIONS`, `INVALID_SELECTION_RANGE`, `OPTION_GROUP_NOT_FOUND`, `INVALID_QUANTITY`, `CART_LIMIT_REACHED` | Món/tùy chọn không hợp lệ. Đọc lại `get_product` |
| 422 | `CART_NOT_READY`, `STORE_REQUIRED` | Chi tiết ở `details.issues` |
| 422 | `PROMO_NOT_FOUND`, `PROMO_MIN_SUBTOTAL`, `PROMO_EXPIRED`, `PROMO_NOT_STARTED`, `PROMO_EXHAUSTED`, `PROMO_WRONG_FULFILLMENT`, `PROMO_TIER_REQUIRED`, `PROMO_FIRST_ORDER_ONLY`, `PROMO_USER_LIMIT`, `PROMO_NO_ELIGIBLE_ITEMS` | Mã không áp được, đọc `detail` cho người dùng |
| 422 | `SCHEDULED_TOO_SOON`, `SCHEDULED_TOO_FAR`, `SCHEDULED_STORE_CLOSED` | Giờ hẹn sai (sớm nhất +15 phút, muộn nhất 7 ngày, trong giờ mở cửa) |
| 422 | `POINTS_REQUIRE_LOGIN`, `INVALID_POINTS_AMOUNT`, `NOT_ENOUGH_POINTS`, `POINTS_LIMIT_EXCEEDED` | Dùng điểm sai (bội số 100, ≤ 50% tạm tính, ≤ điểm có). `details.max_points` |
| 422 | `IDEMPOTENCY_KEY_REUSED` | Cùng key, khác nội dung |
| 500 | `INTERNAL_ERROR` | Lỗi sandbox, báo người dùng thử lại sau |

Ví dụ:
```json
{"status":422,"title":"Unprocessable Entity","detail":"Sản phẩm Trà Xanh Đậu Đỏ hiện đã hết.",
 "code":"PRODUCT_UNAVAILABLE","request_id":"3a265210-…",
 "details":{"product_id":"tra-xanh-dau-do","suggestions":[{"id":"tra-sen-hat-sen","name":"Trà Sen Hạt Sen"},{"id":"tra-dao-thach","name":"Trà Đào Thạch"}]}}
```

## 6. Webhook (sandbox gọi sang MiMi)

MiMi mở 1 endpoint nhận `POST`. Sandbox gọi mỗi khi đơn đổi trạng thái để MiMi chủ động nhắn người dùng.

| Mục | Chi tiết |
|---|---|
| Cấu hình (phía sandbox) | `SANDBOX_PARTNER_WEBHOOK_URL` = URL của MiMi (rỗng = tắt). `SANDBOX_PARTNER_WEBHOOK_SECRET` = khóa chung để ký. Tùy chọn `SANDBOX_PARTNER_WEBHOOK_RETRIES` (3), `SANDBOX_PARTNER_WEBHOOK_RETRY_DELAY_MS` (2000). Đặt trong `.env` khi chạy Docker |
| Header | `Content-Type: application/json`, `X-Webhook-Event: <event>`, `X-Signature: <hex>` |
| Chữ ký | `X-Signature` = HMAC-SHA256(**byte body nguyên văn**, secret), hex thường 64 ký tự. Secret rỗng thì không có header |
| Trả lời | `2xx` trong 5 giây. Lỗi/timeout: gửi lại tối đa 3 lần, cách 2 giây (tổng 4 lần) |
| Dedupe | Lần gửi lại có body giống hệt (cùng `occurred_at`) → dedupe theo `(order_id, event, occurred_at)`. Không dedupe theo `(order_id, event)`: `PAYMENT_FAILED` có thể đến nhiều lần thật, `SHIPPER_ASSIGNED` đến lại khi đổi shipper |
| Tin cậy | Webhook chỉ để "đánh thức". Trạng thái thật luôn đọc lại bằng `get_order_status`. Lỡ webhook → `list_notifications?unread_only=true` |

| `event` | Khi nào |
|---|---|
| `PAYMENT_SUCCESS` | Trả tiền thành công (đơn → `CONFIRMED`) |
| `PAYMENT_FAILED` | Thanh toán thất bại (đơn vẫn chờ trả) |
| `ORDER_PREPARING` | Quán nhận đơn, đang pha |
| `ORDER_READY` | Pha xong (tự lấy: mời đến quán; giao: chờ shipper) |
| `SHIPPER_ASSIGNED` | Có shipper nhận đơn |
| `ORDER_DELIVERING` | Shipper đang giao |
| `ORDER_COMPLETED` | Hoàn tất |
| `ORDER_CANCELLED` | Bị hủy (khách, hết hạn thanh toán, quán từ chối, giao thất bại, admin) |
| `SCHEDULED_REMINDER` | Đơn hẹn giờ sắp được chuẩn bị (trước giờ hẹn 10 phút) |

Payload mẫu:
```json
{"event":"ORDER_READY","order_id":"4b4839ff-…","order_code":"301126-UFR7615","status":"READY_FOR_PICKUP",
 "payment_status":"PAID","occurred_at":"2026-11-30T08:58:51.170Z",
 "data":{"title":"Đơn đã sẵn sàng","message":"Đơn 301126-UFR7615 đã pha xong, mời bạn đến quán lấy.",
         "user_id":"4f6129d5-…","store_id":"bb-pasteur","store_name":"Bamboo Bean Pasteur",
         "fulfillment_type":"PICKUP","total":119200,"scheduled_at":null}}
```
`data.user_id` = `null` với đơn khách vãng lai (vẫn có webhook, không có thông báo trong `/me/notifications`).

### Kiểm chữ ký

Node.js (Express):
```js
import crypto from 'node:crypto';
import express from 'express';

const app = express();
const SECRET = process.env.BAMBOOBEAN_WEBHOOK_SECRET;

// Lấy body thô, KHÔNG parse JSON trước khi kiểm chữ ký.
app.post('/bamboobean/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  const expected = crypto.createHmac('sha256', SECRET).update(req.body).digest('hex');
  const got = String(req.get('X-Signature') || '');
  const ok = got.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(got, 'utf8'), Buffer.from(expected, 'utf8'));
  if (!ok) return res.sendStatus(401);

  const evt = JSON.parse(req.body.toString('utf8'));
  res.sendStatus(204);                     // trả sớm, xử lý sau
  queueMicrotask(() => handle(evt));       // dedupe theo (order_id, event, occurred_at)
});
```

Python (FastAPI):
```python
import hashlib, hmac, json, os
from fastapi import FastAPI, Request, Response, BackgroundTasks

app = FastAPI()
SECRET = os.environ["BAMBOOBEAN_WEBHOOK_SECRET"].encode()

@app.post("/bamboobean/webhook")
async def webhook(request: Request, tasks: BackgroundTasks):
    raw = await request.body()                       # byte nguyên văn
    expected = hmac.new(SECRET, raw, hashlib.sha256).hexdigest()
    got = request.headers.get("X-Signature", "")
    if not hmac.compare_digest(got, expected):       # so sánh hằng thời gian
        return Response(status_code=401)
    evt = json.loads(raw)
    tasks.add_task(handle, evt)                      # dedupe theo (order_id, event, occurred_at)
    return Response(status_code=204)
```

## 7. Không được gọi

| Endpoint | Lý do |
|---|---|
| `POST /api/v1/sandbox/payments/{paymentId}/simulate` | Kết quả thanh toán do **người dùng tự chọn** trên trang checkout. LLM không được tự báo thanh toán thành công |
| `/api/v1/admin/*` (gồm `/admin/reset`) | Quản trị sandbox, cần `X-Admin-Key` |
| `/api/v1/store/*`, `/api/v1/shipper/*` | Màn hình quán và app shipper, không phải của khách |

## 8. Luồng mẫu từ đầu tới cuối

Hội thoại: *"MiMi ơi, mình ở Lý Thường Kiệt, muốn 2 trà thạch đào ít đá, tự qua lấy ở quán gần nhất."*

| # | Người dùng / MiMi | Tool call |
|---|---|---|
| 1 | MiMi tìm quán gần, đang mở, cho tự lấy | `search_stores {latitude:10.7721, longitude:106.6578, fulfillment_type:"PICKUP", open_now:true}` |
| 2 | "Gần nhất là Bamboo Bean Pasteur, 5,4 km." | — |
| 3 | Tìm món | `search_products {query:"tra dao"}` → `get_product {product_id:"tra-dao-thach"}` |
| 4 | "Bạn lấy size nào? Đường bao nhiêu?" → "M, 50% đường" | — |
| 5 | Tạo giỏ, thêm món | `create_cart {store_id:"bb-pasteur", fulfillment_type:"PICKUP", session_id}` → `add_to_cart {cart_id, product_id:"tra-dao-thach", size:"M", options:["ice-less","sugar-50"], quantity:2}` |
| 6 | Gợi ý ưu đãi | `get_cart_promotion_suggestions {cart_id}` → "Có mã GIAM20K giảm 20.000đ, dùng nhé?" → "ok" → `apply_promotion {cart_id, code:"GIAM20K"}` |
| 7 | (Có đăng nhập) gợi ý điểm | `get_my_loyalty` → "Dùng 1.000 điểm giảm 1.000đ?" → **xác nhận** → `set_points_to_use {cart_id, points_to_use:1000}` |
| 8 | Đọc lại giỏ | `get_cart {cart_id}` → `ready_to_checkout=true`, `pricing.total` |
| 9 | **Xác nhận**: "2 Trà Đào Thạch M ít đá 50% đường, tự lấy ở Pasteur, giảm 20.000đ + 1.000 điểm, tổng X đ. Đặt nhé?" → "đặt đi" | `create_order {cart_id, customer_name, customer_phone, expected_total:X, idempotency_key}` |
| 10 | **Xác nhận**: "Thanh toán X đ cho đơn 301126-UFR7615?" → "ừ" | `create_payment {order_id, idempotency_key}` → gửi `checkout_url` |
| 11 | Người dùng tự chọn "thành công" trên trang checkout | (không có tool) |
| 12 | Webhook `PAYMENT_SUCCESS` tới → kiểm lại | `get_order_status {order_id}` → `payment_status=PAID` → "Đặt thành công! Mã đơn 301126-UFR7615." |
| 13 | Webhook `ORDER_PREPARING`, `ORDER_READY` | Nhắn "Quán đang pha…", "Đơn xong rồi, mời bạn qua lấy." |
| 14 | "Hủy giúp mình" (khi còn được) | `get_order_status` → `allowed_actions` có `CANCEL` → **xác nhận** → `cancel_order {order_id, reason}` |

Luồng khác (đặt lại đơn cũ, hẹn giờ, giao hàng có địa chỉ): xem `docs/mimi-integration.md`.
