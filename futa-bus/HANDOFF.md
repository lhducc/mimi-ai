# Bàn giao — FUTA Bus Sandbox (MoMo Tech Contest 2026)

Viết **2026-12-01**. Commit `0fc9fb3`. Đọc file này trước, rồi `docs/api-contract.md`.

Đây là bản demo **Bus Booking (P1)**. Bản Beverage Ordering (P0) ở `D:\highland`.
Movie và Food do người dùng tự làm.

---

## 1. Quy tắc phải tuân theo

| Quy tắc | Chi tiết |
|---|---|
| **Chỉ đụng vào `D:\bus`** | Không xóa, không sửa gì ngoài thư mục này. Trước đó một agent tự xóa Temp của Windows và người dùng rất tức. Xóa ở chỗ khác: hỏi trước. |
| **Không build ảnh Docker** | Docker chỉ chạy container PostgreSQL `futa-pg`. 6 lần build Docker trước đó ngốn 20,8 GB ổ C. |
| **File nháp để ở `D:\bus\.tmp`** | Ổ C gần đầy. Đặt `$env:TEMP` và `$env:TMP` trước khi chạy Maven hoặc npm. |
| **Trả lời tiếng Việt, cực ngắn, từ dễ** | Người dùng chọn chế độ "Answer Only". |
| **Không viết test** | Người dùng nói rõ. |
| **Bản đồ đúng chủ quyền Việt Nam** | Hoàng Sa và Trường Sa là của Việt Nam. Xem mục 5. |

## 2. Cách chạy

**Lệnh đầy đủ ở `D:\bus\RUN.md`.** Không còn script bật nhanh — người dùng đã bỏ nó.

Tóm tắt:

```powershell
docker start futa-pg
cd D:\bus\backend
$env:TEMP='D:\bus\.tmp'; $env:TMP=$env:TEMP; $env:MAVEN_OPTS="-Djava.io.tmpdir=D:\bus\.tmp"
$env:SPRING_PROFILES_ACTIVE='shared'
$env:DB_URL='jdbc:postgresql://localhost:5433/futa'
$env:DB_USERNAME='futa'; $env:DB_PASSWORD='futa-local'
$env:SANDBOX_ADMIN_KEY='local-dev-admin-key'
mvn -o -q -DskipTests package
Start-Process java -ArgumentList '-jar','target\futa-sandbox-0.1.0-SNAPSHOT.jar' -WindowStyle Hidden

cd D:\bus\frontend
$env:TEMP='D:\bus\.tmp'; $env:TMP=$env:TEMP; $env:npm_config_cache='D:\highland\.tmp\npm-cache'
npm run dev -- --strictPort
```

Tắt: `Get-Process java, node | Stop-Process -Force` rồi `docker stop futa-pg`.

### Cổng — không trùng với `D:\highland`

| | Bus | Highland |
|---|---|---|
| API | **8081** | 8080 |
| Web | **5174** | 5173 |
| PostgreSQL | **5433** (`futa-pg`) | 5432 (`highlands-pg`) |

DB: db `futa`, user `futa`, mật khẩu `futa-local`, volume `futa-pgdata`.
Xem DB: `docker exec -it futa-pg psql -U futa -d futa`

### Đường dẫn và tài khoản

| Khu vực | Link | Tài khoản |
|---|---|---|
| Khách | http://localhost:5174/ | `0900000301` / `user123` (Vàng, 5.500 điểm) |
| Khách 2 | | `0900000302` / `user123` (Member, thử `GOLDONLY`) |
| Khách mới | | `0900000303` / `user123` (thử `NEWUSER`) |
| Quầy vé | http://localhost:5174/quay/ | `0900000101`–`103` / `staff123` |
| Tài xế | http://localhost:5174/tai-xe/ | `0900000201`–`206` / `driver123` |
| Admin | http://localhost:5174/admin/ | `0900000001` / `admin123` |
| Swagger | http://localhost:8081/swagger-ui.html | — |

