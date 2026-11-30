# Tích hợp MiMi Agent với Bamboo Bean Sandbox

Base URL local: `http://localhost:8080`. JSON dùng `snake_case`. Tiền tệ là VND, số nguyên.

Contract đầy đủ nằm ở `GET /v3/api-docs` (OpenAPI). Tài liệu này mô tả thứ tự gọi API và cách xử lý lỗi.

## Tool schemas cho MiMi Agent

`docs/mimi-tool-schemas.json` (v1.2.0, 30 tool) là schema chuẩn để adapter của MiMi gọi sandbox. File chỉ công khai tool đọc và tool sửa giỏ, đơn theo đúng luồng nghiệp vụ. Tài liệu bàn giao gọn cho bên MiMi: `docs/mimi-api-handoff.md`.

- **Tool tự do**: tool đọc (cửa hàng, món, ưu đãi, gợi ý, thông báo, điểm) và tool chỉ sửa giỏ nháp (tạo giỏ, thêm món, hẹn giờ, dựng giỏ từ đơn cũ). Agent gọi không cần hỏi.
- **Tool phải xác nhận** (`"requires_user_confirmation": true`): `create_order`, `create_payment`, `cancel_order`, `set_points_to_use`. Adapter phải hiện tóm tắt (`confirmation_summary`) và nhận đồng ý rõ ràng của người dùng trong lượt hiện tại trước khi gọi.
- Tool có `"auth": "bearer_customer"` (các endpoint `/api/v1/me/*`) cần header `Authorization: Bearer <token>` của người dùng. Dùng điểm cũng cần đăng nhập.
- Endpoint giả lập kết quả payment và toàn bộ endpoint admin không được đưa vào Agent tool list.
- Webhook sandbox gọi ra MiMi mô tả ở mục "Nhận webhook" bên dưới và trong khối `inbound_webhook` của file schema.

Giới hạn độ dài: `note` của đơn tối đa 255 ký tự (khớp app thật), `note` của từng món tối đa 200, ghi chú địa chỉ giao tối đa 300.

## Header nên gửi

| Header | Dùng cho |
|---|---|
| `X-Session-Id` | ID phiên hội thoại MiMi, được ghi vào log để truy vết |
| `X-Request-Id` | Tùy chọn. Nếu không gửi, server tự sinh và trả lại trong response |
| `Idempotency-Key` | Gửi khi `POST /beverage/orders` và `POST /payments`. Khi retry sau timeout, dùng lại đúng key cũ |

## Luồng đặt món

Ví dụ hội thoại: "MiMi ơi, mình đang ở trường, muốn uống Bamboo Bean."

1. **Tìm cửa hàng gần.** Gọi `GET /api/v1/beverage/stores?lat=10.7721&lng=106.6578`. Kết quả đã sắp theo `distance_km`. Kiểm tra `is_open_now`, `supports_delivery` và `supports_pickup`.
2. **Gợi ý danh mục.** Gọi `GET /api/v1/beverage/categories`.
3. **Tìm món.** Gọi `GET /api/v1/beverage/products?q=tra dao&available=true`. Tham số `q` tìm không dấu và theo từng từ.
4. **Lấy tùy chọn hợp lệ.** Gọi `GET /api/v1/beverage/products/{id}`. Response có `sizes` và `option_groups` (đá, đường, topping kèm `max_select`). MiMi chỉ hỏi người dùng những nhóm có trong response.
5. **Tạo giỏ.**
   ```http
   POST /api/v1/beverage/carts
   {"store_id":"bb-ly-thuong-kiet","fulfillment_type":"DELIVERY","session_id":"<mimi-session>"}
   ```
6. **Thêm món.**
   ```http
   POST /api/v1/beverage/carts/{cartId}/items
   {"product_id":"tra-dao-thach","size":"M","options":["ice-less","sugar-50","topping-thach-vai"],"quantity":2}
   ```
   Nếu bỏ qua nhóm bắt buộc (đá, đường), server tự áp dụng giá trị mặc định. Response trả về giỏ đã tính giá.
7. **Đặt địa chỉ giao** (MiMi lấy từ địa chỉ người dùng đã lưu và đã xác nhận):
   ```http
   PATCH /api/v1/beverage/carts/{cartId}
   {"delivery_address":{"address_line":"268 Lý Thường Kiệt, Q10","latitude":10.7721,"longitude":106.6578}}
   ```
