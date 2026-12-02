# AI MASTER GUIDELINE & CHI TIẾT NGHIỆP VỤ TOÀN BỘ 3 PROJECT RẠP PHIM (CGV · CINESTAR · LOTTE)

> **Mục tiêu tài liệu:** Đây là tài liệu đầu mối (Master Spec & AI Handbook) mô tả **từ tổng quan đến từng micro-flow nhỏ nhất** (Input → Validation → Lock/Transaction → DB Write → Output → Error Code → Edge Case) của cả 3 hệ thống rạp phim `CGV/`, `CINESTAR/`, `LOTTE/` trong repository `mimi-ai`. AI agent đọc file này trước mọi tác vụ phân tích, sửa lỗi, thêm tính năng hoặc viết test.

---

## MỤC LỤC NHANH

1. [Phạm vi Repository & Ánh xạ tên lịch sử (Rebrand Mapping)](#1-phạm-vi-repository--ánh-xạ-tên-lịch-sử)
2. [AI Reading Protocol — Guideline đọc dự án & Source of Truth](#2-ai-reading-protocol--guideline-đọc-dự-án)
3. [Thông số kỹ thuật, Kiến trúc & Cách chạy 3 Project](#3-thông-số-kỹ-thuật-kiến-trúc--cách-chạy-3-project)
4. [Tác nhân, Xác thực & Phân quyền (Actors, Auth & RBAC)](#4-tác-nhân-xác-thực--phân-quyền)
5. [Chi tiết từng Micro-Flow Nghiệp Vụ (Flow 01 → Flow 13)](#5-chi-tiết-từng-micro-flow-nghiệp-vụ)
6. [Ma trận So sánh Tổng hợp 3 Rạp (Sau 14 Chính sách)](#6-ma-trận-so-sánh-tổng-hợp-3-rạp)
7. [Sơ đồ Máy Trạng Thái (State Machines) & 8 Bất Biến Bắt Buộc](#7-sơ-đồ-máy-trạng-thái--bất-biến-bắt-buộc)
8. [Kịch bản Concurrency (CT-01..CT-15) & SQL Kiểm chứng Toàn vẹn](#8-kịch-bản-concurrency--sql-kiểm-chứng)
9. [Bảng Truy vết UI → API → Service → DB](#9-bảng-truy-vết-ui--api--service--db)
10. [Từ điển Mã Lỗi (`ApiException`) & Danh mục API đầy đủ](#10-từ-điển-mã-lỗi--danh-mục-api-đầy-đủ)

---

## 1. Phạm Vi Repository & Ánh Xạ Tên Lịch Sử

Repository `mimi-ai` chứa **2 phần hoàn toàn độc lập**:
- **`../mimi-ai/` (`MiMi`):** Ứng dụng AI voice-first có frontend và backend Python riêng. Adapter cinema chỉ đọc API của các rạp; không dùng chung DB. Mọi đường dẫn cinema trong tài liệu này tính từ `cinema/`, không phải gốc Git repository.
- **3 Project Rạp Phim Full-Stack (`CGV/`, `CINESTAR/`, `LOTTE/`):** Mỗi thư mục là một hệ thống đặt vé độc lập gồm Backend (Spring Boot 3.4 / Java 21 / PostgreSQL / Flyway) + Frontend (React / TypeScript / Vite / Tailwind / Playwright E2E), dùng chung bộ seed ở `seed-data/` và tài liệu nghiệp vụ ở `docs/business/` + `reports/business-policy-implementation/`.

### Bảng Ánh Xạ Tên Lịch Sử (Bắt Buộc Biết Khi Đọc Docs Cũ)

Các tài liệu audit `docs/business/01..30` được viết trước khi đổi tên thương hiệu. AI **phải** quy đổi chính xác:

| Thư mục hiện tại | Tên cũ trong docs audit | Java Package | Maven `artifactId` | DB mặc định / Demo DB |
|---|---|---|---|---|
| **`CINESTAR/`** | `NEMA` | `com.sandbox.cinema` | `cinestar-cinema` | `cinema` / `cinestar_demo` |
| **`CGV/`** | `LUMIO` | `com.sandbox.cinema` | `lumio-cinema` | `lumio` / `cgv_demo` |
| **`LOTTE/`** | `LOTTE` | `com.sandbox.lotte` | `lotte-sandbox` | `lotte` / `lotte_demo` |

---

## 2. AI Reading Protocol — Guideline Đọc Dự Án

### 2.1. Thứ Tự Nguồn Chân Lý (Source of Truth Hierarchy)

Nếu tài liệu mâu thuẫn nhau, AI **luôn ưu tiên từ trên xuống dưới**:

1. **Mã nguồn hiện tại & Flyway migrations (`V20__transaction_integrity.sql`, `V21/V22__business_policies.sql`)** — chân lý tuyệt đối.
2. **`reports/business-policy-implementation/01..10`** — ghi nhận **14 chính sách nghiệp vụ chính thức** đã triển khai sau đợt repair.
3. **`docs/business/repair/`** — báo cáo sửa lỗi transaction, concurrency, state machines, cross-cinema matrix.
4. **`docs/business/01..30`** — đặc tả & audit gốc (rất chi tiết về cấu trúc, nhưng các lỗi `F-004`, `F-007`, `F-008`, `F-012`, `F-013`, `F-014`, `F-015`, `F-016`, `F-021`, `SD-05` ghi là "chưa có" trong bộ này **đều đã được triển khai** ở tầng 1 & 2).
5. **Docs nội bộ từng rạp (`CINESTAR/docs/`, `LOTTE/docs/`, `CGV/docs/`)** — chi tiết về bản đồ/định vị (Geo/Map/OSRM), UI system, QA.

### 2.2. Quy Tắc Vàng & Cạm Bẫy AI Phải Tránh

- **Đồng bộ 3 rạp khi sửa lõi chung:** `BookingService`, `MomoService`, `ShowtimeService`, `TicketController`, `StaffCinemaService`, `CinemaController`, `GeoController`, `SecurityConfig` gần như giống hệt ở cả 3 rạp. Nhớ đổi package `com.sandbox.lotte` cho `LOTTE`.
- **Không suy diễn chính sách chưa chốt:** Các điểm như hoàn một phần (`PARTIAL_REFUND_NOT_SUPPORTED`), ghế đôi tách lẻ (`BR-27`), chặn bỏ trống 1 ghế lẻ, hủy suất tự động hoàn tiền — chỉ làm theo đúng quy tắc đã ghi trong code/policy.
- **Môi trường thanh toán:** `MomoService` chỉ cho phép `test-payment.momo.vn`. Mọi hoàn tiền đều là **mô phỏng trong DB**, không gọi MoMo Refund API thật.
- **SameSite=Strict Cookie:** Frontend dev server (`vite.config.ts`) proxy `/api` về backend cùng origin (`changeOrigin: false`) để cookie phiên hoạt động.
- **Tồn đọng đã biết (`reports/business-policy-implementation/09-remaining-issues.md`):**
  - Backend đã xong 14/14 chính sách và pass `BusinessRulesIntegrationTest` (477/477 PASS).
  - UI admin quản trị phân công `staff_cinemas` đang chờ bổ sung; cần restart backend local để nạp `V21`/`V22` và chạy lại Playwright E2E.

---

## 3. Thông Số Kỹ Thuật, Kiến Trúc & Cách Chạy 3 Project

| Hạng mục | `CINESTAR/` | `CGV/` | `LOTTE/` |
|---|---|---|---|
| **Backend Port** | `8088` | `8089` | `8091` |
| **Frontend Port** | `5180` | `5181` | `5183` |
| **Main Class** | `com.sandbox.cinema.CinestarApplication` | `com.sandbox.cinema.CgvApplication` | `com.sandbox.lotte.LotteApplication` |
| **Session Cookie** | `CINESTAR_SESSION` | `CGV_SESSION` | `LOTTE_SANDBOX_SESSION` |
| **`app.hold-minutes`** | `5` phút | `8` phút | `5` phút |
| **`app.momo.pay-hold-minutes`** | `≥ 15` phút | `≥ 15` phút | `≥ 15` phút |
| **`app.expiry-sweep-ms`** | `30000` (30s) | `30000` (30s) | `30000` (30s) |
| **Flyway mới nhất** | `V22__business_policies.sql` | `V22__business_policies.sql` | `V21__business_policies.sql` |
| **Múi giờ / Tiền tệ** | `Asia/Ho_Chi_Minh` / `INT` VND | `Asia/Ho_Chi_Minh` / `INT` VND | `Asia/Ho_Chi_Minh` / `INT` VND |

### Tài Khoản Demo & Lệnh Chạy Nhanh (`seed-data/README.md`)
- **Tài khoản:** `admin@`, `staff@`, `customer@` kết hợp với domain `cgv.local`, `cinestar.local`, `lotte.sandbox` — mật khẩu chung: `Demo@12345`.
- **Chạy backend demo:** `.\seed-data\scripts\run-demo.ps1 cgv|cinestar|lotte`
- **Seed dữ liệu:** `python seed-data/scripts/seed.py --brand cgv|cinestar|lotte --dry-run|--apply`
- **Kiểm tra toàn vẹn DB:** `python seed-data/validators/integrity.py`

---

## 4. Tác Nhân, Xác Thực & Phân Quyền

| Tác nhân | Định danh | Quyền hạn chính xác | Cơ chế bảo vệ |
|---|---|---|---|
| **Anonymous** | Chưa đăng nhập | `GET` phim (ẩn `ARCHIVED`), rạp, lịch chiếu, sơ đồ ghế, combo, geo/map/route, promotions (`CGV`/`LOTTE`), ticket-types/tiers (`CGV`) | Không thể gọi `/api/bookings/**`, `/api/my/**`, `/api/staff/**`, `/api/admin/**` |
| **`CUSTOMER`** | Session Cookie | Giữ ghế, chọn combo, thanh toán, hủy `PENDING`, xem đơn & vé của mình; `CGV`/`LOTTE` thêm voucher, tự hoàn vé, thành viên | Kiểm sở hữu qua `lockOwned` / `detailFor` — trả **`404`** (không trả 403 để chống dò ID/IDOR) |
| **`STAFF`** | Session Cookie | `/api/staff/**`: verify/redeem vé, xem suất hôm nay, tra đơn theo mã | **`F-014 / MR-05`:** Kiểm `staff_cinemas(staff_id, cinema_id, status='ACTIVE')`. Không được phân công rạp đó → **`403 STAFF_CINEMA_FORBIDDEN`** |
| **`ADMIN`** | Session Cookie | Toàn bộ `/api/admin/**` + `/api/staff/**`, gán/thu hồi `staff_cinemas`, đối soát `NOT_APPLIED`, hoàn tiền mọi rạp | Vai trò toàn cục duy nhất |
| **MoMo Gateway** | Không phiên | `GET /api/payments/momo/return`, `POST /api/payments/momo/ipn` | Xác thực chữ ký **HMAC-SHA256** (constant-time compare); sai chữ ký → bỏ qua |
| **System Job** | `@Scheduled expireAll` | Quét đơn `PENDING_PAYMENT` quá `hold_expires_at` mỗi 30s | Chuyển `EXPIRED` + đặt `booking_seats.active = false` |

---

## 5. Chi Tiết Từng Micro-Flow Nghiệp Vụ

### Sơ Đồ Tổng Quan End-to-End

```mermaid
flowchart LR
    F1["Flow 01: Auth / RBAC"] --> F2["Flow 02–03: Phim & Bản đồ Rạp"]
    F2 --> F4["Flow 04: Chọn Suất Chiếu"]
    F4 --> F5["Flow 05: Sơ đồ Ghế & Hold"]
    F5 --> F6["Flow 06–07: Combo, Loại vé & Độ tuổi*"]
    F6 --> F8["Flow 08: Voucher, Điểm & Điều chỉnh 1–999đ*"]
    F8 --> F9{"Flow 09: Thanh toán<br/>(Free / Demo / MoMo)"}
    F9 -- "Thành công" --> F10["Flow 10: Sinh Vé VALID & Soát Vé"]
    F9 -- "Tiền về muộn / sai tiền" --> F9R["Flow 09F: NOT_APPLIED -> Admin Đối Soát"]
    F10 -. "Hủy / Hoàn hợp lệ" .-> F11["Flow 11–12: Refund + Đảo Voucher/Điểm/Hạng"]
```

---

### Flow 01: Xác Thực, Phiên Làm Việc & Hồ Sơ (`AuthController`, `SecurityConfig`, `RateLimitFilter`)

1. **Đăng ký (`POST /api/auth/register`):**
   - **Input:** `email`, `password`, `fullName`, `phone?`.
   - **Validation:** Email chưa tồn tại (trùng → `409 EMAIL_TAKEN`), mật khẩu hash BCrypt, tạo user mặc định role `CUSTOMER` (`LOTTE` khởi tạo thêm bản ghi `memberships`; `CGV` khởi tạo `points = 0, annual_spend = 0, tier = MEMBER`).
   - **Output:** Tạo HTTP session cookie (`SameSite=Strict`, `HttpOnly`), trả thông tin user.
2. **Đăng nhập (`POST /api/auth/login`):**
   - Xác thực email + BCrypt password → tạo session cookie mới → trả `AppPrincipal` (id, email, fullName, role).
   - Bảo vệ bởi `RateLimitFilter` (`app.rate-limit-per-minute`).
3. **Lấy thông tin phiên (`GET /api/auth/me`) & Đăng xuất (`POST /api/auth/logout`):**
   - `/auth/me` trả thông tin user hiện tại hoặc 401/anonymous.
   - `/auth/logout` hủy HTTP session và xóa cookie.
4. **Cập nhật hồ sơ (`PATCH /api/me/profile`):**
   - Cập nhật họ tên / số điện thoại cho user đang đăng nhập; nếu cấu hình không hỗ trợ trả `PROFILE_UNSUPPORTED`.

---

### Flow 02: Duyệt Phim & Vòng Đời Phim (`MovieController`)

1. **Duyệt danh sách công khai (`GET /api/movies`):**
   - Lọc theo tab/trạng thái (`NOW_SHOWING`, `COMING_SOON`, `SPECIAL`; sai tab → `400 INVALID_TAB`).
   - **Quy tắc `F-021 / SD-15`:** Phim `ARCHIVED` **luôn bị ẩn** khỏi danh sách công khai.
   - Chi tiết phim: `GET /api/movies/{id}` (cả 3 rạp) và `GET /api/movies/by-slug/{slug}` (riêng `LOTTE`).
2. **Quản trị phim (`GET/POST/PUT/DELETE /api/admin/movies`):**
   - Hỗ trợ `age_rating ∈ {P, K, T13, T16, T18, C}`.
   - **Xóa phim (`DELETE /api/admin/movies/{id}`):**
     - Nếu phim **chưa từng có suất chiếu** → xóa cứng (hard delete).
     - Nếu phim **đã có suất chiếu** → chuyển sang `status = 'ARCHIVED'` (soft delete): ẩn khỏi public, chặn tạo suất mới & chặn giữ ghế (`409 MOVIE_ARCHIVED`), **nhưng giữ nguyên vé & lịch sử đơn đã mua**.

---

### Flow 03: Tìm Rạp, Định Vị GPS, Bản Đồ OSM & Chỉ Đường OSRM (`CinemaScheduleController`, `GeoController`, `TileProxyController`)

1. **Bộ lọc & Trạng thái URL tại `/cinemas` (`CinemaFinderPage.tsx`):**
   - Bộ lọc đồng bộ 2 chiều với URL: `?search=` (debounce 300ms), `?city=`, `?movieId=`, `?radius=5|10|20|50`, `?showtimes=1`, `?cinemaId=`, `?view=map|list`.
   - **Bảo mật vị trí:** Tọa độ GPS của người dùng **không bao giờ** đưa lên URL.
   - Rạp `active = false` không hiển thị. Rạp chưa có tọa độ vẫn hiện trong danh sách ("Chưa cập nhật vị trí") nhưng không vẽ marker và không tham gia lọc theo khoảng cách.
2. **Xác định điểm xuất phát (3 cách — v2):**
   - **Cách A (GPS):** Chỉ gọi `navigator.geolocation.getCurrentPosition` **1 lần** khi user bấm *"Vị trí của tôi"* hoặc mở `/cinemas?near=1` (không `watchPosition`). Nếu độ chính xác > 1 km → hiện cảnh báo gợi ý nhập địa chỉ tay. Nếu user từ chối/timeout/non-HTTPS → báo lỗi nhẹ, tìm kiếm tay vẫn hoạt động.
   - **Cách B (Nhập địa chỉ):** Gọi `POST /api/geo/search` (`PhotonGeocoder`) khi nhấn Enter/Search.
   - **Cách C (Chọn trực tiếp trên bản đồ):** Click bản đồ → gọi `POST /api/geo/reverse` để lấy nhãn địa chỉ gần đúng.
3. **Tìm rạp gần nhất (`GET/POST /api/cinemas/nearby`):**
   - Validate tọa độ (`INVALID_COORDINATES`) và bán kính (`INVALID_RADIUS`).
   - Trả danh sách rạp active có tọa độ, sắp xếp theo khoảng cách tăng dần; gắn badge *"Gần nhất"* cho rạp đầu tiên (**không** tự động chọn thay user).
4. **Tương tác Bản đồ & Chỉ đường (`POST /api/geo/route`, `GET /api/geo/tiles/{z}/{x}/{y}.png`):**
   - Tile bản đồ đi qua `TileProxyController`. Marker tự động gom cụm (cluster) và bung nhánh (spiderfy) nếu trùng tọa độ.
   - Bấm *"Chỉ đường"* → gọi `POST /api/geo/route` (`OsrmRouter`, timeout 12s, có `AbortController` hủy request cũ): hỗ trợ phương tiện `car`, `bike`, `foot` (xe máy bị vô hiệu hóa kèm lý do). Nếu đích thiếu tọa độ → `NO_DESTINATION`; tuyến quá dài → `ROUTE_TOO_LONG`.
   - Trả polyline, quãng đường bộ, đường chim bay, thời gian dự kiến, hướng dẫn rẽ từng bước (turn-by-turn), tuyến thay thế, nút *"Xóa tuyến đường"* và link fallback *"Mở trên OpenStreetMap"*.
   - **Khả năng chịu lỗi:** Bản đồ lazy-load trong Error Boundary; nếu tile lỗi → hiện banner thông báo, danh sách rạp và luồng đặt vé vẫn chạy bình thường.
5. **Chuyển tiếp sang Lịch chiếu:**
   - **Cinema-first:** `/cinemas/:id` → `GET /api/cinemas/{id}/summary` & `GET /api/cinemas/{id}/movies` → chọn ngày/suất → `/showtimes/:id/seats?cinema=:id`.
   - **Movie-first:** `/movies/:id` → `GET /api/movies/{movieId}/available-cinemas` (chỉ trả rạp thực sự có suất chiếu) → chọn suất.

---

### Flow 04: Quản Lý Phòng Chiếu, Ghế & Lịch Chiếu (`CinemaController`, `ShowtimeService`)

1. **Tạo / Sửa Phòng Chiếu & Ghế (`/api/admin/halls`, `/api/admin/seats/{id}`):**
   - Mỗi ghế thuộc `hall_id` với `(row_label, seat_number, seat_type ∈ {STANDARD, VIP, COUPLE}, active)`.
   - **Bảo vệ `F-012 / SD-10`:**
     - Tắt phòng (`active = false`) khi phòng đang có suất/đơn hoạt động → **`409 ROOM_HAS_ACTIVE_BOOKINGS`**.
     - Khóa ghế hoặc đổi `seat_type` của ghế đã bán hoặc đang được giữ cho suất tương lai → **`409 SEAT_ALREADY_SOLD`**.
2. **Tạo Suất Chiếu (`POST /api/admin/showtimes` → `ShowtimeService.create`):**
   - **Validation:**
     - `starts_at > now` (ngược lại → `PAST_SHOWTIME`).
     - Phòng chiếu `active = true` (ngược lại → `HALL_INACTIVE`).
     - Phim không `ARCHIVED` (`409 MOVIE_ARCHIVED`), không phải phim `C` (`MOVIE_PROHIBITED_C`), có `duration_minutes` (`DURATION_UNKNOWN` ở `CGV`).
     - Tính `ends_at = starts_at + duration_minutes`.
   - **Khóa đồng thời & Chống chồng lịch (`BR-16`):**
     - Thực thi `lockById` (`SELECT ... FOR UPDATE`) trên dòng `halls` để tuần tự hóa các request tạo suất đồng thời trong cùng phòng.
     - Kiểm tra mọi suất khác trong cùng `hall_id` (tính cả suất chưa publish) có giao với `[starts_at - 15 phút, ends_at + 15 phút]` không → nếu chồng → **`409 HALL_OVERLAP`**.
   - **Khởi tạo giá mặc định (`ticket_prices`):** `STANDARD = 75.000đ`, `VIP = 95.000đ`, `COUPLE = 180.000đ`.
3. **Sửa / Xóa Suất Chiếu (`PUT/DELETE /api/admin/showtimes/{id}`):**
   - Nếu suất đã có claim ghế sống (`BR-17`): cấm đổi phim/phòng/giờ; chỉ được bật/tắt `published`.
   - Nếu ẩn suất (`published = false`) mà suất đã có vé thanh toán (`F-012 / SD-10`) → **`409 SHOWTIME_HAS_PAID_TICKETS`**.
   - Xóa suất đã có bất kỳ đơn nào (`BR-18`) → **`409 HAS_BOOKINGS`**.
4. **Cấu hình Giá Vé (`PUT /api/admin/showtimes/{id}/prices`):**
   - Validate `0 <= price <= 5.000.000` (`INVALID_PRICE`, `BR-19`).
   - Đổi giá chỉ áp cho các lần giữ ghế **mới**; đơn đã `hold` giữ nguyên giá snapshot trong `booking_seats.price`.

---

### Flow 05: Sơ Đồ Ghế & Giữ Ghế Đồng Thời (`ShowtimeService.seatMap`, `BookingService.hold`)

#### 5A. Xem sơ đồ ghế (`GET /api/showtimes/{id}/seats`)
- Trả danh sách toàn bộ ghế của phòng, kèm giá theo `seat_type` và trạng thái tính động:
  - `seats.active == false` → **`BLOCKED`**
  - Có `booking_seats(active=true)` thuộc booking `CONFIRMED` → **`BOOKED`**
  - Có `booking_seats(active=true)` thuộc booking `PENDING_PAYMENT` và `hold_expires_at > now()` → **`HELD`** (kèm `mine = true` nếu `booking.user_id == currentUser.id`)
  - Ngược lại (kể cả claim quá hạn chưa kịp quét) → **`AVAILABLE`**

#### 5B. Giữ ghế (`POST /api/bookings/hold`) — Micro-flow chi tiết từng bước

- **Input:** `{ showtimeId, seatIds: Long[], cinemaId?: Long }`
- **Transaction:** `@Transactional`
- **Bước 1 — Validate đầu vào (`BR-01`):**
  - `seatIds` rỗng → `400 NO_SEATS`.
  - `seatIds.size() > 8` → `400 TOO_MANY_SEATS`.
  - Trùng `seatId` trong mảng → `400 DUPLICATE_SEATS`.
- **Bước 2 — Validate suất chiếu & phim (`BR-02`, `F-008`, `F-021`):**
  - Suất phải tồn tại, `published = true`, `starts_at > now()`, `cinema.active = true`, `hall.active = true`.
  - Phim không `ARCHIVED` (`409 MOVIE_ARCHIVED`), không phải `C` (`MOVIE_PROHIBITED_C`).
  - Nếu client gửi `cinemaId` mà khác `hall.cinema_id` → **`409 CINEMA_MISMATCH`**.
- **Bước 3 — Validate ghế & giá (`BR-03`):**
  - Tất cả `seatIds` phải thuộc đúng `showtime.hall_id` và `active = true` (ngược lại → `400 INVALID_SEATS`).
  - Mỗi `seat_type` của các ghế đã chọn phải có dòng giá trong `ticket_prices` (thiếu → `PRICE_MISSING`).
- **Bước 4 — Thực thi BR-04 (Tối đa 1 đơn `PENDING_PAYMENT` / khách / suất):**
  - Lấy **PostgreSQL Advisory Lock** theo `(userId, showtimeId)` để tuần tự hóa 2 tab mở cùng lúc của 1 user.
  - Tìm và hủy đơn `PENDING_PAYMENT` cũ của chính user ở cùng `showtimeId` (`releasePendingOfUser`: đặt `bookings.status = 'CANCELLED'`, `booking_seats.active = false`; riêng `LOTTE` giải phóng luôn voucher gắn với đơn cũ).
  - Bảo vệ tầng DB: partial unique index `uq_bookings_one_pending ON bookings(user_id, showtime_id) WHERE status = 'PENDING_PAYMENT'`.
- **Bước 5 — Lazy Expiry (`expireStaleHolds`):**
  - Tìm các đơn `PENDING_PAYMENT` đã quá `hold_expires_at <= now()` đang giữ bất kỳ ghế nào trong `seatIds` → chuyển sang `EXPIRED` và đặt `booking_seats.active = false`.
- **Bước 6 — Tạo đơn & Claim ghế nguyên tử:**
  - Chèn `bookings` với `status = 'PENDING_PAYMENT'`, `hold_expires_at = now() + app.hold-minutes` (`5'` cho CINESTAR/LOTTE, `8'` cho CGV), `seats_total = sum(prices)`, `total = seats_total`.
  - Chèn toàn bộ `booking_seats(showtime_id, seat_id, price_snapshot, active = true)`.
  - Nếu bất kỳ ghế nào đã bị user khác claim trước → DB bắn lỗi vi phạm `uq_booking_seats_live ON booking_seats(showtime_id, seat_id) WHERE active` → rollback toàn bộ đơn (không giữ lẻ một phần) → trả **`409 SEAT_UNAVAILABLE`**.
- **Bước 7 — Ghi `audit_logs` & Trả về chi tiết đơn.**

#### 5C. 3 Cơ chế giải phóng ghế hết hạn
1. **Lazy trong `hold()`:** Tự dọn ngay các claim quá hạn trên đúng ghế đang tranh chấp.
2. **Kiểm tra khi thao tác đơn (`requireLivePending`):** Mọi API sửa combo/voucher/điểm/thanh toán kiểm `hold_expires_at > now()`; nếu quá hạn → đánh dấu `EXPIRED`, nhả ghế, trả **`409 HOLD_EXPIRED`**.
3. **Background Job (`@Scheduled expireAll` mỗi 30s):** Quét toàn bộ đơn quá hạn sang `EXPIRED` và nhả ghế.

---

### Flow 06: Tùy Chỉnh Combo Bắp Nước (`PUT /api/bookings/{id}/concessions`)

- **Input:** `{ items: [{ concessionId, quantity }] }` (truyền mảng rỗng để xóa hết combo).
- **Pre-checks:**
  1. Khóa đơn của chính user (`lockOwned` → không phải của mình trả `404`), trạng thái `PENDING_PAYMENT` còn hạn (`HOLD_EXPIRED`).
  2. **Kiểm tra đóng băng giỏ:** Nếu đơn đã có `momo_orders` ở trạng thái `CREATED` → chặn ngay với **`409 PAYMENT_IN_PROGRESS`**.
- **Validation (`BR-07`):**
  - Không trùng `concessionId` (`400 DUPLICATE_ITEM`).
  - `0 <= quantity <= 20` (ngoài khoảng → `400 INVALID_ITEM`).
  - Món phải tồn tại và `available = true` (ngược lại → `409 ITEM_UNAVAILABLE`).
- **DB Write & Tái tính tổng tiền:**
  - Xóa danh sách `booking_concessions` cũ của đơn, chèn danh sách mới kèm **snapshot `unit_price`**.
  - `CINESTAR`: `total = seats_total + concessions_total`.
  - `CGV`: gọi `CommerceService.recompute` (tự động kiểm tra lại điều kiện `min_total` của voucher đang áp; nếu không còn đạt thì gỡ voucher; đồng thời kiểm tra lại điểm dùng & điều chỉnh 1đ–999đ).
  - `LOTTE`: **xóa voucher đang áp** (khách cần áp lại sau khi chốt combo) rồi tính `total = seats_total + concessions_total`.

---

### Flow 07: Loại Vé & Chính Sách Độ Tuổi / Đơn Toàn `CHILD` (Riêng `CGV`)

- **Endpoint:** `PUT /api/bookings/{id}/ticket-types` (`CommerceController` → `CommerceService.setTicketTypes`).
- **Input:** Danh sách `{ bookingSeatId, ticketTypeCode ∈ {ADULT, STUDENT, CHILD, SENIOR} }`.
- **Pre-checks:** Khóa đơn `PENDING_PAYMENT` còn hạn, không bị đóng băng `PAYMENT_IN_PROGRESS`. Mỗi `bookingSeatId` phải thuộc đơn (`SEAT_NOT_IN_BOOKING`), loại vé hợp lệ (`INVALID_TICKET_TYPE`).
- **Kiểm tra Độ tuổi (`MovieAgeRestrictionPolicy`, `F-008 / SD-08`) — Thực thi kép ở cả `setTicketTypes` VÀ bước thanh toán:**
  - Phim `C`: chặn hoàn toàn (`MOVIE_PROHIBITED_C`).
  - Phim `T13`, `T16`, `T18`: **chặn** mọi vé có loại `CHILD`.
  - **Đơn toàn vé `CHILD` (100% ghế trong đơn đều là `CHILD`):**
    - Nếu phim xếp loại **`K`** (dưới 13 tuổi phải có người giám hộ đi cùng) → **chặn hoàn toàn** (`GUARDIAN_REQUIRED_FOR_K`).
    - Nếu phim xếp loại **`P`** (mọi lứa tuổi) → **cho phép**, tự động đặt 2 cờ trên `bookings`: `child_only_warning = TRUE` và `requires_counter_verification = TRUE` (hiển thị cảnh báo rõ trên màn hình soát vé `StaffPage.tsx`).
- **Tính giá mới cho từng ghế (`BR-22`):**
  - Chiết khấu: `ADULT 0%`, `STUDENT 20%`, `CHILD 30%`, `SENIOR 30%`.
  - `new_price = round(base_price × (100 - discount_pct) / 100 / 1000) × 1000` (làm tròn theo bội số `1.000đ`).
  - Gọi `recompute` để cập nhật `seats_total`, voucher, điểm và `total`.

---

### Flow 08: Voucher, Snapshot Giảm Giá, Tiêu Điểm & Điều Chỉnh `1đ–999đ` (`CGV` & `LOTTE`)

#### 8A. Áp Voucher (`CGV`: `PUT /api/bookings/{id}/voucher` · `LOTTE`: `POST /api/bookings/{id}/voucher`)
- **Pre-checks:** Khóa đơn `PENDING_PAYMENT` còn hạn, không `PAYMENT_IN_PROGRESS`. Khóa dòng `vouchers` bằng `SELECT ... FOR UPDATE`.
- **Kiểm tra điều kiện voucher:**
  - Tồn tại, `active = true`, còn hạn (`VOUCHER_EXPIRED`), đạt đơn tối thiểu (`min_total`).
  - **Tổng lượt toàn hệ thống:** chưa chạm trần `usage_limit` / `max_redemptions` (`VOUCHER_EXHAUSTED`).
  - **Giới hạn lượt/người (`F-004 / SD-07`):**
    - `CGV`: kiểm `per_user_limit` trên bảng `voucher_redemptions`.
    - `LOTTE`: kiểm `vouchers.per_user_limit` (mặc định `1`, admin cấu hình được) dưới `FOR UPDATE`, **đếm tổng cả lượt đang giữ (`PENDING_PAYMENT` còn hạn) + đã thanh toán (`CONFIRMED`)** → vượt quá trả **`VOUCHER_USER_LIMIT`**.
  - **Điều kiện nâng cao (riêng `CGV`):** hạng thành viên tối thiểu, thứ trong tuần, áp dụng theo phim cụ thể, áp dụng theo rạp cụ thể.
- **Snapshot giữ cam kết giảm giá (`F-007` — cả `CGV` & `LOTTE`):**
  - Ghi vào `bookings`: `voucher_discount_snapshot`, `voucher_reserved_at = now()`, `voucher_reservation_expires_at = hold_expires_at`.
  - **Hành vi khi Admin tắt voucher (`active = false`) giữa chừng:** Đơn mới áp mã sẽ bị chặn, **nhưng đơn đang giữ hợp lệ (đã có snapshot còn hạn) vẫn thanh toán thành công với đúng mức giảm đã cam kết**.
- **Gỡ voucher:** `CGV` dùng `DELETE /api/bookings/{id}/voucher`; `LOTTE` gửi mã rỗng hoặc đổi combo → tính động lượt trả lại ngay.

#### 8B. Dùng Điểm Thành Viên (Riêng `CGV` — `PUT /api/bookings/{id}/points`)
- **Input:** `{ points }` (`points >= 0`, ngược lại → `INVALID_POINTS`).
- **Quy đổi:** `1 điểm = 1.000đ`.
- **Validation (`BR-23`):**
  - `points <= user.points` (ngược lại → `NOT_ENOUGH_POINTS`).
  - `points × 1000 <= (seats_total + concessions_total - discount_total)` (ngược lại → `POINTS_EXCEED_TOTAL`).
- Điểm chỉ bị **trừ thật** khi đơn chuyển sang `CONFIRMED` (bằng câu lệnh atomic `UPDATE users SET points = points - ? WHERE id = ? AND points >= ?`).

#### 8C. Tự Động Điều Chỉnh Đơn `1đ – 999đ` (Cả `CGV` & `LOTTE`)
- Sau khi tính `raw_total = max(0, seats_total + concessions_total - discount - points_used * 1000)`:
  - Nếu `1 <= raw_total <= 999` (dưới mức tối thiểu `1.000đ` của MoMo):
    - Lưu `bookings.original_amount = raw_total`
    - Lưu `bookings.adjustment_amount = raw_total`
    - Đặt `bookings.total = 0`
  - Đơn lúc này đủ điều kiện xác nhận ngay qua `POST /api/bookings/{id}/confirm-free`.

---

### Flow 09: Thanh Toán & Đối Soát (`BookingService`, `MomoService`, `MomoController`)

#### 9A. Payment Cutoff (Bắt buộc trên cả 3 rạp)
- Mọi thao tác **tạo lệnh thanh toán** (`confirm-free`, `simulate`, `momo/create`) hoặc **xác nhận thanh toán** đều gọi `requireShowNotStarted`:
  - Nếu `now() >= showtime.starts_at` → chặn ngay với **`409 SHOWTIME_STARTED`**.

#### 9B. Xác nhận đơn `0đ` (`POST /api/bookings/{id}/confirm-free`)
- Khóa đơn `PENDING_PAYMENT` còn hạn, chưa tới giờ chiếu (`SHOWTIME_STARTED`), kiểm tra lại tuổi (`CGV`), xác nhận `bookings.total == 0`.
- Chuyển `bookings.status = 'CONFIRMED'`, sinh vé `VALID`, trừ lượt voucher/điểm (`CGV`), ghi `payments` (`tx_type='PAYMENT'`, `tx_status='SUCCESS'`, `amount=0`), ghi `audit_logs`.

#### 9C. Thanh toán Demo Simulator (`POST /api/demo-payments/{bookingId}/simulate`)
- **Header bắt buộc:** `Idempotency-Key` (thiếu → `400 IDEMPOTENCY_KEY_REQUIRED`; tái sử dụng cho booking khác → `409 IDEMPOTENCY_KEY_REUSED`).
- **Input:** `{ outcome: "SUCCESS" | "FAILED" | "CANCELLED" }`.
- **Xử lý theo `outcome`:**
  - `SUCCESS`: Khóa đơn → kiểm còn hạn & chưa `starts_at` → xác nhận `CONFIRMED`, ghi `payments(tx_type='PAYMENT', tx_status='SUCCESS', amount=total)`, sinh vé `VALID`, cộng điểm & nâng hạng (`CGV`/`LOTTE`).
  - `FAILED`: Ghi `payments(tx_type='PAYMENT', tx_status='FAILED', amount=total)`, **vẫn giữ ghế đến hết `hold_expires_at`** (`BR-09`) để khách thử lại.
  - `CANCELLED`: Hủy đơn (`CANCELLED`), nhả toàn bộ ghế ngay lập tức.

#### 9D. Tạo lệnh thanh toán MoMo Test (`POST /api/payments/momo/{bookingId}`)
1. Khóa đơn `PENDING_PAYMENT` của user, kiểm còn hạn (`HOLD_EXPIRED`), chưa tới giờ chiếu (`SHOWTIME_STARTED`), kiểm lại chính sách độ tuổi (`CGV`).
2. Kiểm tra `1.000 <= bookings.total <= 50.000.000` (ngoài khoảng → `400 MOMO_AMOUNT`).
3. Sinh `orderId = PREFIX + bookingId + "-" + System.currentTimeMillis()`, ký **HMAC-SHA256**, gọi `https://test-payment.momo.vn/v2/gateway/api/create` (lỗi mạng → `MOMO_UNREACHABLE`, MoMo từ chối → `MOMO_CREATE_FAILED`).
4. Thành công:
   - Lưu `momo_orders(order_id, booking_id, amount = bookings.total, status = 'CREATED')`.
   - **Gia hạn giữ ghế (`BR-06`):** `hold_expires_at = max(hold_expires_at, now() + 15 phút)`.
   - **Đóng băng giỏ hàng:** Từ thời điểm có `momo_orders(CREATED)`, mọi request sửa combo/voucher/loại vé/điểm đều bị chặn (`PAYMENT_IN_PROGRESS`), tránh sai lệch số tiền; khách vẫn được phép hủy đơn.
   - Trả `payUrl` để frontend redirect sang MoMo.

#### 9E. Nhận kết quả MoMo (`GET /return`, `POST /ipn`, `POST /{bookingId}/check`)
1. **Xác thực:** `/return` và `/ipn` verify chữ ký HMAC-SHA256 bằng so sánh hằng thời gian (sai chữ ký hoặc `orderId` lạ → bỏ qua, không lộ thông tin). `/check` gọi `/v2/gateway/api/query` cho đơn MoMo mới nhất của booking.
2. **Khóa idempotent:** `SELECT ... FOR UPDATE` trên `momo_orders`.
   - Nếu `status` đã là `PAID`, `NOT_APPLIED`, hoặc `REFUNDED` → **no-op** (return + IPN đến cùng lúc chỉ xử lý đúng 1 lần).
   - Nếu `status == FAILED` nhưng callback mới báo thành công → vẫn cho phép chuyển tiếp sang `PAID` (hoặc `NOT_APPLIED`).
3. **Kiểm tra số tiền:** So `amount` từ MoMo với `momo_orders.amount`.
4. **Áp kết quả vào Booking trong transaction tách biệt (`Propagation.REQUIRES_NEW`):**
   - **Vì sao `REQUIRES_NEW`?** Để dù xác nhận booking gặp lỗi (đơn đã hết hạn, đã hủy, sai tổng tiền, voucher hết lượt, quá giờ chiếu), bản ghi `momo_orders` vẫn được commit và **không bao giờ mất dấu tiền đã thu**.
   - **Nhánh thành công (`resultCode == 0`):**
     - Nếu đơn `PENDING_PAYMENT`, còn hạn, chưa `starts_at`, `bookings.total == paid_amount`, voucher/điểm hợp lệ → `bookings = CONFIRMED`, `momo_orders = PAID`, ghi `payments(idempotency_key='momo-<orderId>-paid', tx_type='PAYMENT', tx_status='SUCCESS', amount=paid_amount)`, sinh vé `VALID`, cộng điểm/nâng hạng (`CGV`/`LOTTE`).
     - Nếu **đã nhận tiền từ MoMo** nhưng không áp được (đơn hết hạn/hủy, `AMOUNT_MISMATCH`, `SHOWTIME_STARTED`, `VOUCHER_EXHAUSTED`, `NOT_ENOUGH_POINTS`) → cập nhật `momo_orders.status = 'NOT_APPLIED'`, lưu `reason` và `paid_amount`.
   - **Nhánh thất bại (`resultCode != 0`):** Đặt `momo_orders = FAILED`, ghi `payments(idempotency_key='momo-<orderId>', tx_type='PAYMENT', tx_status='FAILED')`, không hủy đơn (ghế giữ tới hết hạn).

#### 9F. Đối soát Admin (`ReconciliationPage.tsx`)
- `GET /api/admin/payments/reconciliation`: liệt kê các `momo_orders` ở trạng thái `NOT_APPLIED` và `REFUNDED` (có index `idx_momo_orders_reconcile`).
- `POST /api/admin/payments/reconciliation/{orderId}/refunded`: Admin xác nhận đã hoàn tiền thủ công cho đơn `NOT_APPLIED` → chuyển `NOT_APPLIED → REFUNDED` (idempotent, chỉ 1 lần), ghi `resolved_at`, `resolved_by` và `audit_logs`.

#### 9G. Chuẩn hóa bảng `payments` (`F-015` — Cả 3 rạp)
- Cột `tx_type IN ('PAYMENT', 'REFUND')`
- Cột `tx_status IN ('PENDING', 'SUCCESS', 'FAILED')`
- Cột `amount` **luôn lưu số dương** (`ABS(amount)`), loại bỏ hoàn toàn tình trạng ghi số âm lẫn lộn trước đây.

---

### Flow 10: Phát Hành Vé & Soát Vé Tại Rạp (`TicketController`, `StaffCinemaService`)

1. **Phát hành vé (`BR-10`):**
   - Khi đơn → `CONFIRMED`, mỗi dòng `booking_seats(active=true)` sinh đúng 1 dòng `tickets(status = 'VALID')` với `code = PREFIX + base64url(18 random bytes)`.
   - Ràng buộc DB `UNIQUE(booking_seat_id)` + `ON CONFLICT DO NOTHING` đảm bảo không bao giờ sinh trùng vé.
   - Khách xem vé qua `GET /api/my/tickets` và `GET /api/tickets/{id}` (kiểm sở hữu).
2. **Kiểm tra vé không đổi trạng thái (`POST /api/staff/tickets/verify`):**
   - Giới hạn tốc độ: **20 request/phút/IP**.
   - Kiểm tra `StaffCinemaService` xem nhân viên có quyền tại rạp của vé không (`403 STAFF_CINEMA_FORBIDDEN`).
   - Trả trạng thái phân loại vé, thông tin phim/suất/ghế, loại vé thực tế (`CGV`: `ADULT`/`STUDENT`/`CHILD`/`SENIOR` + cờ `requires_id`) và cờ cảnh báo `child_only_warning` / `requires_counter_verification` (`CGV`).
3. **Soát vé (`POST /api/staff/tickets/redeem`) — Micro-flow chi tiết:**
   - **Bước 1 — Phân quyền rạp (`F-014 / MR-05`):** Kiểm `staff_cinemas(staff_id, showtime.cinema_id, 'ACTIVE')` → sai rạp trả **`403 STAFF_CINEMA_FORBIDDEN`**.
   - **Bước 2 — Khóa chống Race Condition với Hoàn tiền:** Khóa dòng `bookings` bằng **`SELECT ... FOR UPDATE`** trước khi đọc/cập nhật vé (cùng thứ tự khóa với luồng Refund → loại trừ hoàn toàn race condition).
   - **Bước 3 — Kiểm tra trạng thái đơn & vé:**
     - Đơn phải `CONFIRMED`, vé phải `VALID` (nếu đã `USED` → `ALREADY_USED`; nếu `CANCELLED` → `CANCELLED`).
   - **Bước 4 — Kiểm tra cửa sổ thời gian soát vé (`F-013 / SD-11`, dùng `Clock` injectable):**
     - `now < starts_at - 60 phút` → trả **`TOO_EARLY`** (không đổi trạng thái).
     - `now >= ends_at` → trả **`EXPIRED`** (không đổi trạng thái).
     - `starts_at - 60 phút <= now < ends_at` → thực thi `UPDATE tickets SET status = 'USED', redeemed_at = now(), redeemed_by = staffId WHERE id = ? AND status = 'VALID'` → trả **`REDEEMED`**.
   - **Bước 5:** Ghi `audit_logs`. Hai nhân viên quét cùng 1 mã đồng thời → **đúng 1 người nhận `REDEEMED`, người kia nhận `ALREADY_USED`**.
4. **Hỗ trợ vận hành quầy Staff:**
   - `GET /api/staff/showtimes/today`: danh sách suất chiếu hôm nay thuộc các rạp staff được phân công (kèm thống kê số vé đã bán / đã soát).
   - `GET /api/staff/bookings/{reference}`: tra cứu đơn theo mã đặt vé (kiểm phân quyền rạp).

---

### Flow 11: Hủy Đơn `PENDING` & Hoàn Tiền `CONFIRMED`

#### 11A. Hủy đơn chưa thanh toán (`PENDING_PAYMENT → CANCELLED`)
- **Endpoint:** `POST /api/bookings/{id}/cancel` (khách) hoặc `POST /api/admin/bookings/{id}/cancel` (admin khi đơn còn `PENDING`).
- **Xử lý:** Khóa dòng `bookings` → kiểm trạng thái `PENDING_PAYMENT` (không phải → `NOT_CANCELLABLE`) → đặt `bookings.status = 'CANCELLED'`, `cancelled_at = now()`, `booking_seats.active = false` (nhả ghế ngay). Riêng `LOTTE`: xóa `voucher_redemptions` của đơn.

#### 11B. Hoàn tiền đơn đã thanh toán (`CONFIRMED → REFUNDED`)
- **Chặn hoàn một phần (Cả 3 rạp):** Nếu request truyền số tiền `< bookings.total` hoặc danh sách ghế/vé lẻ → từ chối ngay với **`400 PARTIAL_REFUND_NOT_SUPPORTED`**.
- **Điều kiện gọi:**
  - **Khách tự hoàn (`POST /api/bookings/{id}/refund`):**
    - `CINESTAR`: Không có endpoint này.
    - `CGV`: Chỉ cho phép khi `now <= showtime.starts_at - 60 phút` (quá mốc → `REFUND_WINDOW_CLOSED`).
    - `LOTTE`: Chỉ cho phép khi `now <= showtime.starts_at - 120 phút` (quá mốc → `REFUND_WINDOW_CLOSED`).
  - **Admin hoàn (`POST /api/admin/bookings/{id}/cancel`):**
    - Cả 3 rạp: Cho phép khi `now < showtime.ends_at` (hết suất → `SHOWTIME_ENDED`).
- **Quy trình nguyên tử (Atomic Transaction):**
  1. Khóa dòng `bookings` (`SELECT ... FOR UPDATE`). Nếu đã `REFUNDED` → trả về idempotent (không đảo tiền/điểm 2 lần). Nếu không phải `CONFIRMED` → `NOT_REFUNDABLE`.
  2. Kiểm tra toàn bộ `tickets` của đơn: nếu **có bất kỳ 1 vé nào `status = 'USED'`** → chặn ngay với **`409 TICKET_USED`** (`BR-13`).
  3. Cập nhật:
     - `bookings.status = 'REFUNDED'`, `refunded_at = now()`, `refund_amount = bookings.total`.
     - `tickets.status = 'CANCELLED'` (chỉ những vé `VALID`; vé `USED` không bao giờ bị ghi đè).
     - `booking_seats.active = false` (trả ghế về `AVAILABLE` cho khách khác mua).
  4. Ghi bảng `payments` chuẩn hóa (`F-015`): `tx_type = 'REFUND'`, `tx_status = 'SUCCESS'`, `amount = bookings.total` (dương), idempotency key `refund-<bookingId>`.
  5. **Hoàn tác Voucher & Loyalty (`CGV` & `LOTTE`):**
     - **Voucher:** `CGV` chuyển `voucher_redemptions` sang `REVERSED` và giảm `vouchers.used_count` đúng 1 lần; `LOTTE` tự động giải phóng vì đếm lượt theo trạng thái đơn.
     - **Điểm & Hạng:** Xem chi tiết Flow 12.
  6. Ghi `audit_logs` (và tạo in-app `notifications` cho khách ở `CGV`).

---

### Flow 12: Thành Viên, Sổ Cái Điểm Âm & Hạ/Nâng Hạng (`CGV` & `LOTTE`)

1. **Khi đơn → `CONFIRMED` (Tích điểm & Lên hạng):**
   - **`CGV`:**
     - Nếu đơn có dùng điểm (`points_used > 0`): trừ atomic `UPDATE users SET points = points - ? WHERE id = ? AND points >= ?`, ghi `loyalty_transactions(kind='REDEEM')`.
     - Tính điểm tích lũy theo tỉ lệ hạng hiện tại trên phần thực trả: `earned = floor((paidSeats × ticket% + paidFnb × fnb%) / 100 / 1000)`. Ràng buộc `uq_loyalty_booking_kind` đảm bảo mỗi đơn chỉ có tối đa 1 `EARN` và 1 `REDEEM`.
     - Cộng `users.annual_spend += total` và tính lại hạng: `MEMBER (0)` → `SILVER (2.000.000đ)` → `GOLD (4.000.000đ)` → `PLATINUM (8.000.000đ)`. Nếu đổi hạng → ghi `membership_tier_history`.
   - **`LOTTE`:**
     - Cộng `earned = floor(total / 1000)` vào `memberships.points`, ghi `loyalty_ledger(kind='EARN')`.
     - Tính hạng theo điểm: `MEMBER (<1500)` → `VIP (≥1500)` → `VVIP (≥4000)`.
2. **Khi đơn → `REFUNDED` (Thu hồi điểm âm `F-016` & Hạ hạng `SD-05`):**
   - **Thu hồi điểm không kẹp sàn 0 (`F-016 / SD-04`):**
     - Đã gỡ constraint `points >= 0` trên `users` (`CGV`) và `memberships` (`LOTTE`).
     - Trừ thẳng toàn bộ số điểm đã tích từ đơn đó (và hoàn trả `points_used` nếu có ở `CGV`). Nếu khách đã lỡ tiêu số điểm vừa tích ở đơn khác → số dư điểm trở thành **số âm (công nợ điểm minh bạch)** và được ghi đầy đủ vào `loyalty_transactions` (`CGV`) / `loyalty_ledger(kind='REVERT')` (`LOTTE`).
   - **Tính lại hạng thành viên (`SD-05`):**
     - `CGV`: Giảm `users.annual_spend -= total`, gọi `recalculateTier` để hạ hạng nếu tụt xuống dưới ngưỡng, đồng thời ghi vết vào bảng **`membership_tier_history(previous_tier, new_tier, annual_spend, reason, booking_id)`**.
     - `LOTTE`: Cập nhật lại `memberships.tier` ngay lập tức theo số `points` mới sau khi trừ.
3. **Xem thông tin thành viên & thông báo:**
   - `CGV`: `GET /api/me/membership`, `GET /api/membership/tiers`, `GET /api/me/notifications`, `POST /api/me/notifications/read`.
   - `LOTTE`: `GET /api/my/membership`.

---

### Flow 13: Quản Trị Admin, Analytics, Phân Công Rạp & Audit Log

1. **Phân công rạp cho Staff (`F-014 / MR-05` — Backend cả 3 rạp):**
   - `GET /api/admin/staff-cinemas`: xem danh sách phân công hiện tại.
   - `POST /api/admin/staff-cinemas`: gán `(staffId, cinemaId)` với `status = 'ACTIVE'`, ghi `assigned_by`, `assigned_at`.
   - `DELETE /api/admin/staff-cinemas/{staffId}/{cinemaId}`: thu hồi (`status = 'REVOKED'`).
   - *Lưu ý:* Migration cố ý **không** tự động cấp toàn bộ rạp cho staff cũ; admin phải gán tường minh.
2. **Thống kê & Phân tích (`AdminStatsController`, `AdminAnalyticsController`):**
   - `GET /api/admin/stats` & `GET /api/admin/analytics`: tính doanh thu từ `sum(total)` các đơn `CONFIRMED` (đơn `REFUNDED` tự loại trừ); lọc theo khoảng thời gian (`INVALID_DATES`, `INVALID_RANGE`).
3. **Tính năng Admin mở rộng riêng của `LOTTE` (`SandboxController`):**
   - CRUD Khuyến mãi nội dung: `/api/admin/promotions` (công khai tại `/api/promotions`, `/api/promotions/{slug}`).
   - CRUD Voucher: `/api/admin/vouchers`, bật/tắt `PATCH /api/admin/vouchers/{id}/active`.
   - Tra cứu toàn cục: `/api/admin/payments`, `/api/admin/tickets`, `/api/admin/users`, `/api/admin/audit-logs`, `/api/admin/reports/revenue`.
   - Import dữ liệu: `POST /api/admin/import` (`PublicDataImporter`), xem nguồn dữ liệu tại `GET /api/meta/data-sources`.

---

## 6. Ma Trận So Sánh Tổng Hợp 3 Rạp

| Tính năng / Chính sách | `CINESTAR` | `CGV` | `LOTTE` |
|---|---|---|---|
| **Hold ghế & Concurrency (`BR-01..05`)** | 5 phút | 8 phút | 5 phút |
| **Bản đồ rạp & Chỉ đường (OSM/OSRM)** | Có | Có | Có |
| **Combo bắp nước (`BR-07`)** | Có | Có (recompute voucher) | Có (đổi combo xóa voucher) |
| **Loại vé (`ADULT/STUDENT/CHILD/SENIOR`)** | Không | Có | Không |
| **Giới hạn độ tuổi & Đơn toàn `CHILD` (`F-008`)** | Chặn phim `C` | Đầy đủ `P/K/T13/T16/T18/C` + cảnh báo toàn `CHILD` | Chặn phim `C` |
| **Voucher + `per_user_limit` + Snapshot (`F-004`, `F-007`)** | Không | Có (đa điều kiện + snapshot) | Có (`per_user_limit` mặc định 1 + snapshot) |
| **Điều chỉnh đơn `1đ–999đ` → `0đ`** | N/A | Có (`confirm-free`) | Có (`confirm-free`) |
| **MoMo Test + Payment Cutoff (`starts_at`) + Đối soát** | Có | Có | Có |
| **Bảng `payments` chuẩn hóa (`F-015`)** | Có | Có | Có |
| **Khách tự hoàn vé (`BR-12`)** | Không | Trước `60'` | Trước `120'` |
| **Admin hoàn vé (chặn hoàn lẻ, chưa `USED`)** | Trước `ends_at` | Trước `ends_at` | Trước `ends_at` |
| **Soát vé `[starts_at - 60m, ends_at)` (`F-013`)** | Có | Có (+ cảnh báo `CHILD`/ID) | Có |
| **Phân quyền Staff theo rạp (`F-014`)** | Có (BE) | Có (BE) | Có (BE) |
| **Điểm thành viên, Điểm âm (`F-016`) & Hạ hạng (`SD-05`)** | Không | Tích + Tiêu + Điểm âm + `tier_history` | Chỉ tích + Điểm âm (`loyalty_ledger`) + Hạ hạng |
| **Thông báo in-app / Khuyến mãi nội dung** | Không | Thông báo in-app + Promotions | Promotions + Admin reports/import |

---

## 7. Sơ Đồ Máy Trạng Thái & Bất Biến Bắt Buộc

### 7.1. Booking State Machine
```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: hold() (tối đa 1 đơn/khách/suất)
    PENDING_PAYMENT --> CONFIRMED: MoMo PAID / Demo SUCCESS / confirm-free
    PENDING_PAYMENT --> CANCELLED: Khách/Admin hủy hoặc hold mới cùng suất (BR-04)
    PENDING_PAYMENT --> EXPIRED: Quá hold_expires_at (lazy / requireLivePending / job 30s)
    CONFIRMED --> REFUNDED: Hoàn 100% (chưa có vé USED, đúng cutoff)
```

### 7.2. MoMo Order State Machine (`momo_orders`)
```mermaid
stateDiagram-v2
    [*] --> CREATED: create() (đóng băng giỏ, hold >= 15')
    CREATED --> PAID: HMAC hợp lệ + đúng tiền + đơn còn hạn & chưa starts_at
    CREATED --> FAILED: HMAC hợp lệ báo thất bại
    FAILED --> PAID: Thành công đến sau + đơn còn hợp lệ
    CREATED --> NOT_APPLIED: Tiền đã về nhưng đơn hết hạn / sai tiền / quá giờ
    FAILED --> NOT_APPLIED: Thành công đến muộn, không áp được
    NOT_APPLIED --> REFUNDED: Admin đối soát hoàn tiền (1 lần)
```

### 7.3. Ticket State Machine (`tickets`)
```mermaid
stateDiagram-v2
    [*] --> VALID: Booking CONFIRMED (1 vé / 1 booking_seat)
    VALID --> USED: Staff redeem trong [starts_at - 60m, ends_at)
    VALID --> CANCELLED: Booking REFUNDED / CANCELLED
```

### 7.4. 8 Bất Biến Bắt Buộc (Invariants — Tuyệt Đối Không Phá Vỡ)

1. **INV-01 (Chống double-booking ghế):** `uq_booking_seats_live (showtime_id, seat_id) WHERE active` đảm bảo không bao giờ 2 đơn cùng chiếm 1 ghế.
2. **INV-02 (1 đơn PENDING / khách / suất):** `uq_bookings_one_pending` + advisory lock.
3. **INV-03 (Khớp tiền cổng thanh toán):** Giỏ bị đóng băng khi có `momo_orders = CREATED`; kiểm tra lại `bookings.total == paid_amount` khi áp.
4. **INV-04 (Không mất dấu tiền đã thu):** `applyGatewayResult` chạy trong `REQUIRES_NEW`; lỗi áp đơn khi đã thu tiền bắt buộc ghi `momo_orders = NOT_APPLIED`.
5. **INV-05 (Loại trừ Soát vé vs Hoàn tiền):** Cả hai cùng khóa dòng `bookings FOR UPDATE`; `USED` là trạng thái cuối; đơn có bất kỳ vé `USED` nào cấm hoàn.
6. **INV-06 (Không hoàn một phần):** Mọi hoàn tiền phải bằng đúng 100% `bookings.total` (`400 PARTIAL_REFUND_NOT_SUPPORTED`).
7. **INV-07 (Payment Cutoff):** Cấm tạo/xác nhận thanh toán khi `now >= starts_at` (`409 SHOWTIME_STARTED`).
8. **INV-08 (Phân quyền Staff theo rạp):** Mọi API `/api/staff/**` bắt buộc kiểm tra `staff_cinemas(status='ACTIVE')`.

---

## 8. Kịch Bản Concurrency & SQL Kiểm Chứng

### 15 Kịch Bản Đồng Thời Trọng Yếu (`docs/business/18-concurrency-test-scenarios.md`)

| Mã | Kịch bản | Kỳ vọng bắt buộc |
|---|---|---|
| **CT-01** | 20 khách giữ cùng 1 ghế đồng thời | Đúng 1 thành công, 19 lỗi `SEAT_UNAVAILABLE`; 1 dòng `booking_seats` active |
| **CT-02** | A giữ `[1,2]`, B giữ `[2,3]` đồng thời | 1 đơn thành công, đơn kia rollback toàn bộ (không giữ lẻ 1 ghế) |
| **CT-03** | B giữ ghế của A đúng sát mốc `hold_expires_at` khi A thanh toán | Không bao giờ cả 2 cùng `CONFIRMED` |
| **CT-04** | MoMo `IPN` và `return` tới cùng lúc | 1 `payments`, đúng số vé, `momo_orders = PAID` |
| **CT-05** | 2 đơn MoMo của cùng 1 booking đều được thanh toán | 1 `PAID`, 1 `NOT_APPLIED` |
| **CT-06** | Đổi combo song song với IPN tới | Giỏ bị chặn (`PAYMENT_IN_PROGRESS`) hoặc `NOT_APPLIED`; không `CONFIRMED` với tổng sai |
| **CT-07** | Soát vé (`redeem`) song song với Hoàn tiền (`refund`) | Chỉ 1 bên thắng (nhờ khóa `bookings FOR UPDATE`); không có đơn `REFUNDED` mà vé `USED` |
| **CT-08** | 10 máy quét cùng `redeem` 1 mã QR | 1 `REDEEMED`, 9 `ALREADY_USED` |
| **CT-09** | 2 khách thanh toán cùng lúc với voucher còn 1 lượt cuối | 1 `CONFIRMED`, 1 `VOUCHER_EXHAUSTED` |
| **CT-10** | 1 khách, 2 suất, cùng mã `per_user_limit = 1` thanh toán đồng thời | Tối đa 1 lượt thành công (`VOUCHER_USER_LIMIT`) |
| **CT-11** | Voucher `max_redemptions = 1` hết hạn trên đơn A (`LOTTE`) | B áp được mã ngay sau khi đơn A hết hạn |
| **CT-12** | 1 khách dùng cùng số dư điểm cho 2 đơn đồng thời (`CGV`) | 1 thành công, 1 `NOT_ENOUGH_POINTS` |
| **CT-13** | 2 Admin tạo suất chồng giờ cùng phòng | 1 thành công, 1 `HALL_OVERLAP` (nhờ khóa `halls`) |
| **CT-14** | Job `expireAll` chạy song song với `simulatePayment(SUCCESS)` sát hạn | Hoặc `CONFIRMED` với ghế active, hoặc `EXPIRED` với ghế inactive |
| **CT-15** | 2 request `refund` chạy song song cho cùng 1 đơn | 1 dòng `REFUND`, điểm/voucher chỉ hoàn tác đúng 1 lần |

### Câu SQL Kiểm Chứng Toàn Vẹn DB (Chạy Sau Mọi Thay Đổi Lớn)
```sql
-- 1. Không có ghế nào bị claim 2 lần trong cùng suất chiếu
SELECT showtime_id, seat_id FROM booking_seats WHERE active GROUP BY 1,2 HAVING count(*) > 1;

-- 2. Mọi đơn CONFIRMED phải có đủ vé cho từng ghế active
SELECT b.id FROM bookings b
JOIN booking_seats bs ON bs.booking_id = b.id AND bs.active
LEFT JOIN tickets t ON t.booking_seat_id = bs.id
WHERE b.status = 'CONFIRMED' AND t.id IS NULL;

-- 3. Không có đơn REFUNDED nào chứa vé đã USED
SELECT b.id FROM bookings b
JOIN tickets t ON t.booking_id = b.id
WHERE b.status = 'REFUNDED' AND t.status = 'USED';

-- 4. Không có giao dịch payments nào lưu số tiền âm (F-015)
SELECT id, tx_type, amount FROM payments WHERE amount < 0;
```

---

## 9. Bảng Truy Vết UI → API → Service → DB

| Bước nghiệp vụ | UI (`CINESTAR` / `CGV`) | UI (`LOTTE`) | API Endpoint | Backend Service / Controller | Bảng DB chính |
|---|---|---|---|---|---|
| **Duyệt phim** | `/movies`, `/movies/:id` | `/movies/now-showing`, `/movies/coming-soon`, `/movies/:slug` | `GET /api/movies`, `/api/movies/{id}`, `/by-slug/{slug}` | `MovieController` | `movies` |
| **Tìm rạp & Bản đồ** | `/cinemas`, `/cinemas/:id` | `/cinemas`, `/cinemas/:id` | `GET /api/cinemas`, `POST /api/cinemas/nearby`, `/api/geo/*` | `CinemaScheduleController`, `GeoController`, `TileProxyController` | `cinemas` |
| **Chọn suất chiếu** | `/showtimes` (`CGV`), trang phim/rạp | `/booking/showtime` | `GET /api/showtimes?movieId&cinemaId&date` | `ShowtimeService.listPublic` | `showtimes`, `ticket_prices` |
| **Sơ đồ ghế** | `/showtimes/:id/seats` | `/booking/seats` | `GET /api/showtimes/{id}/seats` | `ShowtimeService.seatMap` | `seats`, `booking_seats`, `bookings` |
| **Giữ ghế** | Nút tiếp tục trên sơ đồ | Nút tiếp tục trên sơ đồ | `POST /api/bookings/hold` | `BookingService.hold` | `bookings`, `booking_seats` |
| **Combo bắp nước** | `/checkout` | `/booking/combos` | `PUT /api/bookings/{id}/concessions` | `BookingService.setConcessions` | `booking_concessions`, `concessions` |
| **Loại vé / Voucher / Điểm** | `/checkout` (`CGV`) | `/booking/payment` (voucher) | `CGV`: `PUT .../ticket-types`, `PUT/DELETE .../voucher`, `PUT .../points` · `LOTTE`: `POST .../voucher` | `CommerceService` (`CGV`) / `BookingService` (`LOTTE`) | `booking_seats`, `vouchers`, `voucher_redemptions`, `users` / `memberships` |
| **Thanh toán Free / Demo** | `/checkout` | `/booking/payment` | `POST /api/bookings/{id}/confirm-free`, `POST /api/demo-payments/{id}/simulate` | `BookingService` | `bookings`, `payments`, `tickets` |
| **Thanh toán MoMo** | `/checkout` → MoMo → `/booking/success/:id` | Tương tự | `POST /api/payments/momo/{id}`, `GET /return`, `POST /ipn`, `POST /{id}/check` | `MomoService`, `BookingService.applyGatewayResult` | `momo_orders`, `payments`, `tickets` |
| **Đối soát MoMo** | `/admin` (`ReconciliationPage`) | `/admin` (`ReconciliationPage`) | `GET /api/admin/payments/reconciliation`, `POST .../refunded` | `MomoController`, `MomoService` | `momo_orders`, `audit_logs` |
| **Vé của tôi & Tự hoàn** | `/my-tickets` | `/my-tickets`, `/profile/bookings` | `GET /api/my/tickets`, `GET /api/my/bookings`, `POST /api/bookings/{id}/refund` | `TicketController`, `CommerceService` / `BookingService` | `tickets`, `bookings`, `payments`, `loyalty_*`, `membership_tier_history` |
| **Thành viên** | `/membership` (`CGV`) | `/membership` | `GET /api/me/membership` (`CGV`) / `GET /api/my/membership` (`LOTTE`) | `CommerceController` / `SandboxController` | `users`, `membership_tiers`, `loyalty_transactions` / `memberships`, `loyalty_ledger` |
| **Soát vé Staff** | `/staff/tickets` | `/staff/tickets` | `POST /api/staff/tickets/verify`, `/redeem`, `GET /api/staff/showtimes/today` | `TicketController`, `StaffCinemaService` | `tickets`, `bookings`, `staff_cinemas` |
| **Quản trị & Thống kê** | `/admin/*` | `/admin/*` | `/api/admin/**` | Các `*Controller`, `AdminStatsController`, `AdminAnalyticsController`, `SandboxController` | Toàn bộ schema + `audit_logs` |

---

## 10. Từ Điển Mã Lỗi (`ApiException`) & Danh Mục API Đầy Đủ

### 10.1. Các Mã Lỗi Nghiệp Vụ Cốt Lõi (AI Cần Biết Để Test & Xử Lý UI)

| Nhóm | Mã lỗi | Ý nghĩa chính xác |
|---|---|---|
| **Auth / RBAC** | `EMAIL_TAKEN`, `STAFF_CINEMA_FORBIDDEN` (`403`), `PROFILE_UNSUPPORTED` | Trùng email; nhân viên chưa được gán rạp trong `staff_cinemas` |
| **Phim / Suất / Phòng** | `MOVIE_ARCHIVED` (`409`), `MOVIE_PROHIBITED_C`, `DURATION_UNKNOWN`, `PAST_SHOWTIME`, `HALL_INACTIVE`, `HALL_OVERLAP` (`409`), `HAS_BOOKINGS`, `ROOM_HAS_ACTIVE_BOOKINGS` (`409`), `SHOWTIME_HAS_PAID_TICKETS` (`409`), `SEAT_ALREADY_SOLD` (`409`), `PRICE_MISSING`, `INVALID_PRICE` | Bảo vệ tính toàn vẹn lịch chiếu, phòng/ghế đang có đơn, phim đã lưu trữ hoặc bị cấm `C` |
| **Giữ ghế & Combo** | `NO_SEATS`, `TOO_MANY_SEATS`, `DUPLICATE_SEATS`, `INVALID_SEATS`, `CINEMA_MISMATCH` (`409`), `SEAT_UNAVAILABLE` (`409`), `HOLD_EXPIRED` (`409`), `DUPLICATE_ITEM`, `INVALID_ITEM`, `ITEM_UNAVAILABLE` | Lỗi chọn ghế, tranh chấp đồng thời, hết hạn giữ ghế, lỗi combo |
| **Loại vé / Voucher / Điểm** | `SEAT_NOT_IN_BOOKING`, `INVALID_TICKET_TYPE`, `GUARDIAN_REQUIRED_FOR_K`, `VOUCHER_EXPIRED`, `VOUCHER_EXHAUSTED`, `VOUCHER_USER_LIMIT`, `DUPLICATE_CODE`, `INVALID_POINTS`, `NOT_ENOUGH_POINTS`, `POINTS_EXCEED_TOTAL` | Lỗi tuổi/vé `CHILD`, hết lượt hoặc vượt `per_user_limit`, thiếu điểm |
| **Thanh toán & MoMo** | `PAYMENT_IN_PROGRESS` (`409`), `SHOWTIME_STARTED` (`409`), `ALREADY_CONFIRMED`, `IDEMPOTENCY_KEY_REQUIRED`, `IDEMPOTENCY_KEY_REUSED`, `MOMO_AMOUNT`, `MOMO_UNREACHABLE`, `MOMO_CREATE_FAILED`, `AMOUNT_MISMATCH`, `NOT_APPLIED` | Đóng băng giỏ, quá Payment Cutoff, lỗi gọi cổng hoặc sai tiền |
| **Soát vé & Hoàn tiền** | `TOO_EARLY`, `EXPIRED`, `ALREADY_USED`, `TICKET_USED` (`409`), `NOT_CANCELLABLE`, `NOT_REFUNDABLE`, `REFUND_WINDOW_CLOSED`, `SHOWTIME_ENDED`, `PARTIAL_REFUND_NOT_SUPPORTED` (`400`) | Lỗi cửa sổ soát vé, chặn hoàn khi đã soát hoặc yêu cầu hoàn lẻ |
| **Bản đồ / Geo** | `INVALID_COORDINATES`, `INVALID_RADIUS`, `NO_DESTINATION`, `ROUTE_TOO_LONG` | Lỗi đầu vào tìm rạp gần nhất & định tuyến OSRM |

### 10.2. Tài Liệu Tham Chiếu Tiếp Theo Trong Repo
- **14 chính sách mới nhất & map file:** `reports/business-policy-implementation/01-business-policy-decisions.md`, `02-implementation-mapping.md`, `09-remaining-issues.md`, `10-final-summary.md`
- **State machines & concurrency:** `docs/business/repair/BOOKING_STATE_MACHINE.md`, `PAYMENT_STATE_MACHINE.md`, `TICKET_STATE_MACHINE.md`, `VOUCHER_LIFECYCLE.md`, `CONCURRENCY_TEST_REPORT.md`
- **Bản đồ & định vị:** `CINESTAR/docs/CINEMA_LOCATION_BUSINESS_FLOW.md`, `CINEMA_ROUTING_ARCHITECTURE.md`
- **Đặc tả chi tiết gốc 30 file:** `docs/business/01-system-scope.md` → `30-final-audit-report.md`
