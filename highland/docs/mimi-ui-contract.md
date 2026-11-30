# Contract đề xuất: MiMi Agent ↔ Beverage Sandbox ↔ MiMi Frontend

> **Trạng thái: DRAFT, chưa được team AI Agent và Frontend phê duyệt.**
>
> Mục tiêu của tài liệu này là tạo một hợp đồng có thể review. Nó không thay thế OpenAPI của sandbox và không tự động thay đổi API đang chạy.

## 1. Phạm vi

Contract này dành cho luồng Beverage Ordering của Bamboo Bean Sandbox.

- Sandbox là nguồn dữ liệu cho cửa hàng, món, giá, giỏ, đơn và payment.
- Agent hiểu ý định, gọi tool và chọn UI đúng bước.
- Frontend chỉ render `ui` có cấu trúc, gửi `action` có cấu trúc.
- Không thành phần nào suy ra giá hay kết quả payment từ câu trả lời của LLM.

## 2. Envelope từ Agent đến Frontend

Mỗi lượt Agent trả một envelope JSON.

```json
{
  "message": "MiMi tìm được các món trà còn bán.",
  "ui": {
    "type": "PRODUCT_LIST",
    "version": "1.0",
    "data": {}
  },
  "session": {
    "session_id": "mimi-session-001",
    "active_service": "BEVERAGE_ORDERING",
    "current_step": "SELECT_PRODUCT",
    "revision": 7
  },
  "actions": []
}
```

| Trường | Bắt buộc | Quy tắc |
|---|---:|---|
| `message` | Có | Câu nói hiển thị cho người dùng. Không phải nguồn dữ liệu giao dịch. |
| `ui` | Có | Một component theo `type`. Khi không có UI, dùng `NONE`. |
| `session` | Có | Chỉ chứa context đã được Agent xác định. `revision` tăng khi context đổi. |
| `actions` | Có | Các hành động Frontend được phép gửi lại. Không tự thêm action ngoài danh sách này. |

## 3. Kiểu UI

### `CATEGORY_SELECTION`

Dùng khi chưa biết loại đồ uống.

```json
{
  "type": "CATEGORY_SELECTION",
  "version": "1.0",
  "data": {
    "categories": [{ "id": "tra", "name": "Trà", "description": "...", "image_url": null }]
  }
}
```

### `STORE_SELECTION`

Dùng trước khi giao hoặc tự lấy. Data lấy nguyên từ `search_stores`.

```json
{
  "type": "STORE_SELECTION",
  "version": "1.0",
  "data": {
    "fulfillment_type": "DELIVERY",
    "stores": [{ "id": "bb-ly-thuong-kiet", "name": "...", "distance_km": 1.2, "is_open_now": true }]
  }
}
```

### `PRODUCT_LIST`

Dùng khi người dùng chọn category hoặc tìm món. Data lấy từ `search_products`.

```json
{
  "type": "PRODUCT_LIST",
  "version": "1.0",
  "data": {
    "category_id": "tra",
    "products": [{ "id": "tra-dao-cam-sa", "name": "...", "price_from": 49000, "available": true, "image_url": null }]
  }
}
```

### `PRODUCT_CONFIGURATOR`

Dùng sau `get_product`. Frontend chỉ gửi ID size và option do backend trả về.

```json
{
  "type": "PRODUCT_CONFIGURATOR",
  "version": "1.0",
  "data": {
    "product": { "id": "tra-dao-cam-sa", "name": "...", "sizes": [], "option_groups": [] },
    "quantity": 1
  }
}
```

### `CART_SUMMARY`

Dùng sau mọi thay đổi giỏ. Data lấy từ `get_cart` hoặc response ghi giỏ.

```json
{
  "type": "CART_SUMMARY",
  "version": "1.0",
  "data": {
    "cart": { "id": "uuid", "items": [], "pricing": {}, "issues": [], "ready_to_checkout": false }
  }
}
```

### `ORDER_CONFIRMATION`

Chỉ render sau `get_cart` với `ready_to_checkout = true`.

```json
{
  "type": "ORDER_CONFIRMATION",
  "version": "1.0",
  "data": {
    "cart": { "id": "uuid", "pricing": { "total": 69000 }, "items": [] },
    "confirmation_text": "Xác nhận đặt đơn 69.000đ?"
  }
}
```

### `PAYMENT_CHECKOUT`

Dùng sau `create_payment`. Frontend mở `checkout_url`; Agent không tự gọi simulate payment.

```json
{
  "type": "PAYMENT_CHECKOUT",
  "version": "1.0",
  "data": {
    "payment_id": "uuid",
    "checkout_url": "/thanh-toan/uuid?token=...",
    "amount": 69000,
    "currency": "VND"
  }
}
```

### `ORDER_STATUS`

Dùng sau `get_order_status` hoặc khi Frontend polling backend.

```json
{
  "type": "ORDER_STATUS",
  "version": "1.0",
  "data": {
    "order": { "id": "uuid", "status": "PREPARING", "payment_status": "PAID", "allowed_actions": [] }
  }
}
```