8. **Kiểm tra trước khi xác nhận.** Gọi `GET /api/v1/beverage/carts/{cartId}`. Chỉ đọc tổng tiền cho người dùng khi `ready_to_checkout = true`. Nếu `false`, mảng `issues[]` cho biết cần hỏi thêm gì:

   | `issues[].code` | MiMi nên làm |
   |---|---|
   | `DELIVERY_ADDRESS_REQUIRED` | Hỏi địa chỉ giao |
   | `OUT_OF_DELIVERY_RANGE` | Đề xuất cửa hàng gần hơn hoặc tự đến lấy |
   | `STORE_CLOSED` | Đề xuất cửa hàng khác |
   | `PRODUCT_UNAVAILABLE` | Báo món đã hết và đề xuất món khác |
   | `FULFILLMENT_TYPE_REQUIRED`, `STORE_REQUIRED`, `EMPTY_CART` | Hỏi bổ sung |

9. **Người dùng xác nhận. Tạo đơn** với `expected_total` bằng đúng tổng vừa đọc cho người dùng:
   ```http
   POST /api/v1/beverage/orders
   Idempotency-Key: mimi-<session>-<uuid>
   {"cart_id":"...","customer":{"name":"Minh","phone":"0901234567"},"expected_total":125000}
   ```
   Nếu nhận `409 PRICE_CHANGED`, đọc `details.actual_total`, xác nhận lại với người dùng rồi gửi lại với key mới.
10. **Tạo payment.**
    ```http
    POST /api/v1/payments
    Idempotency-Key: mimi-pay-<uuid>
    {"reference_type":"BEVERAGE_ORDER","reference_id":"<orderId>"}
    ```
    Response có `checkout_url`, đường dẫn tới cổng thanh toán giả lập trên web. MiMi hiển thị link hoặc nút này cho người dùng. **Người dùng tự chọn kết quả** (thành công / thất bại / hủy) trên trang checkout đó. MiMi **không** gọi `POST /api/v1/sandbox/payments/{paymentId}/simulate` (endpoint này nằm trong `not_exposed_to_agent`, để LLM không tự báo thanh toán thành công). Sau khi đưa link, MiMi chờ webhook `PAYMENT_SUCCESS` / `PAYMENT_FAILED` hoặc đọc lại `GET /beverage/orders/{orderId}` (tool `get_order_status`).
11. **Theo dõi đơn.** Gọi `GET /api/v1/beverage/orders/{orderId}` và đọc các trường:
    - `status`: `PENDING_PAYMENT`, `CONFIRMED`, `PREPARING`, `READY_FOR_PICKUP` hoặc `DELIVERING`, `COMPLETED`. Đơn cũng có thể chuyển sang `CANCELLED`.
    - `payment_status`: `UNPAID`, `PENDING`, `PAID`, `FAILED`, `EXPIRED`, `REFUND_PENDING`.
    - `allowed_actions`: `PAY` hoặc `CANCEL`. MiMi chỉ đề xuất các hành động có trong danh sách này.

**Chỉ báo "đặt thành công" khi `payment_status = PAID`.** Không suy ra kết quả từ việc đã đưa link checkout.

## Tìm và lọc cửa hàng

`GET /beverage/stores` nhận `q` (tên hoặc địa chỉ, không dấu), `city`, `district` (khớp đúng, không phân biệt dấu: "quan 1" không lấy "Quận 10"), `fulfillment_type=PICKUP|DELIVERY`, `open_now=true|false`, kèm `lat`/`lng` để sắp theo khoảng cách. Mỗi cửa hàng có `city`, `district`, `opening_time`, `closing_time`, `is_open_now`, `supports_delivery`, `supports_pickup`. `GET /beverage/store-areas` trả `[{city, districts[]}]` để hỏi người dùng khu vực rồi lọc.

## Luồng "đặt lại đơn cũ" (reorder)

1. (Bearer) `GET /me/suggestions` → `reorder[]` (tối đa 5 đơn gần nhất: `order_id`, `order_code`, `items_summary`, `total`, `store`) và `favorites[]`. MiMi nói: "Lần trước bạn uống 2x Cà Phê Sữa Đá (M) ở Nguyễn Huệ, đặt lại nhé?"
2. Người dùng chọn một đơn → `POST /beverage/carts/from-order` `{"order_id":"...","fulfillment_type"?:"PICKUP","store_id"?:"..."}` (Bearer). Trả giỏ mới, giữ cửa hàng, cách nhận và địa chỉ giao của đơn cũ nếu không gửi đè.
3. Đọc `issues[]` trong response: mỗi phần tử `ITEM_SKIPPED` là một món bị bỏ vì đã hết hoặc không còn hợp lệ. MiMi **phải nói rõ món nào bị bỏ** và đề xuất món thay thế (`GET /products/trending`). Các issue `ITEM_SKIPPED` không làm `ready_to_checkout` thành `false`.
4. Tiếp tục như luồng đặt món từ bước 8 (đọc lại giỏ, xác nhận tổng tiền, tạo đơn).

