# Tích hợp MiMi với FUTA Bus Sandbox

Tài liệu dành cho đội MiMi AI. Đặc tả gốc là `docs/api-contract.md`; tài liệu này nói **thứ tự gọi API**, **cách đọc lỗi** và **nên nói gì với người dùng**. Schema tool cho adapter nằm ở `docs/mimi-tool-schemas.json`.

## 1. Sandbox này là gì, và không là gì

- Là môi trường giả lập đặt vé xe khách Phương Trang (FUTA Bus Lines), dựng theo luồng đặt vé qua ví MoMo. Có dữ liệu mẫu (14 thành phố, 36 bến, 18 tuyến, chuyến 14 ngày tới), API, web cho khách, phòng vé, tài xế và admin.
- **Không có AI, không có chat.** Phần AI thuộc về MiMi. Sandbox chỉ cung cấp dữ liệu và API.
- **Mọi giá tiền chỉ tính ở backend.** MiMi không tự cộng trừ. Đọc `total` từ báo giá và đọc nguyên văn cho người dùng.
- Thanh toán là **giả lập**. Không có tiền thật. Người dùng tự chọn kết quả trên trang ví giả lập (xem bước 6).
- Dữ liệu chỉ để thử. Admin có thể nạp lại dữ liệu demo (`POST /api/v1/admin/reset`); MiMi không gọi endpoint này.

| | |
|---|---|
| Base URL | `http://localhost:8081` |
| Prefix | `/api/v1` (API tra cứu chuyến nằm dưới `/api/v1/bus`) |
| Định dạng | JSON, trường `snake_case` |
| Tiền tệ | VND, số nguyên, không phần thập phân |
| Thời gian | ISO-8601 UTC (`2026-12-03T11:00:00Z`). Giờ địa phương là `Asia/Ho_Chi_Minh` (UTC+7): `11:00Z` = `18:00` |
| Lỗi | RFC 7807 (`application/problem+json`) kèm trường `code` |
| Swagger | `http://localhost:8081/swagger-ui.html` |
| Tìm kiếm | Không dấu: `can tho` khớp `Cần Thơ` |

### Xác thực và thời hạn token

```http
POST /api/v1/auth/login
{"phone":"0900000301","password":"user123"}
```
```json
{ "token": "eyJ...", "user": { "id": "u-...", "name": "Nguyễn Minh Anh", "phone": "0900000301",
  "role": "CUSTOMER", "tier": "GOLD", "points": 6000, "avatar_url": "/images/..." } }
```

Gửi `Authorization: Bearer <token>` cho mọi API `/me/*`. **Token sống 7 ngày** (lưu ở bảng `auth_session`). Khi nhận 401 thì đăng nhập lại.

| Cần đăng nhập | Không cần đăng nhập |
|---|---|
| `/me/*` (vé của tôi, hủy, đổi, vé điện tử, người đi hay dùng, tìm kiếm gần đây, thông báo, điểm) | Tìm chuyến, chi tiết chuyến, giữ chỗ, theo dõi xe, mã giảm giá, tra vé bằng mã + số điện thoại |
| Dùng điểm (`points_to_use`) | Tạo đơn: đăng nhập **hoặc** gửi đủ `contact` |

Header nên gửi: `X-Session-Id` (mã phiên MiMi) và `X-Request-Id` (mã truy vết). Lỗi trả lại `request_id` để truy log.

Không dùng cho MiMi: `/api/v1/admin/*`, `/api/v1/staff/*`, `/api/v1/driver/*`, `POST /api/v1/payments/{id}/simulate`.

## 2. Luồng gọi API cho một cuộc hội thoại đặt vé

Mọi `id` dưới đây (chuyến, bến, thanh toán) là **ví dụ minh họa**. Luôn lấy id thật từ response của bước trước.

Ví dụ hội thoại: "MiMi ơi, đặt giúp mình 2 giường đi Đà Lạt tối thứ Năm."

### Bước 0. Đăng nhập (một lần mỗi phiên)

Xem mục 1. Chưa đăng nhập vẫn tìm chuyến và giữ chỗ được; cần đăng nhập khi dùng điểm, đặt lại từ lịch sử, xem vé của tôi.

### Bước 1. Tìm chuyến (`search_trips`)

Nếu người dùng chưa nói rõ đi đâu: `GET /api/v1/bus/routes/popular` (`get_popular_routes`) trả 8–12 tuyến hay đi kèm giá thấp nhất. Nếu đã đăng nhập, `GET /api/v1/me/recent-searches` (`get_recent_searches`) cho 5 lần tìm gần nhất để hỏi "đi lại TP.HCM - Đà Lạt như lần trước nhé?".

```http
GET /api/v1/bus/trips?origin=TP.%20H%E1%BB%93%20Ch%C3%AD%20Minh&dest=%C4%90%C3%A0%20L%E1%BA%A1t&date=2026-12-03&passengers=2&bus_type=bt-sleeper-40&depart_from=18:00&depart_to=23:59&sort=price_asc
```
```json
{
  "outbound": {
    "date": "2026-12-03", "origin": "TP. Hồ Chí Minh", "dest": "Đà Lạt",
    "items": [
      { "id": "tr-rt-sg-dalat-20261203-1800",
        "depart_at": "2026-12-03T11:00:00Z", "arrive_at": "2026-12-03T18:00:00Z",
        "depart_local": "18:00", "arrive_local": "01:00", "duration_minutes": 420,
        "route": { "id": "rt-sg-dalat", "origin_city": "TP. Hồ Chí Minh", "dest_city": "Đà Lạt" },
        "bus_type": { "id": "bt-sleeper-40", "name": "Giường nằm 40 chỗ", "amenities": ["wifi","water"] },
        "price": 290000, "price_from": 290000, "seats_available": 17, "seats_total": 40,
        "pickup_count": 5, "dropoff_count": 4, "rating": 4.6, "review_count": 128 }
    ],
    "filters": { "bus_types": [{"id":"bt-sleeper-40","name":"Giường nằm 40 chỗ","count":3}],
                 "time_buckets": [{"id":"evening","label":"Tối 18:00–23:59","count":2}],
                 "price_min": 240000, "price_max": 420000 }
  }
}
```

