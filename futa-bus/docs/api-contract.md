# FUTA Bus Sandbox — Đặc tả API

Môi trường giả lập đặt vé xe khách Phương Trang (FUTA Bus Lines), dựng theo luồng đặt vé
xe qua ví MoMo. Mục đích: **cung cấp dữ liệu và API cho trợ lý AI "MiMi"**.

Phần AI do bên MiMi làm. Phía ta **chỉ cung cấp dữ liệu và API**.

Đây là bản demo **Bus Booking (P1)** trong `mimi-ai-context.md`. Bản Beverage Ordering
nằm ở `D:\highland`, dùng lại cùng cách làm.

| | |
|---|---|
| Base URL | `http://localhost:8081` |
| Prefix | `/api/v1` |
| Tiền tệ | VND, số nguyên, không phần thập phân |
| Thời gian | ISO-8601 UTC (`2026-12-03T01:30:00Z`) |
| Giờ địa phương | `Asia/Ho_Chi_Minh` |
| Lỗi | RFC 7807 + `code` |
| Swagger | `/swagger-ui.html` |

Mọi giá tiền **chỉ tính ở backend**. Web không được tự cộng trừ.

---

## 0. Quy ước chung

### 0.1 Lỗi

```json
{
  "type": "about:blank",
  "title": "Seat already taken",
  "status": 409,
  "code": "SEAT_TAKEN",
  "detail": "Chỗ A05 vừa có người khác giữ.",
  "instance": "/api/v1/bookings",
  "request_id": "b3f1..."
}
```

Bảng mã lỗi ở `docs/mimi-integration.md`.

### 0.2 Xác thực

`POST /api/v1/auth/login` body `{"phone":"0900000201","password":"user123"}`
→ `{"token":"...","user":{"id","name","phone","role","tier","points","avatar_url"}}`

Gửi kèm `Authorization: Bearer <token>`. Token sống 7 ngày, lưu ở bảng `auth_session`.

4 vai trò: `CUSTOMER`, `STAFF` (phòng vé), `DRIVER` (tài xế), `ADMIN`.

Header cũ `X-Admin-Key` vẫn dùng được cho `/api/v1/admin/*` (giá trị trong
`SANDBOX_ADMIN_KEY`).

### 0.3 Phân trang

`?page=0&size=20` → `{"items":[...],"page":0,"size":20,"total":123}`

### 0.4 Tìm không dấu

Mọi ô tìm kiếm phải khớp cả khi gõ không dấu: `can tho` khớp `Cần Thơ`.

---

## 1. Dữ liệu

### 1.1 Bến và điểm đón (`station`)

| Trường | Kiểu | Ghi chú |
|---|---|---|
| id | string | `st-sg-mien-dong` |
| name | string | "Bến xe Miền Đông mới" |
| kind | enum | `BUS_STATION` bến xe, `OFFICE` văn phòng, `TRANSFER` trạm trung chuyển |
| address, ward, district, city | string | |
| latitude, longitude | number | |
| phone | string | |
| is_active | bool | |

### 1.2 Tuyến (`route`)

| Trường | Kiểu | Ghi chú |
|---|---|---|
| id | string | `rt-sg-dalat` |
| origin_city, dest_city | string | "TP. Hồ Chí Minh", "Đà Lạt" |
| distance_km | number | km đường thật |
| duration_minutes | int | |
| base_price | int | giá gốc, chuyến có thể khác |
| is_active | bool | |

`route_stop`: tuyến có danh sách **điểm lên** và **điểm xuống**, mỗi điểm có thứ tự và
số phút lệch so với giờ xuất bến.

| Trường | Kiểu |
|---|---|
| route_id, station_id | string |
| kind | `PICKUP` hoặc `DROPOFF` |
| sort_order | int |
| offset_minutes | int |

### 1.3 Loại xe (`bus_type`)