Một web, một cổng, 4 khu vực. Một trang đăng nhập chung `/dang-nhap`, xong tự chuyển theo
vai trò. Vào sai khu vực thì ra trang 403.

## 3. Đã kiểm tra thật, không phải nói suông

Chạy ngày 2026-12-01 trên PostgreSQL thật:

| Việc | Kết quả |
|---|---|
| Build backend | `mvn -o -q -DskipTests package` → jar 51 MB |
| Build web | `npm run build` sạch, cả 4 entry |
| `/actuator/health` | UP sau 9 giây |
| Đăng nhập 4 vai trò | ADMIN, STAFF, DRIVER, CUSTOMER đều vào |
| Tra cứu | 18 thành phố, 36 bến, 10 tuyến phổ biến |
| Tìm chuyến | 3 chuyến TP.HCM → Đà Lạt, giá từ 280.000đ |
| Sơ đồ chỗ | 2 tầng, 40 chỗ, 3 điểm lên, 2 điểm xuống |
| Giữ chỗ | token, TTL 600 giây |
| Báo giá `FUTA10` | tạm tính 560.000, giảm 56.000, tổng 504.000 |
| Đặt vé | `011226-POY6838`, PENDING_PAYMENT |
| Trả tiền | CONFIRMED / SUCCESS |
| Vé điện tử | 2 vé, có QR token |
| Điểm thưởng | cộng lên 5.500 |
| Thông báo | 9 tin |
| Hủy vé | hoàn 453.600đ, tỷ lệ 0,9, REFUND_PENDING |
| Mã cố ý hỏng | `TETFUTA`→PROMO_NOT_STARTED, `HE2026`→PROMO_EXPIRED, `FLASH50`→PROMO_EXHAUSTED, `GOLDONLY`→PROMO_TIER_ONLY, `ROUNDTRIP`→PROMO_ROUND_TRIP_ONLY |
| Admin dashboard | doanh thu 3.125.000, 15 vé, lấp chỗ 38,9%, hủy 14,3% |
| Ảnh thật | 6 ảnh mẫu đều 200, 171–291 KB |
| 8 trang web | `/`, `/admin/`, `/quay/`, `/tai-xe/`, `/dang-nhap`, `/tim-chuyen`, `/khuyen-mai`, `/ve-cua-toi` → 200 |

Worker backend còn kiểm thêm: 8 lệnh giữ cùng một chỗ cho ra **1 người thắng, 7 lần
`SEAT_TAKEN`**; webhook ký HMAC đúng; đơn quá hạn 45 giây thì `PAYMENT_EXPIRED`; khách gọi
endpoint admin bị 403; tìm không dấu (`can tho`, `sai gon`) chạy đúng.

## 4. Dữ liệu trong DB

| Bảng | Dòng | Bảng | Dòng |
|---|---|---|---|
| station | 36 | trip | 1.382 (≈98/ngày, 14 ngày) |
| route | 18 | seat | 55.422 |
| route_stop | 154 | booking | 14 |
| route_geometry | 18 (đường OSRM thật) | ticket | 21 |
| bus_type | 4 | payment | 14 |
| bus | 24 | promotion | 11 |
| app_user | 13 | review | 10 |

## 5. Bản đồ — chủ quyền Việt Nam

**Hoàng Sa và Trường Sa là của Việt Nam.** Dữ liệu OpenStreetMap ghi sai:

| Vấn đề | Bằng chứng (Overpass API) |
|---|---|
| Tên chính của Hoàng Sa là tiếng Trung | `relation/2417005`, `name` = 西沙群岛 |
| Đơn vị hành chính Trung Quốc phủ lên Hoàng Sa | `relation/2833102` "Sansha" (cấp 5), `relation/6753150` "Xisha District" (cấp 6) |
| Hai cái đó không mang thẻ tranh chấp | nên bản đồ vẽ như ranh giới bình thường |
| Vùng biển ghi "South China Sea" | lớp `water_name` |

`frontend/src/mapSovereignty.ts` xử lý, lọc theo **thuộc tính dữ liệu** chứ không theo tên
lớp, nên đổi kiểu bản đồ vẫn đúng:

1. Lớp `boundary`: chỉ giữ biên giới quốc gia đất liền (`admin_level == 2`, không phải trên
   biển, không tranh chấp). Lớp boundary khác xóa hẳn.
2. Lớp `place`: bỏ nhãn `island`, `archipelago`, `state`, `province`, `continent`.
3. Lớp `water_name`: bỏ `ocean`, `sea`.
4. Mọi nhãn còn lại: ưu tiên `name:vi`.
5. Thêm nhãn tự viết: **BIỂN ĐÔNG**, **Quần đảo Hoàng Sa (Việt Nam)**,
   **Quần đảo Trường Sa (Việt Nam)**.

Bản đồ nền **OpenFreeMap**: miễn phí, không cần khóa API, không giới hạn, cho dùng thương
mại. Thư viện `maplibre-gl` 6.20.0 + `@maplibre/maplibre-gl-leaflet`, vẫn giữ Leaflet.

**Chỗ yếu:** đây là chặn từng lớp sai. OSM thêm lớp sai mới thì phải chặn tiếp. Cách đúng từ
gốc là dùng nhà cung cấp Việt Nam. Code đã để sẵn đường cắm key, chỉ đặt biến môi trường,
không phải sửa code:

```
VITE_MAP_STYLE_URL=https://maps.vietmap.vn/maps/styles/tm/style.json?apikey=KHOA
VITE_MAP_ATTRIBUTION=© VietMap
```