- Khung giờ có 4 mốc cố định: `early` 00:00–04:59, `morning` 05:00–11:59, `afternoon` 12:00–17:59, `evening` 18:00–23:59.
- Khứ hồi: thêm `return_date`, response có thêm `inbound`.
- Chỉ đề xuất chuyến còn `seats_available` ≥ số khách và `status` chưa xuất bến.
- **Xác nhận với người dùng trước:** điểm đi, điểm đến, ngày, số khách. Nếu người dùng nói "tối thứ Năm", MiMi đổi ra ngày cụ thể và nói lại ("Thứ Năm 03/12, đúng không?").

### Bước 2. Chi tiết chuyến, điểm lên/xuống, sơ đồ chỗ (`get_trip_detail`, `get_seat_map`)

```http
GET /api/v1/bus/trips/tr-rt-sg-dalat-20261203-1800
```
```json
{
  "id": "tr-rt-sg-dalat-20261203-1800", "status": "SCHEDULED", "price": 290000,
  "depart_at": "2026-12-03T11:00:00Z", "arrive_at": "2026-12-03T18:00:00Z",
  "route": { "id": "rt-sg-dalat", "origin_city": "TP. Hồ Chí Minh", "dest_city": "Đà Lạt" },
  "bus": { "plate": "51B-123.45", "amenities": ["wifi","water","blanket","usb"] },
  "bus_type": { "id": "bt-sleeper-40", "name": "Giường nằm 40 chỗ", "deck_count": 2, "seat_count": 40 },
  "decks": [
    { "deck": 1, "label": "Tầng dưới", "rows": 7, "cols": 3,
      "seats": [
        { "code": "A04", "row": 2, "col": 1, "status": "SOLD",      "price": 290000 },
        { "code": "A05", "row": 2, "col": 2, "status": "AVAILABLE", "price": 290000 },
        { "code": "A06", "row": 2, "col": 3, "status": "AVAILABLE", "price": 290000 }
      ] },
    { "deck": 2, "label": "Tầng trên", "rows": 7, "cols": 3, "seats": [ "..." ] }
  ],
  "pickup_points":  [ { "station_id": "st-sg-mien-dong", "name": "Bến xe Miền Đông mới", "address": "...", "time_local": "17:30", "latitude": 10.8, "longitude": 106.7 } ],
  "dropoff_points": [ { "station_id": "st-dalat-ben-xe", "name": "Bến xe Đà Lạt", "time_local": "00:40", "latitude": 11.9, "longitude": 108.4 } ],
  "policy": { "cancel": "Hủy trước 24 giờ hoàn 90%. Từ 12 đến 24 giờ hoàn 70%. Dưới 12 giờ không hoàn.",
              "baggage": "Mỗi khách 1 kiện tối đa 20 kg.",
              "child": "Trẻ dưới 5 tuổi và dưới 1,2 m đi cùng người lớn không cần vé." }
}
```

- Mã chỗ: tầng 1 `A01`–`A20`, tầng 2 `B01`–`B20`, ghế ngồi `01`–`45`. Trạng thái: `AVAILABLE`, `HELD`, `SOLD`, `BLOCKED`. Chỉ `AVAILABLE` chọn được.
- Dùng `row`/`col`/`deck` để đọc "còn 2 giường cạnh nhau ở tầng dưới (A05, A06)". Hai chỗ cạnh nhau là cùng `deck`, cùng `row`, `col` liền kề.
- **Xác nhận với người dùng trước khi giữ chỗ:** chỗ cụ thể, **điểm lên** và **điểm xuống** (đọc tên và giờ `time_local`). Không tự chọn điểm lên thay người dùng.
- Tối đa 5 chỗ mỗi lần đặt.

### Bước 3. Giữ chỗ (`hold_seats`)

Chỉ gọi sau khi người dùng đã chọn chỗ.

```http
POST /api/v1/bus/trips/tr-rt-sg-dalat-20261203-1800/hold
{"seats":["A05","A06"]}
```
```json
{ "hold_token": "hold-9f3c2a", "seats": ["A05","A06"], "expires_at": "2026-12-01T03:20:00Z", "ttl_seconds": 600 }
```

Giữ **10 phút**. Gọi lại với `hold_token` cũ và danh sách chỗ mới để đổi chỗ. Muốn bỏ: `DELETE /api/v1/bus/trips/{trip_id}/hold/{hold_token}` (`release_hold`).
MiMi nói: "Mình đã giữ A05 và A06 cho bạn đến 10:20 (10 phút). Cần hoàn tất đặt vé trước giờ đó."

### Bước 4. Báo giá và gợi ý mã (`get_quote`, `suggest_promotions`)

```http
POST /api/v1/bus/quote
{"trip_id":"tr-rt-sg-dalat-20261203-1800","seats":["A05","A06"],
 "pickup_station_id":"st-sg-mien-dong","dropoff_station_id":"st-dalat-ben-xe",
 "promo_code":"FUTA10","points_to_use":5000}
```
```json
{
  "lines": [ {"label":"Giường A05","amount":290000}, {"label":"Giường A06","amount":290000} ],
  "subtotal": 580000, "transfer_fee": 0, "discount": 58000, "points_discount": 5000,
  "insurance": 0, "total": 517000, "currency": "VND", "points_earn": 517,
  "promotion": { "code": "FUTA10", "label": "Giảm 10%" },
  "issues": [], "ready_to_checkout": true
}
```

> Lưu ý đường dẫn: contract mục 2.6 viết `POST /quote` dưới `/api/v1/bus`, còn mục 5 viết `POST /api/v1/quote`. Tài liệu này dùng `/api/v1/bus/quote`. Nếu nhận 404 thì thử đường còn lại.

