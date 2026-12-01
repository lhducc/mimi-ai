# API cho MiMi — FUTA Bus Sandbox

Tài liệu bàn giao cho **team MiMi**. Mọi ví dụ trong file này là **request và response thật**,
bắt từ hệ thống đang chạy ngày **2026-12-01**, không phải mẫu viết tay.

| | |
|---|---|
| Base URL | `http://localhost:8081` |
| Prefix | `/api/v1` |
| Swagger | `http://localhost:8081/swagger-ui.html` |
| OpenAPI JSON | `http://localhost:8081/v3/api-docs` |
| Tiền | VND, số nguyên, không phần thập phân |
| Thời gian | ISO-8601 UTC. Kèm `*_local` theo giờ `Asia/Ho_Chi_Minh` ở chỗ cần hiển thị |
| Lỗi | RFC 7807 + trường `code` |

---

## 1. Ranh giới trách nhiệm

**MiMi làm:** phần AI, hiểu câu nói của khách, hội thoại, giao diện chat.

**Chúng tôi làm:** dữ liệu và API. Không có AI, không có chat trong hệ thống này.

Mọi con số tiền **chỉ tính ở backend**. MiMi không được tự cộng trừ giá, giảm giá hay điểm.
Luôn gọi `POST /bus/quote` để lấy số thật.

---

## 2. Đăng nhập

```http
POST /api/v1/auth/login
Content-Type: application/json

{"phone":"0900000301","password":"user123"}
```

```json
{
  "token": "…",
  "user": {"id":"…","name":"Nguyễn Minh Anh","phone":"0900000301",
           "role":"CUSTOMER","tier":"GOLD","points":6000}
}
```

Gửi kèm mọi lời gọi cần đăng nhập:

```
Authorization: Bearer <token>
```

Token sống **7 ngày**. Hết hạn hoặc thiếu → `401 UNAUTHORIZED`.

4 vai trò: `CUSTOMER`, `STAFF`, `DRIVER`, `ADMIN`. MiMi chỉ dùng `CUSTOMER`.

---

## 3. Endpoint MiMi được dùng

### 3.1 Tra cứu — không cần đăng nhập

| Method | Đường dẫn | Dùng để |
|---|---|---|
| GET | `/bus/cities` | 18 thành phố, kèm số bến mỗi nơi |
| GET | `/bus/stations` | Bến, văn phòng, trạm trung chuyển. Lọc `city`, `kind`, `q` |
| GET | `/bus/stations/{id}` | Một bến |
| GET | `/bus/routes` | Tuyến. Lọc `origin`, `dest`, `q` |
| GET | `/bus/routes/popular` | 10 tuyến hay đi nhất, kèm giá thấp nhất và ảnh |
| GET | `/bus/routes/{routeId}/reviews` | Đánh giá tuyến |
| GET | `/bus/operators` | Nhà xe |
| GET | `/bus/operators/{id}` | Một nhà xe: ảnh, hướng dẫn lên xe, chính sách hủy |
| GET | `/bus/operators/{id}/reviews` | Đánh giá nhà xe |
| GET | `/bus/amenities` | 10 tiện nghi, kèm tên tiếng Việt và tên icon |
| GET | `/bus/trips` | **Tìm chuyến** |
| GET | `/bus/trips/{tripId}` | Chi tiết chuyến + **sơ đồ chỗ** + điểm lên/xuống |
| GET | `/bus/trips/{tripId}/track` | Theo dõi xe |
| GET | `/bus/promotions` | 11 mã giảm giá |
| GET | `/bus/promotions/{code}` | Một mã |
| GET | `/bus/promo-suggestions` | **Gợi ý mã cho giỏ** |

### 3.2 Giữ chỗ, báo giá, đặt vé

| Method | Đường dẫn | Cần đăng nhập | Phải xác nhận với khách trước |
|---|---|---|---|
| POST | `/bus/trips/{tripId}/hold` | Có | Không |
| DELETE | `/bus/trips/{tripId}/hold/{holdToken}` | Có | Không |
| POST | `/bus/quote` | Không bắt buộc | Không |
| POST | `/bookings` | Có | **Có** |
| GET | `/payments/{paymentId}` | Có | Không |
| GET | `/bookings/{code}?phone=…` | Không | Không |

`POST /api/v1/quote` là bí danh của `POST /api/v1/bus/quote`. Hai đường dẫn cho kết quả
giống nhau. Nên dùng `/bus/quote`.

### 3.3 Khách hàng — cần đăng nhập

