# Mục 15 — Làm giống app MoMo thật

Phần bổ sung cho `docs/api-contract.md`. Người dùng gửi 6 ảnh chụp luồng đặt vé xe thật
trên MoMo và yêu cầu app của ta phải có đủ.

So sánh ảnh thật với app hiện tại, đây là những chỗ **thiếu**. Làm hết.

---

## 15.1 Nhà xe (`operator`) — THỰC THỂ MỚI, chưa có

App thật hiện "Phương Trang ★ 5/5", bấm vào ra bảng "Thông tin xe" 4 tab. Ta chưa có
khái niệm nhà xe, chỉ có loại xe.

Bảng `operator`:

| Trường | Kiểu | Ghi chú |
|---|---|---|
| id | string | `op-futa` |
| name | string | "Phương Trang" |
| short_name | string | "FUTA" |
| logo_url | string | `/images/operators/op-futa-logo.png` |
| rating | number | 0–5, một chữ số thập phân |
| review_count | int | |
| gallery | string[] | 4–6 ảnh: xe ngoài, nội thất, giường, buồng lái |
| boarding_guide | string[] | 3 dòng, xem 15.1.1 |
| cancel_policy | string | |
| hotline | string | `1900 6067` |
| is_featured | bool | "Nhà xe tuyển chọn" |

`route` và `trip` thêm `operator_id`. Mọi chuyến trong dữ liệu mẫu thuộc `op-futa`.
Thêm 2 nhà xe nữa cho có so sánh: `op-thanhbuoi` (Thành Bưởi), `op-kumho` (Kumho Samco).

### 15.1.1 Hướng dẫn lên xe

Ảnh thật ghi đúng 3 dòng:

```
Quét mã QR trong vé điện tử để lên xe.
Hoặc dùng mã đặt vé đổi vé tại quầy.
Liên hệ 1900 6067 nếu có nhu cầu trung chuyển.
```

### 15.1.2 Tiện nghi — phải có nhãn tiếng Việt và icon

Hiện ta trả mã trần (`wifi`, `water`). App thật hiện tên tiếng Việt kèm icon.

Thêm endpoint:

```
GET /api/v1/bus/amenities
```
→ `{"items":[{"code":"wifi","label":"Wifi miễn phí","icon":"wifi"}, ...]}`

Danh sách bắt buộc, đúng chữ như app thật:

| code | label | icon |
|---|---|---|
| `curtain` | Rèm kéo | curtain |
| `tv` | Ti vi | tv |
| `charger` | Cáp sạc điện thoại | plug |
| `headphone` | Jack cắm tai nghe nhạc riêng mỗi giường | headphone |
| `wifi` | Wifi miễn phí | wifi |
| `water` | Nước uống miễn phí | water |
| `blanket` | Chăn đắp | blanket |
| `toilet` | Nhà vệ sinh trên xe | toilet |
| `usb` | Cổng sạc USB | usb |
| `pillow` | Gối nằm | pillow |

Loại xe giường nằm phải có đủ 10 tiện nghi. Ghế ngồi có ít hơn.

### 15.1.3 API nhà xe

```
GET /api/v1/bus/operators
GET /api/v1/bus/operators/{id}
GET /api/v1/bus/operators/{id}/reviews
```

---

## 15.2 Thẻ chuyến ở trang kết quả — thiếu 6 thứ

Ảnh thật, mỗi thẻ có:

| Thứ | Ta có chưa | Việc |
|---|---|---|
| Giờ đi — thời gian — giờ đến | Có | — |
| **Tên bến đi và bến đến** (Mien Tay → Thanh Phu) | **Thiếu** | thêm `pickup_name`, `dropoff_name` vào thẻ chuyến |
| Giá | Có | — |
| "Còn 34 chỗ" | Có (`seats_available`) | — |
| Nhà xe + ★ 5/5 | **Thiếu** | thêm `operator` vào thẻ chuyến |
| Loại xe ("Limousine") | Có | — |
| **"Hoàn 100% nếu đổi kế hoạch"** | **Thiếu** | thêm `refund_badge` |
| **"+23 Xu"** (điểm nhận được) | **Thiếu** | thêm `points_earn` |
| **Nhãn mã giảm: "Nhập NEWBUS Bạn mới giảm 6%"** | **Thiếu** | thêm `promo_badge` |
| **Nhãn "Nhà xe tuyển chọn", "Ưu đãi giờ chót"** | **Thiếu** | thêm `tags[]` |

Thẻ chuyến (`TripSummary`) thêm:

```json
{
  "operator": { "id": "op-futa", "name": "Phương Trang", "short_name": "FUTA",
                "logo_url": "...", "rating": 5.0, "review_count": 1280, "is_featured": true },
  "pickup_name": "Bến xe Miền Tây",
  "dropoff_name": "Bến xe Cầu Kè",
  "points_earn": 23,
  "refund_badge": "Hoàn 100% nếu đổi kế hoạch",
  "promo_badge": { "code": "NEWUSER", "label": "Bạn mới giảm 30%" },
  "tags": ["FEATURED", "LAST_MINUTE"],
  "is_top_pick": true
}
```

`tags` nhận: `FEATURED` (Nhà xe tuyển chọn), `LAST_MINUTE` (Ưu đãi giờ chót),
`CHEAPEST` (Giá tốt nhất), `FASTEST` (Nhanh nhất).

`refund_badge` chỉ gắn khi chuyến còn trên 24 giờ (hoàn 90% trở lên).

`promo_badge` là mã giảm tốt nhất mà khách **đang đăng nhập** dùng được cho chuyến đó.
Khách chưa đăng nhập thì lấy mã công khai tốt nhất.

### 15.2.1 Mục "Lựa chọn hàng đầu"

Ảnh thật tách 2 mục: **Lựa chọn hàng đầu** (1–2 chuyến) và **Tất cả vé**.

`GET /bus/trips` thêm vào mỗi chặng:

```json
"top_picks": ["tr-...", "tr-..."]
```

Chọn tối đa 2 chuyến: một của nhà xe `is_featured` có giá tốt nhất, một nhanh nhất.

### 15.2.2 Sắp xếp "Theo gợi ý tốt nhất"

`sort` thêm giá trị `best` và là **mặc định**. Xếp theo điểm: nhà xe tuyển chọn, đánh giá
cao, giá thấp, còn nhiều chỗ, giờ chạy hợp lý.

---

## 15.3 Điểm đón và điểm trả — thiếu 5 thứ

Ảnh thật, mỗi điểm đón có:

| Thứ | Ta có chưa |
|---|---|
| Giờ + tên bến | Có |
| **Địa chỉ đầy đủ** (395 Kinh Dương Vương, P.An Lạc, Q.Bình Tân, TP.HCM) | Thiếu, ta chỉ trả `address` ngắn |
| **"Lưu ý quan trọng"** mở ra được | Thiếu |
| **"Miễn phí"** | Thiếu |
| **"Đón từ 1 hành khách trở lên"** | Thiếu |
| **Nút "Bản đồ"** | Thiếu |

`StopPoint` thêm:

```json
{
  "full_address": "395 Kinh Dương Vương, P. An Lạc, Q. Bình Tân, TP. Hồ Chí Minh",
  "note": "Có mặt trước giờ xuất bến 30 phút. Mang theo mã đặt vé.",
  "fee": 0,
  "fee_label": "Miễn phí",
  "min_passengers": 1,
  "min_passengers_label": "Đón từ 1 hành khách trở lên"
}
```

`fee` lớn hơn 0 thì `fee_label` ghi số tiền. Trạm trung chuyển (`kind = TRANSFER`) có phí.

---

## 15.4 Web khách — sửa 4 trang

### 15.4.1 Trang chủ `/`

Thêm, theo ảnh 1:

- Banner ưu đãi trên cùng, có ảnh.
- Dòng nhắc mã: "🛵 Nhập `THU4XE` mỗi thứ 4".
- Điểm đi và điểm đến ghi kèm "- Việt Nam", có đường kẻ dọc nối hai ô và nút đổi chiều hình tròn bên phải.
- Ngày ghi dạng "Thứ 4, 02/12/2026", bên cạnh là công tắc **Khứ hồi**.
- Dưới nút Tìm kiếm là 3 nhãn tin cậy: "Hỗ trợ 24/7", "18 bến toàn quốc", "Mua trước trả sau".

### 15.4.2 Trang kết quả `/tim-chuyen`

- Dải ngày dạng tab: "T3 - 01/12", "T4 - 02/12", … 5 ngày, ngày đang xem gạch chân.
- Hàng nút: "Theo gợi ý tốt nhất ▾", "Bộ lọc ▾", "Nhà xe tuyển chọn".
- Mục **Lựa chọn hàng đầu** trước, viền nổi, rồi mục **Tất cả vé**.
- Thẻ chuyến hiện đủ 10 thứ ở 15.2, kèm nhãn màu ở góc trên trái.
- Nút (i) góc dưới phải mỗi thẻ, mở bảng "Thông tin xe".

### 15.4.3 Trang chọn chỗ `/chuyen/:tripId`

Sửa theo ảnh 3, 4, 5:

- Đầu trang: tuyến, giờ đi — giờ đến, ngày.
- Hàng nhà xe: logo, tên, ★ đánh giá, link **"Thông tin xe"** bên phải.
- **Hai nút lớn "Chọn điểm đón ▾" và "Chọn điểm trả ▾"** nằm TRƯỚC sơ đồ chỗ, mỗi nút
  hiện điểm đang chọn hoặc "--".
- Chú thích màu đúng chữ app thật: "Đã bán" (xám), "Đang chọn" (hồng),
  "Giường nằm 230.000đ" (viền xanh).
- **Hai tầng vẽ CẠNH NHAU, không dùng tab.** Mỗi tầng một khung, ghi "Tầng 1" / "Tầng 2",
  tầng 1 có icon vô lăng góc trên trái. Màn hình hẹp thì xếp dọc.
- Thanh dưới cùng cố định: "Chưa chọn ghế" hoặc danh sách chỗ, tổng tiền, nút **Tiếp tục**.

**Bảng "Thông tin xe"** (ảnh 4) mở từ dưới lên, 4 tab:

| Tab | Nội dung |
|---|---|
| Nhà xe | logo, tên, dải 4 ảnh, khung "Hướng dẫn lên xe" 3 dòng, danh sách **Tiện ích** có icon, nút "Xem thêm N tiện ích" |
| Đánh giá | điểm trung bình, số lượt, danh sách đánh giá |
| Chính sách huỷ | bảng hoàn tiền 90/70/0% |
| Điểm đón/trả | 2 tab con, danh sách điểm |

**Bảng "Chọn điểm đón/trả"** (ảnh 5) mở từ dưới lên, 2 tab Điểm đón / Điểm trả. Mỗi điểm:
giờ + tên in đậm, địa chỉ đầy đủ, khung "Lưu ý quan trọng" mở ra được, "Miễn phí" màu
xanh, "Đón từ 1 hành khách trở lên" màu đỏ, nút "Bản đồ" mở bản đồ. Nút dưới cùng
**"Xác nhận điểm đón"**.

### 15.4.4 Trang thanh toán `/thanh-toan-ve`

Sửa theo ảnh 6:

- **Thanh giữ chỗ trên cùng**: nền vàng nhạt, "⏰ Đang giữ chỗ…" bên trái, đồng hồ
  "09:56" màu cam bên phải. Hết thời gian thì đổi màu và báo.
- Khối **Thông tin chuyến đi** vẽ dạng **đường thời gian dọc**: giờ + ngày bên trái, một
  đường kẻ dọc có điểm tròn ở trên và icon xe ở dưới, tên bến in đậm và địa chỉ đầy đủ bên
  phải. Giữa hai đầu ghi thời gian đi ("5 tiếng 00 phút").
- Dòng "Chỗ đã đặt: 01 (Mã: A06)".
- Khối **Thông tin liên hệ**: tên, số điện thoại, email, có nút bút chì để sửa.
- Dòng điều khoản: "Bằng cách nhấn Thanh toán, bạn đồng ý với Điều khoản & Chính sách…".
- Thanh dưới cùng: "Tổng tiền" và số tiền màu cam, dưới là "Nhận N Xu".
- Hai nút: nút phụ bên trái (ví trả sau, chữ nhỏ 2 dòng) và nút **Thanh toán** chính.

---

## 15.5 Ảnh cần thêm

| Đường dẫn | Nội dung |
|---|---|
| `/images/operators/op-futa-logo.png` | Logo Phương Trang |
| `/images/operators/op-thanhbuoi-logo.png` | Logo Thành Bưởi |
| `/images/operators/op-kumho-logo.png` | Logo Kumho Samco |
| `/images/operators/op-futa-1.jpg` … `-4.jpg` | Xe ngoài, nội thất giường, buồng, đèn |
| `/images/operators/op-thanhbuoi-1.jpg` … `-3.jpg` | |
| `/images/operators/op-kumho-1.jpg` … `-3.jpg` | |
| `/images/banners/promo-tet.jpg` | Banner "Ưu đãi vé xe khách giảm đến 150K" |

Logo thật của hãng là nhãn hiệu có bản quyền. **Không tải logo thật.** Vẽ chữ lồng đơn
giản: nền màu hãng, chữ viết tắt trắng, bo góc. Ghi rõ trong `CREDITS.md` là hình tự vẽ,
không phải logo thật.

---

## 15.6 Không làm

- Không thêm tab Máy bay và Tàu hỏa. Ta chỉ làm xe khách.
- Không làm "Ví Trả Sau" thật. Nút phụ chỉ hiện ra cho giống, bấm vào báo "Chỉ có trong
  app MoMo thật".
- Không làm "Bảo hiểm chuyến đi".
- Không viết test.