| id | name | seat_count | deck_count | Sơ đồ |
|---|---|---|---|---|
| `bt-sleeper-40` | Giường nằm 40 chỗ | 40 | 2 | 2 tầng, mỗi tầng 20 giường, 3 cột (A, B, C) |
| `bt-limousine-34` | Limousine giường nằm 34 phòng | 34 | 2 | 2 tầng, 17 phòng/tầng |
| `bt-seat-45` | Ghế ngồi 45 chỗ | 45 | 1 | 1 tầng, 4 cột + lối đi |
| `bt-limousine-9` | Limousine 9 chỗ (trung chuyển) | 9 | 1 | |

Mã chỗ: tầng 1 là `A01`–`A20`, tầng 2 là `B01`–`B20`. Ghế ngồi là `01`–`45`.

Tiện nghi (`amenities`): `wifi`, `water`, `blanket`, `usb`, `toilet`, `tv`.

### 1.4 Xe (`bus`)

| Trường | Kiểu |
|---|---|
| id, plate | string (`51B-123.45`) |
| bus_type_id | string |
| amenities | string[] |

### 1.5 Chuyến (`trip`)

| Trường | Kiểu | Ghi chú |
|---|---|---|
| id | string | |
| route_id, bus_id | string | |
| depart_at, arrive_at | datetime | |
| price | int | |
| status | enum | `SCHEDULED`, `BOARDING`, `DEPARTED`, `ARRIVED`, `CANCELLED` |
| driver_name, driver_phone | string | |
| seats_total, seats_available | int | |

### 1.6 Chỗ (`seat`)

Mỗi chuyến sinh đủ chỗ theo loại xe.

| Trường | Kiểu | Ghi chú |
|---|---|---|
| trip_id, code | string | |
| deck, row, col | int | để web vẽ sơ đồ |
| status | enum | `AVAILABLE`, `HELD`, `SOLD`, `BLOCKED` |
| price | int | chỗ tầng 1 có thể đắt hơn |

---

## 2. API tra cứu (không cần đăng nhập)

Prefix: `/api/v1/bus`

### 2.1 Thành phố và bến

```
GET /cities
```
→ `{"items":[{"city":"TP. Hồ Chí Minh","station_count":6,"is_popular":true}, ...]}`

```
GET /stations?city=&kind=&q=
GET /stations/{id}
```

### 2.2 Tuyến phổ biến

```
GET /routes/popular
```
→ 8–12 tuyến hay đi nhất, kèm giá thấp nhất và ảnh điểm đến.

```
GET /routes?origin=&dest=&q=
```

### 2.3 Tìm chuyến — API chính

```
GET /trips?origin=TP.%20H%E1%BB%93%20Ch%C3%AD%20Minh&dest=%C4%90%C3%A0%20L%E1%BA%A1t
         &date=2026-12-03
         &return_date=2026-12-06      (tùy chọn, khứ hồi)
         &passengers=2
         &bus_type=bt-sleeper-40      (tùy chọn)
         &depart_from=18:00&depart_to=23:59   (tùy chọn, khung giờ)
         &sort=depart|price_asc|price_desc|duration
```

Trả về:

```json
{
  "outbound": {
    "date": "2026-12-03",
    "origin": "TP. Hồ Chí Minh",
    "dest": "Đà Lạt",
    "items": [
      {
        "id": "tr-...",
        "depart_at": "2026-12-03T11:00:00Z",
        "arrive_at": "2026-12-03T18:00:00Z",
        "depart_local": "18:00",
        "arrive_local": "01:00",
        "duration_minutes": 420,
        "route": { "id": "rt-sg-dalat", "origin_city": "...", "dest_city": "..." },
        "bus_type": { "id": "bt-sleeper-40", "name": "Giường nằm 40 chỗ", "amenities": ["wifi","water"] },
        "price": 290000,
        "price_from": 290000,
        "seats_available": 17,
        "seats_total": 40,
        "pickup_count": 5,
        "dropoff_count": 4,
        "rating": 4.6,
        "review_count": 128
      }
    ],
    "filters": {
      "bus_types": [ { "id": "...", "name": "...", "count": 3 } ],
      "time_buckets": [ { "id": "morning", "label": "Sáng 05:00–11:59", "count": 2 } ],
      "price_min": 240000, "price_max": 420000
    }
  },
  "inbound": { ... }     // chỉ có khi gửi return_date
}
```