| Method | Đường dẫn | Dùng để | Xác nhận trước |
|---|---|---|---|
| GET | `/me` | Hồ sơ, hạng, điểm | Không |
| PUT | `/me` | Sửa hồ sơ | Có |
| GET | `/me/bookings` | Lịch sử vé. Lọc `status`, `page`, `size` | Không |
| GET | `/me/bookings/{code}` | Chi tiết một đơn | Không |
| GET | `/me/bookings/{code}/ticket` | Vé điện tử, có QR | Không |
| POST | `/me/bookings/{code}/cancel` | **Hủy vé** | **Có** |
| POST | `/me/bookings/{code}/change` | **Đổi chuyến** | **Có** |
| POST | `/me/bookings/{code}/review` | Đánh giá | Có |
| GET | `/me/recent-searches` | 5 lần tìm gần nhất | Không |
| GET | `/me/recent-addresses` | Địa chỉ trung chuyển gần đây | Không |
| GET | `/me/passengers` | Người đi hay dùng | Không |
| POST | `/me/passengers` | Thêm người đi | Có |
| GET | `/me/loyalty` | Điểm và lịch sử | Không |
| GET | `/me/vouchers` | Ví voucher | Không |
| GET | `/me/notifications` | Thông báo. Lọc `unread=true` | Không |
| POST | `/me/notifications/{id}/read` | Đánh dấu đã đọc | Không |
| POST | `/me/notifications/read-all` | Đọc hết | Không |

### 3.4 KHÔNG mở cho MiMi Agent

| Đường dẫn | Vì sao |
|---|---|
| `POST /payments/{id}/simulate` | Giả lập trả tiền. Mở ra là Agent tự tiêu tiền của khách |
| `POST /payments/webhooks` | Chỉ dành cho cổng thanh toán gọi vào |
| `/api/v1/admin/**` | Quản trị. Xóa dữ liệu, hoàn tiền, nạp lại demo |
| `/api/v1/staff/**` | Phòng vé. Soát vé, bán vé tại quầy |
| `/api/v1/driver/**` | Tài xế |

---

## 4. Luồng hội thoại 10 bước

Mẫu dưới đây là bản ghi thật của một lần đặt vé chạy đầy đủ.

### Bước 1 — Tìm chuyến

```http
GET /api/v1/bus/trips?origin=TP.%20H%E1%BB%93%20Ch%C3%AD%20Minh
       &dest=%C4%90%C3%A0%20L%E1%BA%A1t&date=2026-12-05&passengers=2
```

Tham số:

| Tên | Bắt buộc | Ghi chú |
|---|---|---|
| `origin`, `dest` | Có | Tên thành phố, lấy từ `/bus/cities` |
| `date` | Có | `yyyy-MM-dd` |
| `return_date` | Không | Có thì trả thêm chặng `inbound` |
| `passengers` | Không | Mặc định 1 |
| `bus_type` | Không | Id loại xe |
| `depart_from`, `depart_to` | Không | Khung giờ `HH:mm` |
| `sort` | Không | `best` (mặc định), `depart`, `price_asc`, `price_desc`, `duration` |

Trả về (rút gọn):

```json
{
  "outbound": {
    "date": "2026-12-05",
    "origin": "TP. Hồ Chí Minh",
    "dest": "Đà Lạt",
    "top_picks": ["tr-rt-sg-dalat-20261205-0600"],
    "items": [
      {
        "id": "tr-rt-sg-dalat-20261205-0600",
        "depart_at": "2026-12-04T23:00:00Z",
        "arrive_at": "2026-12-05T05:15:00Z",
        "depart_local": "06:00",
        "arrive_local": "12:15",
        "duration_minutes": 375,
        "operator": {"id":"op-futa","name":"Phương Trang","short_name":"FUTA",
                     "rating":5.0,"review_count":1280,"is_featured":true},
        "route": {"id":"rt-sg-dalat","origin_city":"TP. Hồ Chí Minh","dest_city":"Đà Lạt",
                  "distance_km":268.4,"supports_transfer":true},
        "bus_type": {"id":"bt-sleeper-40","name":"Giường nằm 40 chỗ",
                     "seat_count":40,"deck_count":2,"amenities":["curtain","tv","…"]},
        "pickup_name": "Bến xe Miền Đông mới",
        "dropoff_name": "Bến xe liên tỉnh Đà Lạt",
        "price": 280000,
        "seats_available": 35,
        "seats_total": 40,
        "pickup_count": 5,
        "dropoff_count": 2,
        "points_earn": 280,
        "refund_badge": "Hoàn 90% nếu hủy trước 24 giờ",
        "promo_badge": {"code":"DALAT20","label":"Giảm 20% đi Đà Lạt"},
        "tags": ["FEATURED","CHEAPEST","FASTEST"],
        "is_top_pick": true
      }
    ],
    "filters": {
      "bus_types": [{"id":"bt-sleeper-40","name":"Giường nằm 40 chỗ","count":3}],
      "time_buckets": [{"id":"morning","label":"Sáng 05:00–11:59","count":1}],
      "price_min": 280000,
      "price_max": 290000
    }
  }
}
```

**MiMi đọc ra sao:** `top_picks` là chuyến nên gợi ý trước. `tags` cho biết vì sao:
`FEATURED` nhà xe tuyển chọn, `CHEAPEST` giá tốt nhất, `FASTEST` nhanh nhất,
`LAST_MINUTE` ưu đãi giờ chót.

`promo_badge` là mã giảm **tốt nhất mà chính khách đang đăng nhập dùng được** cho chuyến
đó. Gọi không kèm token thì trả mã công khai tốt nhất.