Gợi ý mã: `GET /api/v1/bus/promo-suggestions?trip_id=...&seats=A05,A06&total=580000` trả mã **dùng được ngay** và mã **sắp đủ điều kiện** kèm "thêm bao nhiêu nữa thì giảm nhiều hơn". MiMi nói: "Đang giảm được 58.000đ với FUTA10. Thêm 1 chỗ nữa thì áp được GIAM50K."

- Chỉ đọc tổng tiền khi `ready_to_checkout = true` (xem mục 3 về `issues[]`).
- Công thức: `total = subtotal + transfer_fee + insurance − discount − points_discount`. Chỉ để hiểu; luôn dùng `total` của server.
- Xe trung chuyển (`transfer_request`): chỉ tuyến có `supports_transfer`. Hạng `GOLD` giảm 5% phí trung chuyển, `DIAMOND` miễn phí.
- Điểm: mỗi 1.000đ chi tiêu được 1 điểm, 1 điểm đổi 1đ, dùng tối đa 50% giá trị đơn, cần đăng nhập.
- **Xác nhận với người dùng:** có dùng mã không (chỉ đề xuất mã `ACTIVE`), có dùng điểm không và bao nhiêu điểm, có cần xe trung chuyển không và địa chỉ đón.

### Bước 5. Tạo đơn (`create_booking`) — BẮT BUỘC xác nhận người dùng

Trước khi gọi, MiMi đọc lại **toàn bộ** và chờ người dùng đồng ý trong lượt hiện tại:

> "Mình xác nhận: TP.HCM → Đà Lạt, 18:00 ngày 03/12, giường A05 và A06, đón ở Bến xe Miền Đông mới 17:30, trả ở Bến xe Đà Lạt. Hành khách: Nguyễn Minh Anh, Nguyễn Gia Hân. Mã FUTA10 giảm 58.000đ, dùng 5.000 điểm. **Tổng 517.000đ.** Bạn đặt nhé?"

```http
POST /api/v1/bookings
Authorization: Bearer eyJ...
{
  "trip_id": "tr-rt-sg-dalat-20261203-1800", "hold_token": "hold-9f3c2a",
  "seats": ["A05","A06"],
  "pickup_station_id": "st-sg-mien-dong", "dropoff_station_id": "st-dalat-ben-xe",
  "passengers": [ {"seat":"A05","name":"Nguyễn Minh Anh","phone":"0900000301","id_number":""},
                  {"seat":"A06","name":"Nguyễn Gia Hân","phone":"0900000301","id_number":""} ],
  "contact": {"name":"Nguyễn Minh Anh","phone":"0900000301","email":"minhanh@example.com"},
  "promo_code": "FUTA10", "points_to_use": 5000,
  "expected_total": 517000
}
```
```json
{
  "id": "bk-7c21", "code": "011226-ABC1234",
  "status": "PENDING_PAYMENT", "payment_status": "PENDING",
  "total": 517000, "expires_at": "2026-12-01T03:30:00Z",
  "checkout_url": "/thanh-toan/pay-4b7e91",
  "allowed_actions": ["PAY","CANCEL"],
  "trip": { "...": "..." }, "seats": ["A05","A06"], "pickup": { "...": "..." }, "dropoff": { "...": "..." },
  "tickets": [ { "seat": "A05", "passenger_name": "Nguyễn Minh Anh", "qr_token": "..." } ]
}
```

- `expected_total` phải bằng đúng `total` vừa đọc. Lệch → `409 PRICE_CHANGED` kèm giá mới. MiMi báo giá mới, xin xác nhận lại, rồi gửi lại.
- Mã đơn dạng `ddMMyy-XXXNNNN` (`011226-ABC1234`: ngày 01/12/26, 3 chữ in hoa, 4 chữ số). Tra mã không phân biệt hoa thường.
- Mỗi chỗ cần một hành khách. Dùng `GET /api/v1/me/passengers` (`get_saved_passengers`) để điền nhanh, nhưng đọc lại cho người dùng xác nhận.
- Đơn **chưa trả tiền sau 15 phút tự hủy** (`expires_at`), chỗ được nhả.
- Đơn khứ hồi: thêm `round_trip` cùng dạng.
- Chưa thu tiền ở bước này.

### Bước 6. Thanh toán (`pay_booking`) — BẮT BUỘC xác nhận người dùng

Hỏi: "Bạn muốn thanh toán 517.000đ cho đơn 011226-ABC1234 bây giờ không? Mình sẽ gửi link ví MoMo giả lập, hạn 10:30."

Payment id là đoạn cuối của `checkout_url` (`pay-4b7e91`). Đọc trạng thái và đường dẫn:

```http
GET /api/v1/payments/pay-4b7e91
```

MiMi đưa link `http://localhost:5174/thanh-toan/pay-4b7e91` cho người dùng. **Người dùng tự chọn** Thành công, Thất bại hoặc Hủy trên trang đó. MiMi **không** gọi `/payments/{id}/simulate` (để mô hình không tự báo thanh toán thành công).

Sau khi đưa link, MiMi chờ webhook `booking.paid` hoặc đọc lại `GET /api/v1/me/bookings/011226-ABC1234`:

| `payment_status` | MiMi nói |
|---|---|
| `SUCCESS` (kèm `status = CONFIRMED`) | "Đặt vé thành công." Chỉ nói câu này khi thấy `SUCCESS`. |
| `PENDING` | "Mình chưa thấy thanh toán. Bạn còn đến 10:30." |
| `FAILED` | "Thanh toán không thành công. Bạn muốn thử lại không?" Đơn còn hạn thì mở lại link. |
| `CANCELLED` | "Bạn đã hủy thanh toán. Đơn vẫn giữ chỗ đến 10:30." |
| `EXPIRED` | Xem mục 5 (đơn hết hạn). |

**Không suy ra thành công** chỉ vì đã đưa link.

Các giá trị `payment_status`: `PENDING`, `SUCCESS`, `FAILED`, `CANCELLED`, `EXPIRED`, `REFUND_PENDING`, `REFUNDED`.
Các giá trị `status`: `PENDING_PAYMENT`, `CONFIRMED`, `CHECKED_IN`, `BOARDED`, `COMPLETED`, `CANCELLED`, `EXPIRED`.