**Khung giờ** cố định 4 mốc: `early` 00:00–04:59, `morning` 05:00–11:59,
`afternoon` 12:00–17:59, `evening` 18:00–23:59.

### 2.4 Chi tiết chuyến + sơ đồ chỗ

```
GET /trips/{tripId}
```

```json
{
  "id": "tr-...",
  "depart_at": "...", "arrive_at": "...",
  "price": 290000,
  "status": "SCHEDULED",
  "route": { ... },
  "bus": { "plate": "51B-123.45", "amenities": [...] },
  "bus_type": { "id": "bt-sleeper-40", "name": "...", "deck_count": 2, "seat_count": 40 },
  "decks": [
    {
      "deck": 1,
      "label": "Tầng dưới",
      "rows": 7,
      "cols": 3,
      "seats": [
        { "code": "A01", "row": 1, "col": 1, "status": "AVAILABLE", "price": 290000 }
      ]
    },
    { "deck": 2, "label": "Tầng trên", "...": "..." }
  ],
  "pickup_points":  [ { "station_id": "...", "name": "...", "address": "...", "time_local": "17:30", "latitude": 0, "longitude": 0 } ],
  "dropoff_points": [ { "station_id": "...", "name": "...", "time_local": "00:40", "...": "..." } ],
  "policy": {
    "cancel": "Hủy trước 24 giờ hoàn 90%. Từ 12 đến 24 giờ hoàn 70%. Dưới 12 giờ không hoàn.",
    "baggage": "Mỗi khách 1 kiện tối đa 20 kg.",
    "child": "Trẻ dưới 5 tuổi và dưới 1,2 m đi cùng người lớn không cần vé."
  }
}
```

### 2.5 Giữ chỗ

Chọn chỗ phải giữ tạm, nếu không hai người đặt cùng một chỗ.

```
POST /trips/{tripId}/hold
body { "seats": ["A05","A06"], "hold_token": "<tùy chọn, lần giữ trước>" }
```
→ `{ "hold_token": "...", "seats": ["A05","A06"], "expires_at": "...", "ttl_seconds": 600 }`

Giữ **10 phút**. Gọi lại với `hold_token` cũ để đổi danh sách chỗ.

```
DELETE /trips/{tripId}/hold/{holdToken}
```

Lỗi: `SEAT_TAKEN`, `SEAT_NOT_FOUND`, `HOLD_EXPIRED`, `TOO_MANY_SEATS` (tối đa 5 chỗ/lần),
`TRIP_DEPARTED`, `TRIP_CANCELLED`.

### 2.6 Báo giá

```
POST /quote
body {
  "trip_id": "...",
  "seats": ["A05","A06"],
  "pickup_station_id": "...",
  "dropoff_station_id": "...",
  "promo_code": "FUTA10",
  "points_to_use": 5000,
  "round_trip": { "trip_id": "...", "seats": ["B01"] }
}
```

```json
{
  "lines": [
    { "label": "Giường A05", "amount": 290000 },
    { "label": "Giường A06", "amount": 290000 }
  ],
  "subtotal": 580000,
  "transfer_fee": 0,
  "discount": 58000,
  "points_discount": 5000,
  "insurance": 0,
  "total": 517000,
  "currency": "VND",
  "points_earn": 517,
  "promotion": { "code": "FUTA10", "label": "Giảm 10%" },
  "issues": [],
  "ready_to_checkout": true
}
```

`issues[]` dùng đúng cách của bản Highlands: mỗi vấn đề có `code`, `message`,
`severity` (`ERROR` chặn đặt, `WARN` chỉ cảnh báo).

---

## 3. Đặt vé

### 3.1 Tạo đơn