4 khung giờ cố định: `early` 00:00–04:59, `morning` 05:00–11:59,
`afternoon` 12:00–17:59, `evening` 18:00–23:59.

### Bước 2 — Đọc sơ đồ chỗ

```http
GET /api/v1/bus/trips/tr-rt-sg-dalat-20261205-0600
```

```json
{
  "id": "tr-rt-sg-dalat-20261205-0600",
  "status": "SCHEDULED",
  "operator": {"id":"op-futa","name":"Phương Trang","rating":5.0},
  "bus": {"plate":"51B-012.34","amenities":["curtain","tv","…"]},
  "bus_type": {"id":"bt-sleeper-40","name":"Giường nằm 40 chỗ","deck_count":2,"seat_count":40},
  "decks": [
    {"deck":1,"label":"Tầng dưới","rows":7,"cols":3,
     "seats":[{"code":"A01","row":1,"col":1,"status":"AVAILABLE","price":280000}]},
    {"deck":2,"label":"Tầng trên","rows":7,"cols":3,"seats":[…]}
  ],
  "pickup_points": [
    {"station_id":"st-sg-mien-dong","name":"Bến xe Miền Đông mới",
     "time_local":"05:30","latitude":10.8787,"longitude":106.8148,"kind":"BUS_STATION",
     "full_address":"501 Hoàng Hữu Nam, P. Long Bình, TP. Thủ Đức, TP. Hồ Chí Minh",
     "note":"Có mặt trước giờ xuất bến 30 phút. Mang theo mã đặt vé.",
     "fee":0,"fee_label":"Miễn phí",
     "min_passengers":1,"min_passengers_label":"Đón từ 1 hành khách trở lên"}
  ],
  "dropoff_points": [ … ],
  "policy": {"cancel":"…","baggage":"…","child":"…"}
}
```

`status` của chỗ: `AVAILABLE` còn trống, `HELD` người khác đang giữ, `SOLD` đã bán,
`BLOCKED` nhà xe chặn. Chỉ `AVAILABLE` mới chọn được.

**MiMi nói ra sao:** dùng `deck`, `row`, `col` để biết chỗ nào cạnh nhau, rồi nói
"còn 2 giường cạnh nhau tầng dưới, A01 và A02".

**Trạm trung chuyển có phí.** Điểm `kind = TRANSFER` có `fee` lớn hơn 0 (hiện tại
60.000đ). Phí này **được tính vào tổng tiền**, nên phải nói cho khách biết trước.

### Bước 3 — Giữ chỗ

**Phải giữ chỗ trước khi đặt**, nếu không hai khách chọn trùng chỗ.

```http
POST /api/v1/bus/trips/tr-rt-sg-dalat-20261205-0600/hold
Authorization: Bearer <token>

{"seats":["A01","A02"]}
```

```json
{"hold_token":"hold-zq2ow3w9o3","seats":["A01","A02"],
 "expires_at":"2026-12-01T09:06:42Z","ttl_seconds":600}
```

Giữ **600 giây (10 phút)**. Đổi danh sách chỗ thì gọi lại kèm `hold_token` cũ.

Bỏ giữ: `DELETE /bus/trips/{tripId}/hold/{holdToken}`.

Tối đa **5 chỗ** một lần.

### Bước 4 — Gợi ý mã giảm

```http
GET /api/v1/bus/promo-suggestions?trip_id=tr-rt-sg-dalat-20261205-0600&seats=A01,A02
Authorization: Bearer <token>
```

```json
{
  "subtotal": 560000,
  "items": [
    {"promotion":{"code":"DALAT20","label":"Giảm 20% đi Đà Lạt",
                  "kind":"PERCENT","value":20,"max_discount":150000,"state":"ACTIVE"},
     "usable": true, "discount": 112000},
    {"promotion":{"code":"SLEEPER15","label":"Giảm 15% xe giường nằm",
                  "kind":"PERCENT","value":15,"max_discount":100000,"state":"ACTIVE"},
     "usable": true, "discount": 84000}
  ]
}
```

Mã chưa đủ điều kiện có `usable: false`, kèm `reason_code`, `reason`, và `upsell` nếu chỉ
thiếu tiền — ví dụ "Thêm 40.000đ nữa để giảm thêm 30.000đ".

**MiMi nên chủ động gợi ý mã có `discount` cao nhất trong nhóm `usable: true`.**

### Bước 5 — Báo giá

```http
POST /api/v1/bus/quote
Authorization: Bearer <token>

{"trip_id":"tr-rt-sg-dalat-20261205-0600",
 "seats":["A01","A02"],
 "pickup_station_id":"st-sg-mien-dong",
 "dropoff_station_id":"st-dl-da-lat",
 "promo_code":"FUTA10"}
```

```json
{
  "lines": [{"label":"Giường A01","amount":280000},{"label":"Giường A02","amount":280000}],
  "subtotal": 560000,
  "transfer_fee": 0,
  "discount": 56000,
  "points_discount": 0,
  "insurance": 0,
  "total": 504000,
  "currency": "VND",
  "points_earn": 504,
  "points_available": 0,
  "promotion": {"code":"FUTA10","label":"Giảm 10%"},
  "issues": [],
  "ready_to_checkout": true
}
```