### `ERROR`

Dùng khi sandbox trả lỗi có thể hiển thị.

```json
{
  "type": "ERROR",
  "version": "1.0",
  "data": {
    "code": "PRODUCT_UNAVAILABLE",
    "message": "Món đã hết.",
    "suggestions": []
  }
}
```

## 4. Event từ Frontend đến Agent

Frontend gửi một event cho từng thao tác người dùng.

```json
{
  "type": "SELECT_PRODUCT",
  "session_id": "mimi-session-001",
  "revision": 7,
  "payload": { "product_id": "tra-dao-cam-sa" }
}
```

| Event | Payload | Tác dụng |
|---|---|---|
| `SELECT_CATEGORY` | `category_id` | Agent tìm món trong category. |
| `SELECT_STORE` | `store_id` | Agent cập nhật cart. |
| `SELECT_PRODUCT` | `product_id` | Agent gọi `get_product`. |
| `CONFIGURE_PRODUCT` | `product_id`, `size`, `options`, `quantity`, `note` | Agent gọi `add_to_cart` hoặc `update_cart_item`. |
| `EDIT_CART_ITEM` | `item_id`, các trường muốn đổi | Agent gọi `update_cart_item`. |
| `REMOVE_CART_ITEM` | `item_id` | Agent gọi `remove_cart_item`. |
| `SET_FULFILLMENT` | `fulfillment_type` | Agent cập nhật cart. |
| `SET_DELIVERY_ADDRESS` | `address_line`, `latitude`, `longitude`, `note` | Agent cập nhật cart; địa chỉ phải được người dùng xác nhận. |
| `APPLY_PROMOTION` | `code` | Agent gọi `apply_promotion`. |
| `CONFIRM_ORDER` | `customer_name`, `customer_phone` | Chỉ sự kiện này mở quyền gọi `create_order`. |
| `CONFIRM_PAYMENT` | `order_id` | Chỉ sự kiện này mở quyền gọi `create_payment`. |
| `CANCEL_ORDER` | `order_id`, `reason` | Chỉ gọi khi người dùng chủ động hủy. |

Frontend phải gửi `revision` mới nhất. Agent từ chối event có revision cũ và đọc lại trạng thái cần thiết.

## 5. Máy trạng thái

```text
START
  -> SELECT_FULFILLMENT
  -> SELECT_STORE
  -> SELECT_PRODUCT
  -> CONFIGURE_PRODUCT
  -> REVIEW_CART
  -> CONFIRM_ORDER
  -> CONFIRM_PAYMENT
  -> TRACK_ORDER
```

Quy tắc chuyển bước:

- Đổi store hoặc fulfillment: giữ món, nhưng Agent phải đọc lại cart.
- Đổi product: reset size và option cũ trên UI.
- Đổi fulfillment sang `DELIVERY`: yêu cầu địa chỉ có tọa độ.
- `CONFIRM_ORDER`: chỉ hợp lệ khi `ready_to_checkout = true`.
- `CONFIRM_PAYMENT`: chỉ hợp lệ khi order có `PAY` trong `allowed_actions`.
- Khi `payment_status = PAID`, chuyển `TRACK_ORDER`.

## 6. Quy tắc nguồn dữ liệu

| Dữ liệu | Nguồn duy nhất |
|---|---|
| Giá, phí giao, giảm giá, tổng | `Cart.pricing` hoặc `Order.pricing` từ sandbox |
| Món còn bán, size, topping | catalog sandbox |
| Cửa hàng mở và khoảng cách | catalog sandbox |
| Payment thành công | `Order.payment_status = PAID` từ sandbox |
| Câu nói, gợi ý, thứ tự hiển thị | Agent |

## 7. Lỗi và retry

- API lỗi `409 CONCURRENT_MODIFICATION`: Agent đọc lại cart/order trước khi thử lại.
- `409 PRICE_CHANGED`: Agent hiển thị `ORDER_CONFIRMATION` mới. Không tự tạo order lại.
- `422 PRODUCT_UNAVAILABLE`: hiển thị `ERROR` và `suggestions` từ response.
- Lỗi mạng khi POST order/payment: retry chỉ với cùng `Idempotency-Key`.
- Không đưa `checkout_token`, `X-Admin-Key` hoặc lỗi nội bộ vào event Frontend.

## 8. Câu hỏi cần team duyệt

1. MiMi Frontend dùng WebSocket, HTTP polling hay transport khác cho event envelope?
2. Ai sở hữu session store và tăng `revision`?
3. Địa chỉ người dùng được lưu ở đâu, và cơ chế đồng ý sử dụng là gì?
4. Frontend có mở `checkout_url` trong webview hay tab riêng?
5. Có cần UI type riêng cho voice transcript và trạng thái nghe/nói không?
6. Sau khi team duyệt, version đầu tiên có là `1.0` hay cần compatibility layer?