```
POST /api/v1/bookings            (cần đăng nhập, hoặc gửi thông tin khách)
body {
  "trip_id": "...",
  "hold_token": "...",
  "seats": ["A05","A06"],
  "pickup_station_id": "...",
  "dropoff_station_id": "...",
  "passengers": [
    { "seat": "A05", "name": "Nguyễn Minh Anh", "phone": "0900000201", "id_number": "" }
  ],
  "contact": { "name": "...", "phone": "...", "email": "..." },
  "promo_code": "FUTA10",
  "points_to_use": 5000,
  "transfer_request": { "address": "12 Lê Lợi, Quận 1", "latitude": 0, "longitude": 0 },
  "expected_total": 517000,
  "round_trip": { "trip_id": "...", "seats": ["B01"], "...": "..." }
}
```

- `expected_total` lệch so với backend → `409 PRICE_CHANGED`, kèm giá mới.
- Đơn chưa trả tiền **15 phút** thì tự hủy, chỗ được nhả.
- `transfer_request` là **xe trung chuyển** đón tại địa chỉ. Chỉ tuyến nào bật
  `supports_transfer` mới cho. Phí ở `transfer_fee`.

Trả về:

```json
{
  "id": "bk-...",
  "code": "011226-ABC1234",
  "status": "PENDING_PAYMENT",
  "payment_status": "PENDING",
  "total": 517000,
  "expires_at": "...",
  "checkout_url": "/thanh-toan/pay-...",
  "allowed_actions": ["PAY","CANCEL"],
  "trip": { ... }, "seats": [...], "pickup": {...}, "dropoff": {...},
  "tickets": [ { "seat": "A05", "passenger_name": "...", "qr_token": "..." } ]
}
```

**Mã đơn**: `ddMMyy-XXXNNNN` — 6 số ngày, gạch, 3 chữ in hoa, 4 số. Giống bản Highlands.

### 3.2 Trạng thái đơn

| status | Nghĩa |
|---|---|
| `PENDING_PAYMENT` | Chờ trả tiền |
| `CONFIRMED` | Đã trả tiền, có vé |
| `CHECKED_IN` | Phòng vé đã soát vé |
| `BOARDED` | Đã lên xe |
| `COMPLETED` | Đã đến |
| `CANCELLED` | Hủy |
| `EXPIRED` | Quá 15 phút không trả tiền |

`payment_status`: `PENDING`, `SUCCESS`, `FAILED`, `CANCELLED`, `EXPIRED`,
`REFUND_PENDING`, `REFUNDED`.

### 3.3 Thanh toán giả lập

Giống bản Highlands, dùng chung cách làm.

```
GET  /api/v1/payments/{paymentId}
POST /api/v1/payments/{paymentId}/simulate   body {"result":"SUCCESS"|"FAILED"|"CANCELLED"}
POST /api/v1/payments/webhooks               (webhook vào, có chữ ký HMAC)
```

Trang ví giả lập ở web: `/thanh-toan/:paymentId`. Phải trông như cổng MoMo.

### 3.4 Vé của tôi

```
GET  /api/v1/me/bookings?status=&page=&size=
GET  /api/v1/me/bookings/{code}
GET  /api/v1/bookings/{code}?phone=0900000201      (tra vé không cần đăng nhập)
POST /api/v1/me/bookings/{code}/cancel
POST /api/v1/me/bookings/{code}/change             body {"trip_id":"...","seats":[...]}
GET  /api/v1/me/bookings/{code}/ticket             vé điện tử, có QR
```

**Phí hủy** tính theo thời gian còn lại tới giờ xuất bến:

| Còn lại | Hoàn |
|---|---|
| > 24 giờ | 90% |
| 12–24 giờ | 70% |
| < 12 giờ | 0% |

Hủy xong trả `{"refund_amount":..., "refund_rate":0.9, "payment_status":"REFUND_PENDING"}`.

**Đổi chuyến**: chỉ khi còn > 24 giờ, cùng tuyến, phí đổi 20% giá vé. Lỗi
`CHANGE_TOO_LATE`, `CHANGE_DIFFERENT_ROUTE`.

---

## 4. Khách hàng