Tham số thêm: `points_to_use` (dùng điểm, tối đa 50% đơn), `round_trip` (chặng về).

**Đọc `total` của bước này rồi nói cho khách. Không tự tính.**

### Bước 6 — Đặt vé

**Phải xác nhận với khách trước.** Đọc lại: tuyến, giờ, chỗ, điểm lên, điểm xuống,
tổng tiền.

```http
POST /api/v1/bookings
Authorization: Bearer <token>

{"trip_id":"tr-rt-sg-dalat-20261205-0600",
 "hold_token":"hold-zq2ow3w9o3",
 "seats":["A01","A02"],
 "pickup_station_id":"st-sg-mien-dong",
 "dropoff_station_id":"st-dl-da-lat",
 "promo_code":"FUTA10",
 "passengers":[{"seat":"A01","name":"Nguyễn Minh Anh","phone":"0900000301"},
               {"seat":"A02","name":"Nguyễn Minh Anh","phone":"0900000301"}],
 "contact":{"name":"Nguyễn Minh Anh","phone":"0900000301"},
 "expected_total":504000}
```

```json
{
  "id": "bk-7v7xkr6z",
  "code": "011226-JXL3267",
  "status": "PENDING_PAYMENT",
  "payment_status": "PENDING",
  "total": 504000,
  "expires_at": "…",
  "checkout_url": "/thanh-toan/pay-298yimkn",
  "allowed_actions": ["PAY","CANCEL"],
  "seats": ["A01","A02"],
  "tickets": [
    {"seat":"A01","passenger_name":"Nguyễn Minh Anh",
     "qr_token":"qr-57wqknbfleh1o9zj53pu98gm",
     "qr_payload":"FUTA|011226-JXL3267|A01|qr-57wqknbfleh1o9zj53pu98gm",
     "checked_in": false, "boarded": false}
  ],
  "pickup": { … }, "dropoff": { … }, "trip": { … }
}
```

| Trường | Ghi chú |
|---|---|
| `code` | **Mã đặt vé**, dạng `ddMMyy-XXXNNNN`. Đây là thứ khách đọc và nhà xe soát |
| `expected_total` | Lệch so với backend → `409 PRICE_CHANGED`, kèm giá mới |
| `checkout_url` | Id thanh toán là phần sau dấu `/` cuối, ở đây là `pay-298yimkn` |
| `qr_payload` | Nội dung in vào mã QR |
| `transfer_request` | Tùy chọn: `{"address":"…","latitude":…,"longitude":…}` để xin xe trung chuyển |
| `round_trip` | Tùy chọn, chặng về |

Đơn không trả tiền trong **900 giây (15 phút)** thì tự hủy và nhả chỗ.

### Bước 7 — Thanh toán

Trả tiền thật diễn ra ở cổng ví. MiMi **không gọi endpoint giả lập**.

MiMi chỉ:
1. Đưa `checkout_url` cho khách, hoặc chuyển khách sang cổng ví.
2. Hỏi trạng thái: `GET /api/v1/payments/{paymentId}`.
3. Đọc `payment_status` của đơn.

### Bước 8 — Vé điện tử

```http
GET /api/v1/me/bookings/011226-JXL3267/ticket
Authorization: Bearer <token>
```

Trả về đơn đầy đủ, `status: CONFIRMED`, `payment_status: SUCCESS`, và `tickets[]` kèm
`qr_payload` từng chỗ.

Khách chưa đăng nhập cũng tra được bằng mã và số điện thoại:

```http
GET /api/v1/bookings/011226-JXL3267?phone=0900000301
```

### Bước 9 — Theo dõi chuyến

```http
GET /api/v1/bus/trips/{tripId}/track
```

```json
{
  "status": "SCHEDULED",
  "route_polyline": [[10.87879,106.81487],[10.87924,106.8143], "… 700 điểm"],
  "progress_percent": 0,
  "eta_minutes": 5538,
  "next_stop": {"name":"Bến xe Miền Đông mới","eta_minutes":5133},
  "steps": [
    {"label":"Mở cửa đón khách","at":"2026-12-04T22:30:00Z","done":false},
    {"label":"Đã xuất bến","at":"2026-12-04T23:00:00Z","done":false}
  ]
}
```

Khi xe đang chạy (`status: DEPARTED`) còn có `bus_position` với vị trí hiện tại.

`route_polyline` là **đường đi thật trên phố**, lấy từ OSRM, không phải đường chim bay.

`status` của chuyến: `SCHEDULED`, `BOARDING`, `DEPARTED`, `ARRIVED`, `CANCELLED`.

### Bước 10 — Hủy vé

**Phải nói trước số tiền hoàn.** Số đó nằm sẵn trên đơn, trường `refund_preview`:

```json
"refund_preview": {"refund_rate": 0.9, "refund_amount": 453600}
```

`refund_preview` chỉ có khi đơn đang `CONFIRMED` và chưa tới giờ đi.

Sau khi khách đồng ý:

```http
POST /api/v1/me/bookings/011226-JXL3267/cancel
Authorization: Bearer <token>
```

Trả về đơn với `status: CANCELLED`, `payment_status: REFUND_PENDING`, và
`refund_amount`, `refund_rate` là số **thật đã chốt**.

---

## 5. Đọc `issues[]` của báo giá

`POST /bus/quote` **luôn trả 200**, kể cả khi mã giảm sai. Vấn đề nằm trong `issues[]`:

```json
"issues": [{"code":"PROMO_EXPIRED","message":"Mã HE2026 đã hết hạn.","severity":"WARN"}]
```

| `severity` | Nghĩa | MiMi làm gì |
|---|---|---|
| `ERROR` | **Chặn đặt vé**. `ready_to_checkout` là `false` | Nói lý do, sửa xong mới đặt |
| `WARN` | Chỉ cảnh báo. Vẫn đặt được | Nói nhẹ rồi đi tiếp |

Mọi mã `PROMO_*` đều là `WARN`: mã không dùng được thì bỏ qua, giá tính như không có mã.
Lỗi về chỗ và chuyến là `ERROR`.

Luôn kiểm `ready_to_checkout` trước khi gọi `POST /bookings`.

---

## 6. Bảng mã lỗi

Mọi lỗi theo RFC 7807, có trường `code`. Ví dụ thật:

```json
{"type":"about:blank","title":"Not found","status":404,
 "detail":"Chuyến này không có chỗ ZZ99.",
 "instance":"/api/v1/bus/trips/tr-…/hold",
 "code":"SEAT_NOT_FOUND",
 "request_id":"f20e29c2-641b-4478-bee8-0dd8f603df0f"}
```

**Xử lý theo `code`, không theo `status` và không theo `detail`.** `detail` là câu tiếng
Việt có thể đưa thẳng cho khách, nhưng có thể đổi lời.

### 6.1 Chỗ và chuyến

| `code` | HTTP | Nghĩa | MiMi nên nói | Làm gì tiếp |
|---|---|---|---|---|
| `SEAT_TAKEN` | 409 | Chỗ vừa có người khác giữ | "Chỗ A05 vừa có người khác giữ rồi." | Tải lại sơ đồ chỗ, mời chọn chỗ khác |
| `SEAT_NOT_FOUND` | 404 | Chuyến không có chỗ đó | "Xe này không có chỗ A05." | Đọc lại sơ đồ chỗ |
| `HOLD_EXPIRED` | 422 | Hết 10 phút giữ chỗ | "Hết thời gian giữ chỗ." | Giữ chỗ lại từ đầu |
| `TOO_MANY_SEATS` | 422 | Quá 5 chỗ | "Một lần chỉ đặt được tối đa 5 chỗ." | Giảm số chỗ |
| `TRIP_DEPARTED` | 422 | Xe đã xuất bến | "Chuyến này đã chạy rồi." | Tìm chuyến khác |
| `TRIP_CANCELLED` | 422 | Chuyến bị hủy | "Chuyến này đã bị hủy." | Tìm chuyến khác |

### 6.2 Giá và đơn

| `code` | HTTP | Nghĩa | MiMi nên nói | Làm gì tiếp |
|---|---|---|---|---|
| `PRICE_CHANGED` | 409 | Giá đổi giữa lúc báo giá và đặt | "Giá vừa thay đổi, giờ là X." | Báo giá lại, xác nhận lại, rồi đặt |
| `PAYMENT_EXPIRED` | 409 | Quá 15 phút không trả tiền | "Đơn đã hết hạn thanh toán." | Đặt lại |
| `CHANGE_TOO_LATE` | 422 | Dưới 24 giờ, không đổi được | "Chỉ đổi chuyến được khi còn trên 24 giờ." | Gợi ý hủy thay vì đổi |
| `CHANGE_DIFFERENT_ROUTE` | 422 | Đổi sang tuyến khác | "Chỉ đổi sang chuyến cùng tuyến." | Chọn chuyến cùng tuyến |
| `VALIDATION_ERROR` | 400 | Dữ liệu gửi lên sai | Đọc `detail` | Sửa rồi gọi lại |

### 6.3 Mã giảm giá — đều là `WARN` trong `issues[]`

| `code` | Nghĩa | MiMi nên nói |
|---|---|---|
| `PROMO_NOT_FOUND` | Không có mã này | "Không có mã này." |
| `PROMO_EXPIRED` | Hết hạn | "Mã đã hết hạn." |
| `PROMO_NOT_STARTED` | Chưa tới ngày | "Mã chưa tới ngày dùng." |
| `PROMO_EXHAUSTED` | Hết lượt | "Mã đã hết lượt." |
| `PROMO_MIN_TOTAL` | Chưa đủ mức tối thiểu | "Đơn cần từ X trở lên." Gợi ý thêm chỗ |
| `PROMO_FIRST_ORDER_ONLY` | Chỉ đơn đầu tiên | "Mã chỉ dành cho khách đặt lần đầu." |
| `PROMO_ROUTE_ONLY` | Chỉ tuyến khác | "Mã chỉ dùng cho tuyến khác." |
| `PROMO_BUS_TYPE_ONLY` | Chỉ loại xe khác | "Mã chỉ dùng cho loại xe khác." |
| `PROMO_ROUND_TRIP_ONLY` | Chỉ vé khứ hồi | "Mã chỉ dùng cho vé khứ hồi." |
| `PROMO_TIER_ONLY` | Cần hạng cao hơn | "Mã dành cho hạng Vàng trở lên." |
| `PROMO_TIME_WINDOW` | Chỉ khung giờ khác | "Mã chỉ dùng cho chuyến giờ khác." |