Đăng ký: [maps.vietmap.vn](https://maps.vietmap.vn/), miễn phí 60.000 transaction, không cần
thẻ. Họ cấp 2 key, lấy **Tilemap key**.

5 kiểu bản đồ miễn phí đổi bằng `VITE_MAP_STYLE_URL`: `positron` (đang dùng), `liberty`,
`bright`, `dark`, `fiord` — xem `frontend/src/mapTiles.ts`.

## 6. Cấu trúc

```
D:\bus
├── backend/            Spring Boot 3.3.5, Java 21, Spring JDBC + Flyway (V1), KHÔNG dùng JPA
│   └── src/main/resources/static/images/   75 ảnh thật + CREDITS.md
├── frontend/           React 19 + Vite 6, 1 app, 4 entry
│   └── src/
│       ├── api/client.ts, types.ts    DÙNG CHUNG, không sửa
│       ├── auth/AuthContext.tsx       DÙNG CHUNG
│       ├── components/Shared.tsx, MapView.tsx   DÙNG CHUNG
│       ├── theme.css                  màu FUTA, class dùng chung
│       ├── mapTiles.ts, mapBase.ts, mapSovereignty.ts   KHÔNG SỬA
│       ├── pages/, customer/          web khách
│       ├── admin/                     web admin
│       ├── quay/                      quầy vé
│       └── taixe/                     app tài xế
├── docs/
│   ├── api-contract.md       đặc tả đầy đủ 14 mục — nguồn chuẩn
│   ├── WORKER-RULES.md       luật môi trường, ai sở hữu file nào
│   ├── SEED-IDS.md           id chuẩn: 18 tuyến, 36 bến, 4 loại xe, 11 mã
│   ├── MIMI-API.md           TÀI LIỆU GỬI BÊN MIMI, 19 mục, mẫu thật
│   ├── mimi-tool-schemas.json 26 tool cho MiMi Agent
│   ├── mimi-integration.md   bản cũ, MIMI-API.md thay thế
│   └── progress.md
├── RUN.md                    LỆNH CHẠY, không còn script
├── .env.example
├── README.md
└── HANDOFF.md
```

## 7. Đã sửa ngày 2026-12-01 (commit sau `a14a8de`)

1. **Xem trước tiền hoàn.** Backend đã có sẵn `refund_preview` trên mọi đơn `CONFIRMED`
   chưa tới giờ đi (`BookingService.bookingJson`). Web khách trước đó tìm sai tên và gọi một
   endpoint không có (`/cancel-preview`). Đã sửa `frontend/src/pages/Ticket.tsx` đọc
   `refund_preview`, và thêm kiểu vào `frontend/src/api/types.ts`.
   Kiểm tra thật: đơn `011226-OBY6225` tổng 280.000đ → `refund_preview` trả
   `{"refund_rate":0.9,"refund_amount":252000}`.
2. **Biểu đồ "Đơn theo trạng thái" trống.** Backend trả `bookings_by_status` dạng **đối
   tượng** `{"COMPLETED":9,...}`, web chỉ nhận mảng. Đã sửa hàm `arr()` trong
   `frontend/src/admin/pages/Dashboard.tsx` đổi đối tượng thành mảng.
   Các mốc khác đã khớp sẵn: `total_revenue`, `occupancy_rate`, `revenue_by_day` (30 ngày),
   `top_routes` (7), `top_hours` (8).
3. **Giấy phép ảnh.** `CREDITS.md` giờ có cột **Author** cho cả 75 ảnh, lấy từ Wikimedia
   Commons API. 72 ảnh có tên tác giả, 3 ảnh CC0 ghi "khong can ghi (CC0)". Không còn ảnh
   nào thiếu. Script ở `D:\bus\.tmp\credits_authors.py` và `credits_authors2.py`.

## 8. Chưa làm — việc nên làm tiếp, theo thứ tự

1. **Đặc tả viết 2 đường dẫn báo giá khác nhau**: mục 2.6 ghi `/api/v1/bus/quote`, mục 5 ghi
   `/api/v1/quote`. Code chạy thật ở **`/api/v1/bus/quote`**. Sửa `docs/api-contract.md` mục
   5 cho khớp, và thêm `refund_preview` vào mục 3.4.
2. **Cột `value` của promotion** là `discount_value` trong DB, `value` trong JSON. Ghi vào
   đặc tả.
3. **Chưa chạy thử**: tạo/sửa/xóa qua admin CRUD, `POST /admin/trips/bulk`,
   `/admin/uploads/image`, đánh giá chuyến, webhook vào `/payments/webhooks`, trang Swagger.
4. **Endpoint còn thiếu**: bỏ chặn chỗ (`unblock seat`) — đặc tả không có.
5. **App tài xế chưa là PWA thật**: không có manifest, không có service worker.
6. **Quầy vé chưa quét QR bằng camera**, chỉ nhập tay hoặc máy quét.
7. **Ảnh gần đúng**: 25 ảnh đúng chỗ thật, 50 ảnh chỉ gần đúng. Yếu nhất:
   `stations/st-sg-mien-tay.jpg` (thật ra là chợ Bến Thành), `stations/st-hn-giap-bat.jpg`
   (phố Hà Nội), `buses/bt-limousine-9.jpg` (xe Ford Transit), `seats/limousine.jpg` (xe Mỹ).
   Đánh dấu đủ trong `CREDITS.md`.
8. **Bảo mật trước khi mở công khai**: đổi mật khẩu mẫu, đổi `SANDBOX_ADMIN_KEY`, thêm rate
   limit, kiểm lại ai xem được đơn của ai.
9. **Không có test**, theo yêu cầu. Tiền, giữ chỗ và mã giảm chỉ được kiểm bằng tay.

## 9. Lưu ý kỹ thuật

- PowerShell **không phân biệt chữ hoa chữ thường**: `$b` ghi đè `$B`. `$pid` là biến hệ
  thống, không ghi được. Hai lỗi này đã làm script kiểm tra sai một lần.
- Web build cảnh báo chunk > 500 kB vì `maplibre-gl` nặng (1,2 MB, gzip 347 kB). Không phải
  lỗi.
- `maplibre-gl` phải là **6.20.0**. Bản 5.x không có `maplibre-gl-worker.mjs`, build sẽ hỏng
  — đã gặp.
- Đường đi lấy từ **OSRM công khai**, không cần khóa, cache trong bảng `route_geometry`. Lỗi
  OSRM thì quay về đường chim bay × 1,3.
- `.tmp` là thư mục nháp, không nằm trong git, xóa được.