### Bước 7. Vé điện tử (`get_ticket`, `lookup_booking_by_code`)

```http
GET /api/v1/me/bookings/011226-ABC1234/ticket
```

Có mã đơn, chỗ, hành khách, điểm lên, giờ và mã QR (`qr_token`; web vẽ mã QR ở `/ve/011226-ABC1234`). MiMi đọc: mã vé, giờ đi, điểm lên, chỗ ngồi, và nhắc có mặt sớm (thông báo nhắc khách có mặt trước giờ xuất bến 15 phút).

Tra vé **không cần đăng nhập** khi người dùng đọc mã và số điện thoại:

```http
GET /api/v1/bookings/011226-ABC1234?phone=0900000301
```

Sai số điện thoại hoặc sai mã: không lộ thông tin đơn.

### Bước 8. Theo dõi xe (`track_trip`)

```http
GET /api/v1/bus/trips/tr-rt-sg-dalat-20261203-1800/track
```
```json
{ "status": "DEPARTED",
  "bus_position": { "latitude": 11.2, "longitude": 107.9, "updated_at": "2026-12-03T14:02:10Z" },
  "route_polyline": [[10.8,106.7],[11.9,108.4]],
  "progress_percent": 42, "eta_minutes": 180,
  "next_stop": { "name": "Trạm dừng Bảo Lộc", "eta_minutes": 35 },
  "steps": [ {"label":"Đã xuất bến","at":"2026-12-03T11:04:00Z","done":true} ] }
```

MiMi đọc `progress_percent`, `eta_minutes` và `next_stop`. Web có bản đồ ở `/theo-doi/011226-ABC1234`. Chuyến chưa xuất bến thì `status` là `SCHEDULED` hoặc `BOARDING`, chưa có vị trí.

### Bước 9. Hủy vé (`cancel_booking`) — BẮT BUỘC xác nhận người dùng

1. Đọc `GET /api/v1/me/bookings/{code}`: kiểm tra `allowed_actions` có `CANCEL`, lấy `trip.depart_at` và `total`.
2. **Tính và nói số tiền hoàn TRƯỚC khi hủy** (xem bảng dưới). Contract không có endpoint xem trước số hoàn; MiMi tự tính theo bảng.
3. Chờ người dùng đồng ý, rồi gọi:

```http
POST /api/v1/me/bookings/011226-ABC1234/cancel
```
```json
{ "refund_amount": 465300, "refund_rate": 0.9, "payment_status": "REFUND_PENDING" }
```

| Thời gian còn lại đến giờ xuất bến | Hoàn |
|---|---|
| Trên 24 giờ | 90% |
| Từ 12 đến 24 giờ | 70% |
| Dưới 12 giờ | 0% (không hoàn) |

Ví dụ đơn 517.000đ, còn 2 ngày: hoàn 90% = **465.300đ**. Còn 18 giờ: 70% = **361.900đ**. Còn 5 giờ: **0đ**.

MiMi nói: "Đơn 011226-ABC1234 còn hơn 24 giờ nên được hoàn 90%, tức 465.300đ. Hủy rồi không hoàn tác được. Bạn chắc chắn hủy chứ?" Sau khi hủy: "Đã hủy. Khoản hoàn 465.300đ đang chờ xử lý (REFUND_PENDING)." Khi hoàn xong có thông báo và webhook `refund.completed`.

- Mốc đúng 24 giờ hoặc đúng 12 giờ: contract ghi "12–24 giờ hoàn 70%". Nếu đơn sát mốc, nói "khoảng" và dùng `refund_rate` trong response để báo con số cuối.
- Đơn chưa trả tiền (`PENDING_PAYMENT`) hủy không có gì để hoàn.
- Đơn đã `CHECKED_IN`, `BOARDED`, `COMPLETED` không còn `CANCEL` trong `allowed_actions`: không đề nghị hủy.
- Nếu `refund_amount` trong response khác con số MiMi đã nói, báo con số của server.

### Bước 10. Đổi chuyến (`change_booking`) — BẮT BUỘC xác nhận người dùng

Chỉ khi còn **trên 24 giờ**, **cùng tuyến**, phí đổi **20% giá vé**.

```http
POST /api/v1/me/bookings/011226-ABC1234/change
{"trip_id":"tr-rt-sg-dalat-20261204-2000","seats":["A05","A06"]}
```

Tìm chuyến mới bằng `search_trips`, xem sơ đồ chỗ, nói phí đổi và chuyến mới, chờ đồng ý. Lỗi: `CHANGE_TOO_LATE`, `CHANGE_DIFFERENT_ROUTE`, `SEAT_TAKEN`.

### Việc phụ MiMi hay cần

- Vé sắp tới / lịch sử: `GET /api/v1/me/bookings?status=CONFIRMED&page=0&size=20` (`list_my_bookings`). Phân trang trả `{items, page, size, total}`.
- Bến, văn phòng, trạm: `GET /api/v1/bus/stations?city=&kind=&q=` (`list_stations`), thành phố: `GET /api/v1/bus/cities`.
- Mã giảm: `GET /api/v1/bus/promotions` (`list_promotions`).
- Điểm, hạng: `GET /api/v1/me/loyalty`, `GET /api/v1/me`. Hạng: `MEMBER`, `SILVER`, `GOLD`, `DIAMOND`.

## 3. Đọc `issues[]` trong báo giá

Mỗi phần tử có dạng:

```json
{ "code": "SEAT_TAKEN", "message": "Chỗ A05 vừa có người khác giữ.", "severity": "ERROR" }
```

| Trường | Ý nghĩa |
|---|---|
| `code` | Mã máy đọc, ổn định. **Xử lý theo `code`**, không theo `message`. |
| `message` | Câu tiếng Việt, có thể đổi. Chỉ dùng làm gợi ý. |
| `severity` | `ERROR` chặn đặt vé. `WARN` chỉ cảnh báo, không chặn. |

Quy tắc đọc:

1. Có ít nhất một `ERROR` thì `ready_to_checkout = false`. MiMi **không đọc tổng tiền như giá cuối** và **không tạo đơn**. Giải quyết lỗi theo bảng mã lỗi (mục 4).
2. Chỉ có `WARN` thì vẫn đặt được. MiMi nói rõ cảnh báo rồi đọc `total`.
3. Không có `issues` và `ready_to_checkout = true` thì đọc `total` cho người dùng.
4. Gặp `code` lạ: coi `ERROR` là chặn, `WARN` là cảnh báo, đọc `message` cho người dùng.

**Phân loại dự kiến** (contract chỉ quy định hai mức `ERROR`/`WARN`, chưa liệt kê mã nào mức nào; đây là cách MiMi nên hiểu theo ý nghĩa):

| Chặn thanh toán (`ERROR`) | Chỉ cảnh báo (`WARN`) |
|---|---|
| `SEAT_TAKEN`, `SEAT_NOT_FOUND`, `HOLD_EXPIRED`, `TOO_MANY_SEATS`, `TRIP_DEPARTED`, `TRIP_CANCELLED` | Mã giảm không áp được: các mã `PROMO_*`. Báo giá vẫn tính được, chỉ không có giảm giá |

Với `PROMO_*`: nếu báo giá trả `discount = 0` và có `PROMO_*` trong `issues`, MiMi nói lý do và hỏi người dùng muốn tạo đơn không có mã hay chọn mã khác. Khi **tạo đơn** có `promo_code` sai, request bị từ chối bằng lỗi `PROMO_*` (mục 4).

## 4. Bảng mã lỗi

Lỗi là `application/problem+json`:

```json
{ "type": "about:blank", "title": "Seat already taken", "status": 409, "code": "SEAT_TAKEN",
  "detail": "Chỗ A05 vừa có người khác giữ.", "instance": "/api/v1/bookings", "request_id": "b3f1..." }
```

MiMi xử lý theo `code`. **Contract cố định HTTP status cho 3 mã** (`SEAT_TAKEN` 409, `PRICE_CHANGED` 409, `ALREADY_CHECKED_IN` 409); các status còn lại trong bảng là dự kiến theo mẫu bản Highlands. Đừng viết logic phụ thuộc vào status khi đã có `code`. Ngoài 22 mã dưới đây, backend có thể trả lỗi chung (400 dữ liệu sai, 401 chưa đăng nhập hoặc token hết hạn, 403 sai quyền, 404 không thấy, 5xx lỗi hệ thống). Gặp 401: đăng nhập lại. Gặp 5xx: xin lỗi và thử lại một lần.

### 4.1 Chỗ, giữ chỗ, chuyến

| Mã | HTTP | Ý nghĩa | MiMi nói với người dùng | Làm tiếp |
|---|---|---|---|---|
| `SEAT_TAKEN` | 409 | Chỗ vừa có người khác giữ hoặc mua | "Rất tiếc, chỗ A05 vừa có người khác đặt mất rồi." | Đọc lại sơ đồ (`get_seat_map`), đề xuất chỗ trống gần nhất hoặc chuyến khác; giữ lại chỗ còn lại nếu người dùng muốn. |
| `SEAT_NOT_FOUND` | 404 | Mã chỗ không có trong chuyến này | "Chuyến này không có chỗ B25. Mình xem lại sơ đồ nhé." | Đọc lại sơ đồ, hỏi lại mã chỗ. Xe 40 giường chỉ có `A01`–`A20`, `B01`–`B20`. |
| `HOLD_EXPIRED` | 409 | Thời gian giữ chỗ (10 phút) đã hết | "Thời gian giữ chỗ đã hết nên chỗ được nhả ra. Mình giữ lại giúp bạn nhé?" | Gọi lại `hold_seats` cho cùng chỗ; nếu `SEAT_TAKEN` thì đề xuất chỗ khác. Xin xác nhận lại trước khi tạo đơn. |
| `TOO_MANY_SEATS` | 422 | Quá 5 chỗ mỗi lần đặt | "Mỗi lần mình đặt tối đa 5 chỗ. Bạn muốn đặt 5 chỗ trước, rồi đặt tiếp phần còn lại?" | Chia thành hai đơn, hoặc bớt chỗ. |
| `TRIP_DEPARTED` | 409 | Chuyến đã xuất bến | "Chuyến này đã xuất bến rồi nên không đặt được." | Tìm chuyến sau trong ngày hoặc ngày kế tiếp (`search_trips`). |
| `TRIP_CANCELLED` | 409 | Chuyến bị hủy | "Chuyến này đã bị hủy. Xin lỗi bạn về sự bất tiện." | Đề xuất chuyến khác cùng tuyến. Nếu đơn đã trả tiền: hoàn tiền tự động, báo qua thông báo `refund.completed`. |

### 4.2 Giá và đơn

| Mã | HTTP | Ý nghĩa | MiMi nói | Làm tiếp |
|---|---|---|---|---|
| `PRICE_CHANGED` | 409 | `expected_total` lệch với backend; response kèm giá mới | "Giá vừa thay đổi: bây giờ tổng là {giá mới}đ (trước đó là {giá cũ}đ). Bạn vẫn muốn đặt chứ?" | Đọc giá mới trong response, xin xác nhận lại, gửi lại với `expected_total` mới. Không tự động chấp nhận. |
| `CHANGE_TOO_LATE` | 409 | Đổi chuyến khi còn dưới 24 giờ | "Vé này còn dưới 24 giờ nên không đổi chuyến được nữa." | Đề xuất hủy (nói số tiền hoàn theo bảng) rồi đặt vé mới, hoặc giữ nguyên. |
| `CHANGE_DIFFERENT_ROUTE` | 422 | Chuyến mới khác tuyến | "Chỉ đổi được sang chuyến cùng tuyến {tuyến}." | Tìm lại chuyến cùng tuyến; hoặc hủy và đặt mới nếu người dùng muốn tuyến khác. |
| `ALREADY_CHECKED_IN` | 409 | Vé đã được phòng vé soát (thường chỉ gặp ở phòng vé) | "Vé này đã được soát vé rồi nên không thao tác thêm được." | Không hủy, không đổi. Nếu người dùng bảo chưa đi, hướng dẫn liên hệ phòng vé. |
| `WRONG_TRIP` | 422 | Vé thuộc chuyến khác (thường chỉ gặp ở phòng vé, tài xế) | "Vé này không thuộc chuyến này. Bạn kiểm tra lại giờ và tuyến giúp mình." | Đọc `trip` của đơn (`get_booking`) và nói lại đúng chuyến, giờ, điểm lên. |