### 6.4 Quyền

| `code` | HTTP | Nghĩa |
|---|---|---|
| `UNAUTHORIZED` | 401 | Thiếu token hoặc token hết hạn. Đăng nhập lại |
| `FORBIDDEN` | 403 | Tài khoản không có quyền vào khu vực đó |
| `INVALID_CREDENTIALS` | 401 | Sai số điện thoại hoặc mật khẩu |

### 6.5 Soát vé — không mở cho Agent, ghi cho đủ

| `code` | HTTP | Nghĩa |
|---|---|---|
| `ALREADY_CHECKED_IN` | 409 | Vé đã soát rồi |
| `WRONG_TRIP` | 422 | Vé không thuộc chuyến đang soát |

---

## 7. Thời gian chờ

| Thứ | Thời gian | Hết thì sao |
|---|---|---|
| Giữ chỗ | **600 giây** | Nhả chỗ. Gọi lại là `HOLD_EXPIRED` |
| Đơn chưa trả tiền | **900 giây** | Đơn sang `EXPIRED`, nhả chỗ |
| Token đăng nhập | **7 ngày** | `401 UNAUTHORIZED` |

Hai số đầu đọc được từ `GET /api/v1/admin/settings`, nhưng MiMi không có quyền đó. Dùng
`ttl_seconds` trong kết quả giữ chỗ và `expires_at` trong đơn.

**MiMi nên làm:** đọc `expires_at`, đếm ngược cho khách thấy, và nhắc trước khi hết.

---

## 8. Bảng hoàn tiền

| Còn lại tới giờ xuất bến | Hoàn |
|---|---|
| Trên 24 giờ | **90%** |
| 12 đến 24 giờ | **70%** |
| Dưới 12 giờ | **0%** |

Đừng tự tính. Đọc `refund_preview.refund_amount` trên đơn rồi nói con số đó.

---

## 9. Trạng thái đơn

| `status` | Nghĩa |
|---|---|
| `PENDING_PAYMENT` | Chờ trả tiền |
| `CONFIRMED` | Đã trả tiền, có vé |
| `CHECKED_IN` | Phòng vé đã soát |
| `BOARDED` | Đã lên xe |
| `COMPLETED` | Đã đến |
| `CANCELLED` | Hủy |
| `EXPIRED` | Quá 15 phút không trả tiền |

| `payment_status` | Nghĩa |
|---|---|
| `PENDING` | Chưa trả |
| `SUCCESS` | Đã trả |
| `FAILED` | Trả thất bại, trả lại được |
| `CANCELLED` | Khách hủy ở cổng ví |
| `EXPIRED` | Hết hạn |
| `REFUND_PENDING` | Đang hoàn tiền |
| `REFUNDED` | Đã hoàn |

`allowed_actions` trên đơn cho biết làm được gì: `PAY`, `CANCEL`, `CHANGE`, `TRACK`,
`REVIEW`.

---

## 10. Thông báo

```http
GET /api/v1/me/notifications?unread=true
Authorization: Bearer <token>
```

```json
{
  "unread": 6,
  "items": [
    {"id":"nt-mvupqq3fd5","kind":"BOOKING_PAID",
     "title":"Thanh toán thành công",
     "body":"Vé 011226-JXL3267 đã được xác nhận. Tổng 504.000đ.",
     "booking_code":"011226-JXL3267",
     "created_at":"2026-12-01T08:56:42Z","read_at":null}
  ]
}
```

`kind` quan sát được: `BOOKING_CREATED`, `BOOKING_PAID`, `TRIP_SOON`, `TRIP_DEPARTED`,
`BOOKING_CANCELLED`, `REFUND_COMPLETED`.

Đánh dấu đã đọc: `POST /me/notifications/{id}/read` hoặc `/read-all`.

---

## 11. Webhook đẩy sang MiMi

Admin đăng ký URL của MiMi qua `POST /api/v1/admin/webhooks`. Mỗi lần đơn đổi trạng thái,
hệ thống **đẩy một lần** tới URL đó.

```http
POST <url cua MiMi>
Content-Type: application/json
X-Futa-Signature: sha256=<hex>

{"event":"booking.status_changed",
 "booking_code":"011226-JXL3267",
 "status":"CONFIRMED",
 "payment_status":"SUCCESS",
 "trip":{"id":"tr-…","depart_at":"2026-12-04T23:00:00Z"},
 "occurred_at":"2026-12-01T08:56:42Z"}
```