```
GET  /api/v1/me                       hồ sơ, hạng, điểm
PUT  /api/v1/me
GET  /api/v1/me/passengers            danh sách người đi hay dùng
POST /api/v1/me/passengers
GET  /api/v1/me/recent-searches       5 lần tìm gần nhất (origin, dest, date)
GET  /api/v1/me/recent-addresses      địa chỉ trung chuyển gần đây
GET  /api/v1/me/vouchers              ví voucher
GET  /api/v1/me/loyalty               điểm và lịch sử
GET  /api/v1/me/notifications         thông báo
POST /api/v1/me/notifications/{id}/read
POST /api/v1/me/notifications/read-all
```

Hạng thành viên: `MEMBER`, `SILVER`, `GOLD`, `DIAMOND`. Mỗi 1.000đ chi tiêu được 1 điểm.
1 điểm đổi được 1đ. Dùng tối đa 50% giá trị đơn.

Ưu đãi theo hạng: `GOLD` giảm 5% phí trung chuyển, `DIAMOND` miễn phí trung chuyển.

---

## 5. Mã giảm giá

```
GET  /api/v1/bus/promotions
GET  /api/v1/bus/promotions/{code}
POST /api/v1/quote                    (gửi promo_code để thử)
GET  /api/v1/bus/promo-suggestions    body/query: trip_id, seats, total
```

`promo-suggestions` trả danh sách mã **dùng được ngay** và mã **sắp đủ điều kiện**, kèm
câu "thêm bao nhiêu nữa thì giảm nhiều hơn". Giống mục 11 bản Highlands.

Phải có đủ các loại và đủ trạng thái để thử lỗi:

| Mã | Giảm | Điều kiện | Trạng thái |
|---|---|---|---|
| `FUTA10` | 10% | Đơn từ 200.000đ | ACTIVE |
| `GIAM50K` | 50.000đ | Đơn từ 500.000đ | ACTIVE |
| `NEWUSER` | 30% | Chỉ đơn đầu tiên | ACTIVE |
| `DALAT20` | 20% | Chỉ tuyến đi Đà Lạt | ACTIVE |
| `SLEEPER15` | 15% | Chỉ xe giường nằm | ACTIVE |
| `ROUNDTRIP` | 12% | Chỉ vé khứ hồi | ACTIVE |
| `GOLDONLY` | 10% | Chỉ hạng Vàng trở lên | ACTIVE |
| `NIGHTBUS` | 8% | Chỉ chuyến 18:00–23:59 | ACTIVE |
| `TETFUTA` | 100.000đ | — | UPCOMING (chưa tới ngày) |
| `HE2026` | 20% | — | EXPIRED (hết hạn) |
| `FLASH50` | 50% | — | EXHAUSTED (hết lượt) |

Mỗi điều kiện không đạt phải có **mã lỗi riêng**: `PROMO_MIN_TOTAL`,
`PROMO_FIRST_ORDER_ONLY`, `PROMO_ROUTE_ONLY`, `PROMO_BUS_TYPE_ONLY`,
`PROMO_ROUND_TRIP_ONLY`, `PROMO_TIER_ONLY`, `PROMO_TIME_WINDOW`, `PROMO_NOT_STARTED`,
`PROMO_EXPIRED`, `PROMO_EXHAUSTED`, `PROMO_NOT_FOUND`.

---

## 6. Phòng vé (vai trò STAFF)

Màn hình quầy vé `/quay/`.

```
GET  /api/v1/staff/me
GET  /api/v1/staff/trips?date=              chuyến hôm nay tại bến của mình
GET  /api/v1/staff/trips/{tripId}/manifest  danh sách khách
POST /api/v1/staff/checkin                  body {"code":"011226-ABC1234"} hoặc {"qr_token":"..."}
POST /api/v1/staff/bookings                 bán vé tại quầy (tiền mặt)
POST /api/v1/staff/trips/{tripId}/status    body {"status":"BOARDING"|"DEPARTED"|"ARRIVED"}
POST /api/v1/staff/seats/block              body {"trip_id":"...","seats":[...],"reason":"..."}
```