### 4.3 Mã giảm giá (đủ 11 mã `PROMO_*`)

Tất cả HTTP 422 (dự kiến). Trong báo giá chúng nằm ở `issues[]`. Mỗi điều kiện không đạt có mã lỗi riêng.

| Mã | Khi nào | MiMi nói | Làm tiếp |
|---|---|---|---|
| `PROMO_NOT_FOUND` | Mã không tồn tại | "Mình không tìm thấy mã {mã}. Bạn kiểm tra lại cách viết giúp mình?" | Gọi `list_promotions` hoặc `suggest_promotions`, đề xuất mã đang dùng được. |
| `PROMO_MIN_TOTAL` | Đơn chưa đủ giá trị tối thiểu (`FUTA10` từ 200.000đ, `GIAM50K` từ 500.000đ) | "Mã {mã} cần đơn từ {mức}đ, đơn của bạn mới {tổng}đ." | Đọc `suggest_promotions` để nói "thêm {x}đ nữa thì dùng được"; hoặc bỏ mã. |
| `PROMO_FIRST_ORDER_ONLY` | `NEWUSER` chỉ cho đơn đầu tiên; tài khoản đã có đơn | "Mã NEWUSER chỉ dành cho đơn đầu tiên, tài khoản của bạn đã có đơn trước đó." | Đề xuất mã khác dùng được (ví dụ `FUTA10`). |
| `PROMO_ROUTE_ONLY` | `DALAT20` chỉ cho tuyến đi Đà Lạt | "Mã DALAT20 chỉ áp cho tuyến đi Đà Lạt." | Bỏ mã hoặc đề xuất mã không giới hạn tuyến. |
| `PROMO_BUS_TYPE_ONLY` | `SLEEPER15` chỉ cho xe giường nằm | "Mã SLEEPER15 chỉ áp cho xe giường nằm." | Đề xuất chuyến giường nằm cùng tuyến nếu người dùng muốn mã này. |
| `PROMO_ROUND_TRIP_ONLY` | `ROUNDTRIP` chỉ cho vé khứ hồi | "Mã ROUNDTRIP chỉ áp cho vé khứ hồi." | Hỏi người dùng có muốn đặt thêm chiều về (`return_date`) không. |
| `PROMO_TIER_ONLY` | `GOLDONLY` chỉ cho hạng Vàng trở lên | "Mã GOLDONLY dành cho hạng Vàng trở lên, hạng của bạn hiện chưa đủ." | Không hứa nâng hạng. Đề xuất mã khác. |
| `PROMO_TIME_WINDOW` | `NIGHTBUS` chỉ cho chuyến khởi hành 18:00–23:59 | "Mã NIGHTBUS chỉ áp cho chuyến đi từ 18:00 đến 23:59." | Đề xuất chuyến tối cùng tuyến nếu người dùng muốn mã này. |
| `PROMO_NOT_STARTED` | Mã chưa tới ngày (`TETFUTA`, UPCOMING) | "Mã TETFUTA chưa đến thời gian áp dụng." | Đề xuất mã đang dùng được. |
| `PROMO_EXPIRED` | Mã hết hạn (`HE2026`, EXPIRED) | "Mã HE2026 đã hết hạn." | Đề xuất mã đang dùng được. |
| `PROMO_EXHAUSTED` | Mã hết lượt (`FLASH50`, EXHAUSTED) | "Mã FLASH50 đã hết lượt dùng." | Đề xuất mã đang dùng được. |

Quy tắc chung cho `PROMO_*`: nói lý do bằng một câu, **không tự đổi sang mã khác** mà không hỏi, và nhớ rằng tổng tiền phải đọc lại sau khi bỏ hoặc đổi mã.

Tổng cộng 22 mã: 6 mã chỗ/chuyến (mục 4.1), 5 mã giá/đơn (4.2), 11 mã `PROMO_*` (4.3).

## 5. Thời hạn giữ chỗ và đơn chưa trả tiền

| | Thời hạn | Cấu hình | Dấu hiệu hết hạn | MiMi làm gì |
|---|---|---|---|---|
| Giữ chỗ | **10 phút** (`ttl_seconds = 600`) | `SANDBOX_SEAT_HOLD_SECONDS` | `HOLD_EXPIRED` khi tạo đơn; chỗ trở lại `AVAILABLE` | Báo hết hạn, hỏi có giữ lại không, gọi lại `hold_seats`. Nếu `SEAT_TAKEN` thì xem lại sơ đồ và đề xuất chỗ khác. Xin xác nhận lại chỗ và giá trước khi tạo đơn. |
| Đơn chưa trả tiền | **15 phút** (`expires_at`) | `SANDBOX_BOOKING_EXPIRE_SECONDS` | `status = EXPIRED`, `payment_status = EXPIRED`; chỗ được nhả; thanh toán sau đó bị từ chối | Nói đơn đã hết hạn và không bị trừ tiền. Hỏi có đặt lại không. Chạy lại từ bước 3 (chỗ có thể đã mất), tạo đơn mới. **Không** tự tạo lại đơn khi chưa hỏi. |

Mẹo: sau khi tạo đơn, nói giờ hết hạn cụ thể ("trước 10:30") và, nếu người dùng im lặng, nhắc một lần trước khi hết hạn.

## 6. Thông báo và webhook

### 6.1 Thông báo trong ứng dụng