Gợi ý bổ sung khi người dùng chưa biết uống gì: `GET /beverage/products/trending?store_id=&limit=` (món bán chạy 30 ngày, kèm `sold_count`).

## Luồng "gợi ý ưu đãi"

1. Sau khi giỏ có món: `GET /beverage/carts/{cartId}/promotions` (gửi Bearer nếu có để lọc theo hạng và lượt dùng).
2. `best` là mã giảm nhiều nhất dùng được ngay; `usable[]` là các mã dùng ngay (giảm nhiều nhất trước); `upsell[]` là mã còn thiếu tạm tính tối thiểu: `add_more` là số tiền cần thêm, `discount_if_reached` là số tiền giảm khi đạt mốc. MiMi nói: "Đang có ưu đãi giảm 11.700đ, thêm 60.000đ nữa được giảm 20.000đ."
3. Người dùng đồng ý dùng mã → `POST /carts/{cartId}/promotion`, rồi đọc lại giỏ để lấy `pricing.total` mới. Nếu người dùng muốn thêm món để đạt mốc upsell → `POST /carts/{cartId}/items`, rồi gọi lại `/promotions` (mã đã chuyển từ `upsell` sang `usable`).

## Luồng "đặt trước giờ nhận" (scheduled order)

1. Hỏi giờ nhận. Có thể xem giờ mở cửa qua `opening_time`/`closing_time` của cửa hàng.
2. `PATCH /beverage/carts/{cartId}` `{"scheduled_at":"2026-11-30T03:30:00Z"}` (ISO-8601, nên gửi UTC hoặc có offset). Quy tắc: sớm nhất sau 15 phút, muộn nhất 7 ngày, trong giờ mở cửa, làm tròn **lên** 5 phút. Đọc `scheduled_at` trong response để nói lại giờ đã làm tròn. `scheduled_at: ""` bỏ hẹn giờ.
3. Lỗi 422: `SCHEDULED_TOO_SOON`, `SCHEDULED_TOO_FAR`, `SCHEDULED_STORE_CLOSED` (kèm `details.opening_time`/`closing_time`). MiMi hỏi lại giờ khác.
4. Giỏ hẹn giờ không bắt buộc quán đang mở lúc này. Xác nhận với người dùng cả giờ hẹn rồi `POST /beverage/orders` (có thể gửi lại `scheduled_at` để ghi đè). Order có `scheduled_at` và `is_scheduled`.
5. Sau khi trả tiền, đơn vẫn `CONFIRMED` nhưng chưa vào màn hình quán và chưa tự đẩy cho tới `scheduled_at` trừ 10 phút (`SANDBOX_SCHEDULED_LEAD_MINUTES`). Khi đó webhook/thông báo `SCHEDULED_REMINDER` được gửi. Quán xem đơn sắp tới ở `GET /store/orders?scope=scheduled`.

## Luồng "dùng điểm"

1. (Bearer) `GET /me/loyalty` → `points` đang có. 1 điểm = 1đ.
2. MiMi đề nghị dùng điểm và **xác nhận số điểm với người dùng** (tool `set_points_to_use` có `requires_user_confirmation`).
3. `PATCH /beverage/carts/{cartId}` `{"points_to_use":2000}`. Bội số của 100, tối đa 50% tạm tính, không quá số điểm đang có. Response có `pricing.points_discount`, `pricing.total` mới (`total = subtotal + delivery_fee - delivery_fee_discount - discount - points_discount`) và `points_available`.
4. Lỗi 422: `NOT_ENOUGH_POINTS`, `POINTS_LIMIT_EXCEEDED` (xem `details.max_points`), `POINTS_REQUIRE_LOGIN`, `INVALID_POINTS_AMOUNT`. Bỏ dùng điểm: `points_to_use: 0`.
5. Xác nhận tổng tiền mới rồi `POST /beverage/orders` với `expected_total = pricing.total`. Điểm bị trừ ngay khi tạo đơn (lịch sử `reason = REDEEM`, `delta` âm). Thanh toán đúng `pricing.total`.
6. Đơn bị hủy, hết hạn thanh toán, quán từ chối hoặc giao thất bại: điểm được hoàn một lần (`reason = REDEEM_REVERT`, `delta` dương). Hạng thành viên tính trên điểm tích lũy, không bị tụt vì dùng điểm.