Soát vé trả `{"ok":true,"booking":{...},"seats":["A05"],"passenger_names":[...]}`.
Vé đã soát rồi → `409 ALREADY_CHECKED_IN`. Vé sai chuyến → `WRONG_TRIP`.

---

## 7. Tài xế (vai trò DRIVER)

Màn hình `/tai-xe/`, dùng được trên điện thoại (PWA).

```
GET  /api/v1/driver/me
GET  /api/v1/driver/trips/today
GET  /api/v1/driver/trips/{tripId}/manifest
POST /api/v1/driver/trips/{tripId}/status    BOARDING / DEPARTED / ARRIVED
POST /api/v1/driver/trips/{tripId}/board     body {"code":"..."} điểm danh khách lên xe
POST /api/v1/driver/trips/{tripId}/location  body {"latitude":..,"longitude":..}  gửi mỗi 10 giây
```

Vị trí xe để khách theo dõi. Khi chưa có GPS thật thì mô phỏng chạy dọc đường thật.

---

## 8. Theo dõi chuyến

```
GET /api/v1/bus/trips/{tripId}/track
```

```json
{
  "status": "DEPARTED",
  "bus_position": { "latitude": 0, "longitude": 0, "updated_at": "..." },
  "route_polyline": [[lat,lng], ...],
  "progress_percent": 42,
  "eta_minutes": 180,
  "next_stop": { "name": "...", "eta_minutes": 35 },
  "steps": [ { "label": "Đã xuất bến", "at": "...", "done": true } ]
}
```

Đường đi lấy từ **OSRM công khai** (không cần khóa), có cache ở backend. Lỗi OSRM thì
quay về đường chim bay × 1,3.

---

## 9. Đánh giá

```
GET  /api/v1/bus/routes/{routeId}/reviews
POST /api/v1/me/bookings/{code}/review   body {"rating":5,"comment":"...","tags":["Xe sạch","Tài xế thân thiện"]}
```

Chỉ đơn `COMPLETED` mới đánh giá được, mỗi đơn một lần.

---

## 10. Admin

Prefix `/api/v1/admin`. Màn hình `/admin/`.

```
GET    /dashboard                     KPI, doanh thu theo ngày, theo tuyến, tỷ lệ lấp chỗ
GET    /bookings?...                  lọc, phân trang
GET    /bookings/{code}
POST   /bookings/{code}/refund
CRUD   /stations  /routes  /route-stops  /bus-types  /buses  /trips  /promotions
POST   /trips/bulk                    sinh chuyến theo lịch (tuyến, giờ, khoảng ngày)
GET    /trips/{id}/seats
POST   /trips/{id}/cancel             hủy chuyến, tự hoàn tiền mọi vé
GET    /users  /users/{id}
GET    /reviews
GET    /settings  PUT /settings
POST   /uploads/image                 kiểm tra kích thước và magic bytes
POST   /reset                         nạp lại dữ liệu demo
GET    /webhooks  POST /webhooks  DELETE /webhooks/{id}
```

Dashboard phải có: tổng doanh thu, số vé, số khách, tỷ lệ lấp chỗ, biểu đồ doanh thu
theo ngày, top tuyến, top giờ chạy, tỷ lệ hủy.

---

## 11. Thông báo và webhook cho MiMi

### 11.1 Thông báo cho khách

Sinh thông báo khi: đặt vé xong, trả tiền xong, sắp tới giờ xuất bến (trước 2 giờ và
30 phút), xe đã xuất bến, xe sắp đến, chuyến bị hủy, hủy vé, hoàn tiền.

```
GET  /api/v1/me/notifications?unread=true
POST /api/v1/me/notifications/{id}/read
```

```json
{ "id":"...", "kind":"TRIP_SOON", "title":"Chuyến đi Đà Lạt khởi hành sau 2 giờ",
  "body":"Có mặt tại Bến xe Miền Đông mới trước 17:45.", "booking_code":"011226-ABC1234",
  "created_at":"...", "read_at":null }
```