`GET /api/v1/me/notifications?unread=true` (cần Bearer). Đánh dấu đã đọc: `POST /api/v1/me/notifications/{id}/read` hoặc `/read-all`.

```json
{ "id": "...", "kind": "TRIP_SOON", "title": "Chuyến đi Đà Lạt khởi hành sau 2 giờ",
  "body": "Có mặt tại Bến xe Miền Đông mới trước 17:45.", "booking_code": "011226-ABC1234",
  "created_at": "2026-12-03T09:00:00Z", "read_at": null }
```

Sinh khi: đặt vé xong, trả tiền xong, sắp tới giờ xuất bến (trước 2 giờ và 30 phút), xe đã xuất bến, xe sắp đến, chuyến bị hủy, hủy vé, hoàn tiền. Dùng khi không chắc đã nhận đủ webhook (MiMi tạm tắt, webhook lỗi).

### 6.2 Webhook từ sandbox sang MiMi

Admin của sandbox (không phải MiMi) đăng ký URL nhận ở `POST /api/v1/admin/webhooks` (xem Swagger) hoặc ở màn Admin. Mỗi khi đơn hoặc chuyến đổi trạng thái, sandbox `POST` một lần tới URL đó.

```http
POST <url-đã-đăng-ký>
Content-Type: application/json
X-Futa-Signature: <HMAC-SHA256 của body thô, khóa là SANDBOX_WEBHOOK_SECRET>

{ "event": "booking.paid", "booking_code": "011226-ABC1234",
  "status": "CONFIRMED", "payment_status": "SUCCESS",
  "trip": { "id": "tr-rt-sg-dalat-20261203-1800", "depart_at": "2026-12-03T11:00:00Z" },
  "occurred_at": "2026-12-01T03:12:44Z" }
```

**Sự kiện:**

| `event` | Khi nào | MiMi nên |
|---|---|---|
| `booking.created` | Tạo đơn | (thường không cần nhắn) |
| `booking.paid` | Thanh toán thành công | "Thanh toán xong, vé 011226-ABC1234 đã xác nhận." |
| `booking.cancelled` | Đơn bị hủy hoặc hết hạn | Báo đơn đã hủy; nói số hoàn nếu có |
| `booking.status_changed` | Mọi lần đổi `status` (soát vé, lên xe, hoàn thành...) | Đọc `status` mới |
| `trip.departed` | Xe xuất bến | "Xe đã xuất bến", gợi ý theo dõi |
| `trip.arrived` | Xe đến nơi | "Xe đã đến", hỏi đánh giá |
| `trip.cancelled` | Chuyến bị hủy | Báo ngay, đề xuất chuyến khác, báo hoàn tiền |
| `refund.completed` | Hoàn tiền xong | "Khoản hoàn đã xử lý xong" |

**Kiểm tra chữ ký `X-Futa-Signature`:** tính `HMAC-SHA256` trên **đúng chuỗi byte body nhận được** (trước khi parse JSON) với khóa `SANDBOX_WEBHOOK_SECRET` (mặc định ở máy dev: `local-dev-webhook-secret`), đổi ra hex thường, rồi so sánh **hằng thời gian** với header. Chấp nhận cả dạng có tiền tố `sha256=`. Sai chữ ký: trả 401 và bỏ qua.

```python
import hmac, hashlib

def verify(raw_body: bytes, header: str, secret: str) -> bool:
    expected = hmac.new(secret.encode(), raw_body, hashlib.sha256).hexdigest()
    got = header.removeprefix("sha256=").strip().lower()
    return hmac.compare_digest(expected, got)
```

```js
const crypto = require('crypto');
function verify(rawBody /* Buffer */, header, secret) {
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const got = String(header || '').replace(/^sha256=/, '').trim().toLowerCase();
  return got.length === expected.length &&
         crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(got));
}
```

**Thử lại:** trả `2xx` để xác nhận (càng sớm càng tốt, xử lý nặng làm bất đồng bộ). Lỗi thì sandbox **thử lại 3 lần**. Khoảng cách giữa các lần và thời gian chờ tối đa chưa được quy định trong contract. Mọi lần đẩy được lưu ở bảng `webhook_delivery` (url, event, payload, http status, số lần thử), admin xem được. Có thể nhận trùng: dedupe theo `(booking_code, event, occurred_at)`. Trạng thái luôn lấy lại từ `GET /me/bookings/{code}`, đừng chỉ tin webhook.

## 7. Mười ba thứ MiMi cần (contract mục 11.3) và endpoint tương ứng

| # | MiMi cần | Endpoint | Tool |
|---|---|---|---|
| 1 | Tìm chuyến theo câu nói: đi, đến, ngày, số khách, khung giờ, loại xe | `GET /api/v1/bus/trips` | `search_trips` |
| 2 | Gợi ý tuyến phổ biến và giá thấp nhất | `GET /api/v1/bus/routes/popular` | `get_popular_routes` |
| 3 | Sơ đồ chỗ và chỗ còn trống | `GET /api/v1/bus/trips/{id}` (trường `decks`) | `get_seat_map` |
| 4 | Điểm lên và điểm xuống theo chuyến | `GET /api/v1/bus/trips/{id}` (`pickup_points`, `dropoff_points`) | `get_trip_detail` |
| 5 | Giữ chỗ tạm trước khi đặt | `POST /api/v1/bus/trips/{id}/hold`, `DELETE .../hold/{token}` | `hold_seats`, `release_hold` |
| 6 | Báo giá đầy đủ (giá chỗ, trung chuyển, giảm giá, điểm, tổng) | `POST /api/v1/bus/quote` | `get_quote` |
| 7 | Gợi ý mã giảm kèm "thêm bao nhiêu nữa" | `GET /api/v1/bus/promo-suggestions` | `suggest_promotions` |
| 8 | Tìm kiếm gần đây và người đi hay dùng | `GET /api/v1/me/recent-searches`, `GET /api/v1/me/passengers` | `get_recent_searches`, `get_saved_passengers` |
| 9 | Đặt vé, thanh toán, mã vé, QR | `POST /api/v1/bookings`, `GET /api/v1/payments/{id}`, `GET /api/v1/me/bookings/{code}/ticket` | `create_booking`, `pay_booking`, `get_ticket` |
| 10 | Tra vé bằng mã + số điện thoại, không đăng nhập | `GET /api/v1/bookings/{code}?phone=` | `lookup_booking_by_code` |
| 11 | Hủy vé và biết trước số tiền hoàn | `POST /api/v1/me/bookings/{code}/cancel` (số hoàn tính từ bảng mục 2, bước 9) | `cancel_booking` |
| 12 | Theo dõi xe trên bản đồ, giờ đến dự kiến | `GET /api/v1/bus/trips/{id}/track` | `track_trip` |
| 13 | Thông báo và webhook | `GET /api/v1/me/notifications`; webhook mục 6.2 | `list_notifications` |