## Nhận webhook (MiMi chủ động nhắn người dùng)

Cấu hình sandbox: `SANDBOX_PARTNER_WEBHOOK_URL` (rỗng = tắt, chỉ ghi log) và `SANDBOX_PARTNER_WEBHOOK_SECRET`. Mỗi sự kiện đơn hàng gửi `POST` tới URL đó:

```http
POST <SANDBOX_PARTNER_WEBHOOK_URL>
Content-Type: application/json
X-Signature: <hex HMAC-SHA256(raw body, secret)>
X-Webhook-Event: ORDER_READY

{"event":"ORDER_READY","order_id":"...","order_code":"291126-UAS1239","status":"READY_FOR_PICKUP",
 "payment_status":"PAID","occurred_at":"2026-11-29T09:52:51.170Z",
 "data":{"title":"Đơn đã sẵn sàng","message":"Đơn 291126-UAS1239 đã pha xong, mời bạn đến quán lấy.",
         "user_id":"...","store_id":"bb-nguyen-hue","store_name":"...","fulfillment_type":"PICKUP","total":69250,"scheduled_at":null}}
```

Adapter của MiMi:

1. Đọc **nguyên văn byte body**, tính HMAC-SHA256 bằng secret, so sánh với `X-Signature` (so sánh hằng thời gian). Sai chữ ký: trả 401, bỏ qua.
2. Trả `2xx` càng sớm càng tốt (xử lý nặng làm bất đồng bộ). Lỗi hoặc quá 5 giây: sandbox gửi lại tối đa 3 lần, cách nhau 2 giây (`SANDBOX_PARTNER_WEBHOOK_RETRIES`, `SANDBOX_PARTNER_WEBHOOK_RETRY_DELAY_MS`), tổng 4 lần gọi. Có thể nhận trùng: lần gửi lại có body giống hệt byte (cùng `occurred_at`), nên dedupe theo `(order_id, event, occurred_at)`. Đừng dedupe theo `(order_id, event)`: `PAYMENT_FAILED` có thể đến nhiều lần thật cho cùng đơn (mỗi lần thanh toán thất bại), `SHIPPER_ASSIGNED` đến lại khi đổi shipper.
3. Dựa vào `event` và `data.message` để nhắn người dùng (`data.user_id` cho biết người dùng nào). Sự kiện: `PAYMENT_SUCCESS`, `PAYMENT_FAILED`, `ORDER_PREPARING` (quán nhận và đang pha), `ORDER_READY`, `SHIPPER_ASSIGNED`, `ORDER_DELIVERING`, `ORDER_COMPLETED`, `ORDER_CANCELLED`, `SCHEDULED_REMINDER`.
4. Không chắc có nhận đủ (webhook lỗi, MiMi tạm tắt): đọc `GET /me/notifications?unread_only=true`, nhắn người dùng, rồi `POST /me/notifications/{id}/read` hoặc `/me/notifications/read-all`. Trạng thái đơn luôn lấy lại từ `GET /beverage/orders/{id}`, không tin riêng webhook.
5. Admin xem nhật ký gửi (`webhook_delivery`) ở `GET /api/v1/admin/webhook-deliveries`.

## Mã đơn

Mã đơn dạng `ddMMyy-XXXNNNN` (ví dụ `291126-UAS1239`: ngày 29/11/2026, 3 chữ cái, 4 chữ số). `GET /beverage/orders?code=` (tool `get_order_by_code`) tra cứu không phân biệt hoa thường, trả mảng 1 đơn hoặc `404 ORDER_NOT_FOUND`.

## Mã ưu đãi

- Danh sách mã: `GET /api/v1/beverage/promotions`. Mỗi mã có `code`, `discount_percent` và `min_subtotal`.
- Áp mã: `POST /carts/{cartId}/promotion` với `{"code":"BBSANDBOX5"}`. Server trả `422 PROMO_NOT_FOUND` nếu mã không tồn tại, `422 PROMO_MIN_SUBTOTAL` nếu tạm tính chưa đủ (xem `details.min_subtotal`).
- Gỡ mã: `DELETE /carts/{cartId}/promotion` (tool `remove_promotion`).
- Giỏ trả về `promotion` và `pricing.discount`. Nếu người dùng bớt món làm tạm tính tụt dưới ngưỡng, mã vẫn gắn nhưng `promotion.applied = false` và `discount = 0`. Trường hợp này không chặn đặt hàng, nên MiMi phải đọc lại `pricing.total` trước khi xác nhận với người dùng.