Sự kiện: `booking.created`, `booking.paid`, `booking.cancelled`,
`booking.status_changed`, `trip.departed`, `trip.arrived`, `trip.cancelled`,
`refund.completed`.

**Kiểm chữ ký.** HMAC-SHA256 trên **toàn bộ thân request**, khóa là
`SANDBOX_WEBHOOK_SECRET`. So sánh theo kiểu không lệ thuộc thời gian.

```python
import hashlib, hmac
expected = "sha256=" + hmac.new(secret.encode(), raw_body, hashlib.sha256).hexdigest()
ok = hmac.compare_digest(expected, request.headers["X-Futa-Signature"])
```

```javascript
const crypto = require('crypto');
const expected = 'sha256=' + crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
const ok = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig));
```

Thử lại **3 lần** nếu MiMi trả lỗi hoặc không trả lời. Sau đó đánh dấu thất bại.

Một sự kiện có thể tới **hai lần**. MiMi phải chịu được trùng: xử lý theo
`booking_code` + `status`, không cộng dồn.

---

## 12. 13 thứ MiMi cần — map sang endpoint

| # | MiMi cần | Endpoint |
|---|---|---|
| 1 | Tìm chuyến theo câu nói | `GET /bus/trips` |
| 2 | Gợi ý tuyến phổ biến khi khách chưa nói rõ | `GET /bus/routes/popular` |
| 3 | Sơ đồ chỗ và chỗ còn trống | `GET /bus/trips/{id}` → `decks[]` |
| 4 | Điểm lên và điểm xuống | `GET /bus/trips/{id}` → `pickup_points[]`, `dropoff_points[]` |
| 5 | Giữ chỗ tạm để xác nhận với khách | `POST /bus/trips/{id}/hold` |
| 6 | Báo giá đầy đủ | `POST /bus/quote` |
| 7 | Gợi ý mã giảm kèm "thêm bao nhiêu nữa" | `GET /bus/promo-suggestions` |
| 8 | Lần tìm gần đây và người đi hay dùng | `GET /me/recent-searches`, `GET /me/passengers` |
| 9 | Đặt vé, thanh toán, mã vé, QR | `POST /bookings`, `GET /payments/{id}`, `GET /me/bookings/{code}/ticket` |
| 10 | Tra vé bằng mã và số điện thoại, không cần đăng nhập | `GET /bookings/{code}?phone=…` |
| 11 | Hủy vé và biết trước tiền hoàn | `refund_preview` trên đơn, rồi `POST /me/bookings/{code}/cancel` |
| 12 | Theo dõi xe trên bản đồ, giờ đến dự kiến | `GET /bus/trips/{id}/track` |
| 13 | Thông báo và webhook | `GET /me/notifications` và webhook mục 11 |

---

## 13. Tài khoản thử

| Vai trò | Số điện thoại | Mật khẩu | Đặc điểm |
|---|---|---|---|
| Khách | `0900000301` | `user123` | Hạng **GOLD**, 6.000 điểm tích lũy, có vé cũ |
| Khách | `0900000302` | `user123` | Hạng **MEMBER**, 0 điểm. Dùng để thử `GOLDONLY` báo lỗi |
| Khách | `0900000303` | `user123` | Khách mới. Dùng để thử `NEWUSER` chạy đúng |
| Admin | `0900000001` | `admin123` | Chỉ để quản trị, không mở cho Agent |
| Phòng vé | `0900000101`–`103` | `staff123` | Không mở cho Agent |
| Tài xế | `0900000201`–`206` | `driver123` | Không mở cho Agent |

Hạng thành viên: `MEMBER` → `SILVER` → `GOLD` → `DIAMOND`.
Mỗi 1.000đ chi tiêu được 1 điểm. 1 điểm đổi 1đ. Dùng tối đa **50%** giá trị đơn.

---

## 14. 11 mã giảm giá

Đọc trực tiếp từ hệ thống đang chạy:

| Mã | Trạng thái | Nội dung | Dùng để thử |
|---|---|---|---|
| `FUTA10` | ACTIVE | Giảm 10% | Trường hợp chạy đúng |
| `DALAT20` | ACTIVE | Giảm 20% đi Đà Lạt, tối đa 150.000đ | Mã theo tuyến |
| `SLEEPER15` | ACTIVE | Giảm 15% xe giường nằm, tối đa 100.000đ | Mã theo loại xe |
| `GIAM50K` | ACTIVE | Giảm 50.000đ | Mã tiền cố định, cần đơn từ 500.000đ |
| `NEWUSER` | ACTIVE | Giảm 30% đơn đầu tiên | Chạy với `0900000303`, lỗi với `0900000301` |
| `GOLDONLY` | ACTIVE | Ưu đãi hạng Vàng | Chạy với `0900000301`, lỗi với `0900000302` |
| `ROUNDTRIP` | ACTIVE | Giảm 12% vé khứ hồi | Lỗi khi đặt một chiều |
| `NIGHTBUS` | ACTIVE | Giảm 8% chuyến đêm | Mã theo khung giờ |
| `TETFUTA` | **UPCOMING** | Lì xì Tết 100.000đ | **Cố ý hỏng** → `PROMO_NOT_STARTED` |
| `HE2026` | **EXPIRED** | Hè 2026 giảm 20% | **Cố ý hỏng** → `PROMO_EXPIRED` |
| `FLASH50` | **EXHAUSTED** | Flash sale 50% | **Cố ý hỏng** → `PROMO_EXHAUSTED` |