Tool có `requires_user_confirmation: true`: `create_booking`, `pay_booking`, `cancel_booking`, `change_booking`. Không đưa cho Agent: `/payments/{id}/simulate`, `/admin/*`, `/staff/*`, `/driver/*`.

## 8. Tài khoản thử và mã giảm giá

### Tài khoản

| Vai trò | Số điện thoại | Mật khẩu | Ghi chú |
|---|---|---|---|
| Khách | `0900000301` | `user123` | Hạng Vàng, ~6.000 điểm, 5 đơn cũ. Dùng cho luồng đầy đủ, dùng điểm, `GOLDONLY` |
| Khách | `0900000302` | `user123` | Hạng Member, 0 điểm. Thử `PROMO_TIER_ONLY` (`GOLDONLY`) |
| Khách | `0900000303` | `user123` | Khách mới. Thử `NEWUSER` |
| Admin | `0900000001` | `admin123` | Không dùng cho MiMi |
| Phòng vé | `0900000101`–`103` | `staff123` | Không dùng cho MiMi |
| Tài xế | `0900000201`–`206` | `driver123` | Không dùng cho MiMi |

Admin key cho `/admin/*` ở máy dev: `local-dev-admin-key` (`SANDBOX_ADMIN_KEY`).

### Mười một mã giảm giá

| Mã | Giảm | Điều kiện | Trạng thái | Thử lỗi gì |
|---|---|---|---|---|
| `FUTA10` | 10% | Đơn từ 200.000đ | ACTIVE | Đơn dưới 200.000đ → `PROMO_MIN_TOTAL` |
| `GIAM50K` | 50.000đ | Đơn từ 500.000đ | ACTIVE | Đơn dưới 500.000đ → `PROMO_MIN_TOTAL` |
| `NEWUSER` | 30% | Chỉ đơn đầu tiên | ACTIVE | Dùng `0900000301` (đã có đơn) → `PROMO_FIRST_ORDER_ONLY`; dùng `0900000303` để thấy mã hoạt động |
| `DALAT20` | 20% | Chỉ tuyến đi Đà Lạt | ACTIVE | Tuyến khác → `PROMO_ROUTE_ONLY` |
| `SLEEPER15` | 15% | Chỉ xe giường nằm | ACTIVE | Xe ghế ngồi `bt-seat-45` → `PROMO_BUS_TYPE_ONLY` |
| `ROUNDTRIP` | 12% | Chỉ vé khứ hồi | ACTIVE | Vé một chiều → `PROMO_ROUND_TRIP_ONLY` |
| `GOLDONLY` | 10% | Hạng Vàng trở lên | ACTIVE | Dùng `0900000302` → `PROMO_TIER_ONLY` |
| `NIGHTBUS` | 8% | Chuyến 18:00–23:59 | ACTIVE | Chuyến sáng → `PROMO_TIME_WINDOW` |
| `TETFUTA` | 100.000đ | — | **UPCOMING (cố ý lỗi)** | Luôn `PROMO_NOT_STARTED` |
| `HE2026` | 20% | — | **EXPIRED (cố ý lỗi)** | Luôn `PROMO_EXPIRED` |
| `FLASH50` | 50% | — | **EXHAUSTED (cố ý lỗi)** | Luôn `PROMO_EXHAUSTED` |

**Ba mã cố ý hỏng** là `TETFUTA`, `HE2026`, `FLASH50`: chúng luôn lỗi bất kể đơn, để MiMi luyện câu báo lỗi. Tám mã còn lại hoạt động khi đủ điều kiện và trả lỗi riêng khi không đủ. Một mã không có trong danh sách (ví dụ `ABC123`) cho `PROMO_NOT_FOUND`.

## 9. Điểm chưa chốt trong contract (để đối chiếu khi backend xong)

Phần này ghi rõ chỗ tài liệu này **suy ra** thay vì sao chép từ contract. Backend (Worker A) có thể khác; cần rà lại khi chạy thử thật.

1. Đường dẫn báo giá: `/api/v1/bus/quote` (mục 2.6) hay `/api/v1/quote` (mục 5).
2. HTTP status của các mã lỗi ngoài `SEAT_TAKEN`, `PRICE_CHANGED`, `ALREADY_CHECKED_IN` (mục 4).
3. Mã nào ở mức `ERROR` hay `WARN` trong `issues[]`, và việc `PROMO_*` có chặn báo giá hay không (mục 3).
4. Cách lấy payment từ đơn: contract có `GET /payments/{paymentId}` và `checkout_url` dạng `/thanh-toan/pay-...`, nhưng không có endpoint tạo payment riêng. Tài liệu này coi payment id là đoạn cuối của `checkout_url`.
5. Không có endpoint xem trước số tiền hoàn; MiMi tự tính theo bảng.
6. Định dạng hex của `X-Futa-Signature` (có hay không tiền tố `sha256=`), khoảng cách giữa các lần thử lại webhook, timeout.
7. Nội dung body đăng ký webhook (`POST /admin/webhooks`): xem Swagger.
8. Tên tham số chính xác của `promo-suggestions` (contract ghi `trip_id`, `seats`, `total`, chưa nói là chuỗi phân tách bằng dấu phẩy).