## Sửa đơn trước khi đặt

- Đổi size, số lượng hoặc tùy chọn: `PATCH /carts/{cartId}/items/{itemId}` với `{"size":"L","quantity":3}`. Gửi `options` thì danh sách mới sẽ thay toàn bộ danh sách cũ.
- Xóa món: `DELETE /carts/{cartId}/items/{itemId}`.
- Đổi cửa hàng hoặc hình thức nhận: `PATCH /carts/{cartId}` với `{"store_id":"..."}` hoặc `{"fulfillment_type":"PICKUP"}`.

## Lỗi

Mọi lỗi trả về `application/problem+json`. MiMi nên xử lý theo trường `code`, vì `detail` là câu tiếng Việt có thể thay đổi.

```json
{"status":422,"title":"Unprocessable Entity","detail":"Sản phẩm Trà Xanh Đậu Đỏ hiện đã hết.",
 "code":"PRODUCT_UNAVAILABLE","request_id":"...",
 "details":{"product_id":"tra-xanh-dau-do","suggestions":[{"id":"tra-sen-hat-sen","name":"Trà Sen Hạt Sen"}]}}
```

| HTTP | `code` | Ý nghĩa |
|---|---|---|
| 400 | `VALIDATION_ERROR`, `MALFORMED_REQUEST`, `INVALID_IDEMPOTENCY_KEY` | Request sai định dạng. Xem `details.fields` |
| 404 | `PRODUCT_NOT_FOUND`, `STORE_NOT_FOUND`, `CART_NOT_FOUND`, `ORDER_NOT_FOUND`, `PAYMENT_NOT_FOUND` | Không tìm thấy |
| 422 | `PRODUCT_UNAVAILABLE` | Món đã hết. Gợi ý thay thế nằm trong `details.suggestions` |
| 422 | `SIZE_REQUIRED`, `INVALID_SIZE` | Danh sách size hợp lệ nằm trong `details.available_sizes` |
| 422 | `INVALID_OPTION`, `OPTION_NOT_APPLICABLE`, `TOO_MANY_OPTIONS`, `OPTION_UNAVAILABLE` | Tùy chọn không hợp lệ cho món này |
| 422 | `CART_NOT_READY` | Giỏ chưa đủ điều kiện đặt. Chi tiết nằm trong `details.issues` |
| 422 | `IDEMPOTENCY_KEY_REUSED` | Cùng key nhưng khác nội dung |
| 409 | `PRICE_CHANGED` | Tổng tiền đã đổi. Xác nhận lại với người dùng |
| 409 | `CART_ALREADY_CHECKED_OUT`, `CART_NOT_ACTIVE` | Giỏ đã thành đơn. Đơn đó nằm ở `details.order_id` |
| 409 | `ORDER_ALREADY_PAID`, `ORDER_NOT_PAYABLE`, `ORDER_PAYMENT_WINDOW_EXPIRED` | Không thể thanh toán đơn này nữa |
| 409 | `ORDER_CANNOT_BE_CANCELLED`, `PAYMENT_ALREADY_FINALIZED`, `PAYMENT_EXPIRED` | Sai trạng thái |
| 409 | `CONCURRENT_MODIFICATION` | Hai request ghi cùng lúc. Đọc lại rồi thử lại |
| 422 | `SCHEDULED_TOO_SOON`, `SCHEDULED_TOO_FAR`, `SCHEDULED_STORE_CLOSED` | Giờ hẹn nhận không hợp lệ (xem luồng đặt trước) |
| 422 | `NOT_ENOUGH_POINTS`, `POINTS_LIMIT_EXCEEDED`, `POINTS_REQUIRE_LOGIN`, `INVALID_POINTS_AMOUNT` | Dùng điểm không hợp lệ (xem luồng dùng điểm) |
| 403 | `NOT_ORDER_OWNER` | Đặt lại đơn của tài khoản khác |
| 404 | `NOTIFICATION_NOT_FOUND` | Thông báo không tồn tại hoặc không phải của người dùng |

## Dữ liệu demo (sau reset)

- 10 cửa hàng ở TP. Hồ Chí Minh. `bb-phu-my-hung` đang tạm đóng. `bb-cong-hoa` không giao hàng.
- 43 món chia 6 danh mục. `tra-xanh-dau-do` đang hết hàng để demo kịch bản 15.2.B.
- Tài khoản khách demo `0900000201` / `user123` (hạng Vàng, có điểm để thử luồng dùng điểm và đặt lại).
- Reset dữ liệu: `POST /api/v1/admin/reset` với header `X-Admin-Key`.