Ba mã cuối để MiMi tập nói câu báo lỗi. Chúng sẽ không bao giờ dùng được.

---

## 15. Dữ liệu mẫu hiện có

| Thứ | Số |
|---|---|
| Thành phố | 18 |
| Bến, văn phòng, trạm trung chuyển | 36 |
| Tuyến | 18 |
| Nhà xe | 1 (Phương Trang) |
| Loại xe | 4 |
| Xe | 24 |
| Chuyến | khoảng 1.300, trong 14 ngày tới |
| Chỗ | khoảng 53.000 |
| Mã giảm | 11 |
| Đơn mẫu | 12 |
| Đánh giá | 10 |

Tuyến dùng để thử: `rt-sg-dalat` (TP.HCM → Đà Lạt) có 3 chuyến mỗi ngày,
giá 280.000–290.000đ, xe giường nằm 40 chỗ 2 tầng, 5 điểm lên, 2 điểm xuống.

---

## 16. Những điều MiMi phải nhớ

1. **Không tự tính tiền.** Luôn đọc `total` từ `/bus/quote`.
2. **Giữ chỗ trước khi đặt.** Và nhớ chỗ chỉ giữ được 10 phút.
3. **Xử lý theo `code`**, không theo `status`, không theo `detail`.
4. **Xác nhận với khách** trước khi đặt vé, trả tiền, hủy vé, đổi chuyến.
5. **Nói trước số tiền hoàn** bằng `refund_preview`, trước khi gọi hủy.
6. **Kiểm `ready_to_checkout`** và `issues[]` có `severity: ERROR` trước khi đặt.
7. **Webhook có thể tới hai lần.** Xử lý trùng không được cộng dồn.
8. **Nói rõ phí trung chuyển** khi khách chọn điểm `kind = TRANSFER`.
9. **Không gọi** `/payments/{id}/simulate`, `/admin/**`, `/staff/**`, `/driver/**`.
10. Mọi tiền là **VND số nguyên**. Thời gian là **UTC**, có kèm `*_local` theo giờ Việt Nam.

---

## 17. Chỗ chưa làm, để MiMi biết trước

| Chưa có | Ảnh hưởng |
|---|---|
| Giới hạn số lần gọi API | Chưa có. Đừng dựa vào nó để thử tải |
| Hoàn tiền thật | Hủy vé chỉ đặt `REFUND_PENDING`. Không có tiền nào chuyển đi |
| Nhiều nhà xe | Chỉ có Phương Trang. `GET /bus/operators` luôn trả 1 dòng |
| Bảo hiểm chuyến đi | Trường `insurance` luôn là 0 |
| `min_passengers` khác 1 | Mọi điểm lên hiện là 1 |
| Đánh giá của khách làm đổi điểm nhà xe | Không. Hai bảng riêng |

Danh sách endpoint đầy đủ và chính xác nhất luôn là `http://localhost:8081/v3/api-docs`.
Nếu file này lệch với đó, tin Swagger.

---

## 18. File kèm theo

| File | Nội dung |
|---|---|
| `docs/mimi-tool-schemas.json` | **26 tool** cho adapter MiMi Agent. Mỗi tool có JSON-Schema tham số, method, path và cờ `requires_user_confirmation`. Mọi đường dẫn đã đối chiếu với `/v3/api-docs` |
| `docs/api-contract.md` | Đặc tả đầy đủ 14 mục, gồm cả phần phòng vé, tài xế, admin |
| `docs/api-contract-15-momo-parity.md` | Phần làm giống app MoMo: nhà xe, thẻ chuyến, điểm đón/trả |
| `docs/SEED-IDS.md` | Id chuẩn: 18 tuyến, 36 bến, 4 loại xe, 11 mã giảm |

4 tool có `requires_user_confirmation: true` — bắt buộc hỏi khách trước:
`create_booking`, `pay_booking`, `cancel_booking`, `change_booking`.

---

## 19. Đã kiểm chứng

| Việc | Kết quả |
|---|---|
| Số endpoint trong API | 75 |
| Số tool trong file schema | 26, mọi đường dẫn đều tồn tại thật |
| Mẫu request/response trong file này | 33 lời gọi thật, chạy ngày 2026-12-01 |
| Luồng đặt vé | Chạy đủ: tìm → giữ chỗ → báo giá → đặt → trả tiền → vé QR → hủy hoàn 90% |
| Mã lỗi đã bắt được thật | `SEAT_NOT_FOUND` 404, `TOO_MANY_SEATS` 422, `PROMO_NOT_FOUND` 404, `PROMO_EXPIRED`, `PROMO_ROUND_TRIP_ONLY`, `UNAUTHORIZED` 401, `FORBIDDEN` 403 |