### 11.2 Webhook đẩy sang MiMi

Admin đăng ký URL. Mỗi lần đơn đổi trạng thái thì đẩy một lần, có chữ ký HMAC-SHA256
ở header `X-Futa-Signature`, thử lại 3 lần nếu lỗi.

```json
{ "event":"booking.status_changed", "booking_code":"011226-ABC1234",
  "status":"CONFIRMED", "payment_status":"SUCCESS",
  "trip":{"id":"...","depart_at":"..."}, "occurred_at":"..." }
```

Sự kiện: `booking.created`, `booking.paid`, `booking.cancelled`,
`booking.status_changed`, `trip.departed`, `trip.arrived`, `trip.cancelled`,
`refund.completed`.

Bảng `webhook_delivery` lưu mọi lần đẩy: url, event, payload, http status, số lần thử.

### 11.3 Những gì MiMi cần — danh sách phải đủ

1. Tìm chuyến theo câu nói: điểm đi, điểm đến, ngày, số khách, khung giờ, loại xe.
2. Gợi ý tuyến phổ biến và giá thấp nhất khi khách chưa nói rõ.
3. Sơ đồ chỗ và chỗ còn trống, để MiMi đọc ra "còn 2 giường cạnh nhau tầng dưới".
4. Danh sách điểm lên và điểm xuống theo chuyến.
5. Giữ chỗ tạm, để MiMi xác nhận với khách rồi mới đặt.
6. Báo giá đầy đủ: giá chỗ, phí trung chuyển, giảm giá, điểm, tổng.
7. Gợi ý mã giảm, kèm "thêm bao nhiêu nữa".
8. Lần tìm gần đây và người đi hay dùng, để MiMi đặt lại nhanh.
9. Đặt vé, thanh toán, mã vé, QR.
10. Tra vé bằng mã + số điện thoại, không cần đăng nhập.
11. Hủy vé và biết trước số tiền hoàn.
12. Theo dõi xe trên bản đồ, giờ đến dự kiến.
13. Thông báo và webhook.

`docs/mimi-tool-schemas.json` liệt kê các tool cho adapter MiMi Agent. Tool **tạo đơn,
thanh toán, hủy vé và đổi chuyến buộc xác nhận người dùng trước**. Không đưa endpoint
`simulate` và `/admin/*` cho Agent.

---

## 12. Dữ liệu mẫu bắt buộc

| Thứ | Số lượng |
|---|---|
| Thành phố | 14 |
| Bến, văn phòng, trạm trung chuyển | 36 |
| Tuyến | 18 |
| Loại xe | 4 |
| Xe | 24 |
| Chuyến | 14 ngày tới, mỗi tuyến 4–8 chuyến/ngày |
| Mã giảm giá | 11 (bảng mục 5) |
| Khách | 3 |
| Phòng vé | 3 |
| Tài xế | 6 |
| Admin | 1 |
| Đơn mẫu | 12 (9 xong, 1 hủy, 1 chờ trả tiền, 1 đang đi) |
| Đánh giá | 10 |

Tuyến phải có cả tuyến dài và ngắn:

TP.HCM ↔ Đà Lạt, Cần Thơ, Nha Trang, Vũng Tàu, Đà Nẵng, Buôn Ma Thuột, Quy Nhơn,
Phan Thiết, Rạch Giá, Cà Mau, Tây Ninh, Bến Tre; Hà Nội ↔ Hải Phòng, Sa Pa;
Đà Nẵng ↔ Huế, Hội An; Đà Lạt ↔ Nha Trang.

Tài khoản thử:

| Vai trò | Số điện thoại | Mật khẩu |
|---|---|---|
| Admin | `0900000001` | `admin123` |
| Phòng vé | `0900000101`–`103` | `staff123` |
| Tài xế | `0900000201`–`206` | `driver123` |
| Khách | `0900000301` | `user123` (hạng Vàng, ~6.000 điểm, 5 đơn cũ) |
| Khách | `0900000302` | `user123` (hạng Member, 0 điểm, để thử `GOLDONLY`) |
| Khách | `0900000303` | `user123` (khách mới, để thử `NEWUSER`) |

---

## 13. Web

Một app, một cổng `5174`, bốn khu vực, phân quyền theo tài khoản sau khi đăng nhập:

| Đường dẫn | Ai vào |
|---|---|
| `/` | Khách |
| `/quay/` | Phòng vé (STAFF) |
| `/tai-xe/` | Tài xế (DRIVER) |
| `/admin/` | Admin |
| `/dang-nhap` | Một trang đăng nhập chung, xong tự chuyển theo vai trò |

Vào sai khu vực → trang 403.

### 13.1 Trang của khách

| Đường dẫn | Nội dung |
|---|---|
| `/` | Ô tìm chuyến (điểm đi, điểm đến, ngày, khứ hồi, số khách), tuyến phổ biến, khuyến mãi |
| `/tim-chuyen` | Danh sách chuyến + bộ lọc bên cạnh, đổi ngày nhanh |
| `/chuyen/:tripId` | Sơ đồ chỗ 2 tầng, chọn điểm lên/xuống, bản đồ, tiện nghi, chính sách |
| `/thanh-toan-ve` | Thông tin khách, mã giảm, dùng điểm, trung chuyển, tổng tiền |
| `/thanh-toan/:paymentId` | Cổng ví giả lập, trông như MoMo |
| `/ve/:code` | Vé điện tử: QR, chỗ, điểm lên, giờ, nút hủy, nút theo dõi |
| `/ve-cua-toi` | Lịch sử vé, lọc theo trạng thái |
| `/theo-doi/:code` | Bản đồ xe đang chạy, các mốc, giờ đến dự kiến |
| `/tra-ve` | Tra vé bằng mã + số điện thoại |
| `/khuyen-mai` | Mã giảm giá |
| `/thanh-vien` | Hạng, điểm, lịch sử điểm |
| `/tai-khoan` | Hồ sơ, người đi hay dùng |

### 13.2 Sơ đồ chỗ — phần khó nhất, phải làm giống thật

- Hai tầng, bật tắt bằng tab "Tầng dưới" / "Tầng trên".
- Mỗi chỗ là một ô vuông bo góc, có mã chỗ.
- Bốn màu: còn trống, đang chọn, đã bán, bị chặn. Có chú thích màu bên dưới.
- Bấm vào chỗ đã bán thì không chọn được, hiện gợi ý "Chỗ này đã có khách".
- Chọn quá 5 chỗ thì báo `TOO_MANY_SEATS`.
- Có đồng hồ đếm ngược thời gian giữ chỗ, hết thì nhả và báo cho khách.
- Dùng được trên điện thoại.

### 13.3 Bản đồ

Dùng lại nguyên cách của bản Highlands: `src/mapTiles.ts`, `src/mapBase.ts`,
`src/mapSovereignty.ts` (copy từ `D:\highland\frontend\src`).

**Bản đồ phải đúng chủ quyền Việt Nam.** Hoàng Sa và Trường Sa là của Việt Nam. Dữ liệu
OSM ghi sai, nên `mapSovereignty.ts` xóa ranh giới sai, bỏ tên biển của OSM và thêm nhãn
**BIỂN ĐÔNG**, **Quần đảo Hoàng Sa (Việt Nam)**, **Quần đảo Trường Sa (Việt Nam)**.
Tuyến xe chạy khắp nước nên chỗ này càng quan trọng. **Không được sửa file đó.**

### 13.4 Giao diện

Màu Phương Trang: cam `#f58220` và xanh dương đậm `#003d7a`, nền trắng. Nhãn
"Demo Sandbox" trên mọi trang. Phải có ảnh thật của xe và bến.

---

## 14. Không làm

- Không có AI, không có chat. MiMi lo phần đó.
- Không tính tiền ở web.
- Không dùng Docker để build app. Docker chỉ chạy container PostgreSQL.
- Không viết test (người dùng đã nói rõ).
