# Hướng Dẫn AI Đọc Guideline & Nghiệp Vụ Toàn Bộ 3 Project Rạp Phim (CGV, CINESTAR, LOTTE)

> **Mục đích:** Tài liệu đầu mối (Master Entry Guide) giúp AI agent hiểu nhanh, đọc đúng thứ tự, không bị nhiễu bởi tài liệu cũ, và nắm trọn vẹn **kiến trúc, quy tắc nghiệp vụ, luồng end-to-end (flow), máy trạng thái (state machine), bất biến (invariants) và sự khác biệt** giữa 3 hệ thống rạp phim `CGV/`, `CINESTAR/`, `LOTTE/` trong repository `mimi-ai`.

---

## 1. Phạm Vi & Bối Cảnh Repository

Trong repository `mimi-ai` tồn tại **2 nhóm dự án hoàn toàn tách biệt**:

1. **Ứng dụng MiMi (thư mục gốc `frontend/`, `AGENTS.md`, `README.md`, `docs/design/`):**
   - Ứng dụng AI voice-first demo (hiện chỉ làm frontend UI/UX, `backend/` để trống).
   - **Không** dùng chung backend hay nghiệp vụ đặt vé thật với 3 project rạp phim.
2. **3 Project Rạp Phim Full-Stack Độc Lập (`CGV/`, `CINESTAR/`, `LOTTE/`):**
   - Mỗi project là một hệ thống đặt vé xem phim hoàn chỉnh gồm **Backend (Spring Boot + PostgreSQL + Flyway)** và **Frontend (React + TypeScript + Vite + Tailwind + Playwright E2E)**.
   - Dùng chung bộ sinh dữ liệu demo tại `seed-data/` và tài liệu nghiệp vụ tổng hợp tại `docs/business/` + `reports/business-policy-implementation/`.

### Cảnh Báo Quan Trọng Cho AI: Ánh Xạ Tên Lịch Sử (Rebrand Mapping)

Nhiều tài liệu audit cũ trong `docs/business/01..30` được viết trước khi đổi tên thương hiệu. Khi đọc tài liệu cũ, AI **bắt buộc** ánh xạ đúng như sau:

| Tên thư mục hiện tại | Tên cũ trong docs audit | Package Java | Database mặc định / Demo DB |
|---|---|---|---|
| **`CINESTAR/`** | `NEMA` | `com.sandbox.cinema` | `cinema` / `cinestar_demo` |
| **`CGV/`** | `LUMIO` | `com.sandbox.cinema` | `lumio` / `cgv_demo` |
| **`LOTTE/`** | `LOTTE` | `com.sandbox.lotte` | `lotte` / `lotte_demo` |

---

## 2. Guideline Cho AI Khi Đọc & Làm Việc Trên 3 Project

### 2.1. Thứ Tự Nguồn Chân Lý (Source of Truth Hierarchy)

Khi có mâu thuẫn giữa các tài liệu, AI **phải tin theo thứ tự ưu tiên từ cao xuống thấp**:

1. **Mã nguồn hiện tại & Flyway migrations mới nhất** (`V20__transaction_integrity.sql`, `V21/V22__business_policies.sql`) — chân lý tuyệt đối về hành vi thực tế.
2. **`reports/business-policy-implementation/`** (`01-business-policy-decisions.md` đến `10-final-summary.md`) — ghi nhận **14 chính sách nghiệp vụ chính thức** đã triển khai sau đợt audit & repair.
3. **`docs/business/repair/`** — báo cáo sửa lỗi nền tảng (state machine, concurrency, transaction integrity, cross-cinema matrix).
4. **`docs/business/01-system-scope.md` → `30-final-audit-report.md`** — đặc tả & audit ban đầu (rất chi tiết về cấu trúc, nhưng một số mục "Chưa có / Lỗ hổng" như `F-004`, `F-007`, `F-008`, `F-012`, `F-013`, `F-014`, `F-015`, `F-016`, `F-021`, `SD-05` **đã được sửa** ở tầng 2).
5. **Tài liệu nội bộ từng project** (`CGV/docs/`, `CINESTAR/docs/`, `LOTTE/docs/`) — tham khảo chi tiết về UI, bản đồ/định vị (Geo/Map/OSRM), QA.

### 2.2. Lộ Trình Đọc Nhanh Theo Tác Vụ

| Mục tiêu của AI | File cần đọc ngay theo thứ tự |
|---|---|
| **Hiểu tổng quan & nghiệp vụ chung** | File này → `reports/business-policy-implementation/01-business-policy-decisions.md` → `docs/business/05-business-rules-catalog.md` |
| **Sửa luồng đặt vé / giữ ghế / thanh toán** | `docs/business/06-booking-spec.md`, `07-seat-hold-spec.md`, `08-payment-spec.md` → `docs/business/repair/BOOKING_STATE_MACHINE.md`, `PAYMENT_STATE_MACHINE.md` → `BookingService.java`, `MomoService.java` |
| **Sửa voucher / điểm / hạng / loại vé** | `docs/business/11-pricing-promotion-spec.md`, `12-membership-loyalty-spec.md` → `docs/business/repair/VOUCHER_LIFECYCLE.md` → `CGV/.../CommerceService.java`, `LOTTE/.../BookingService.java` |
| **Sửa soát vé / hoàn tiền / phân quyền Staff** | `docs/business/09-ticket-checkin-spec.md`, `10-refund-cancellation-spec.md` → `docs/business/repair/TICKET_STATE_MACHINE.md` → `TicketController.java`, `StaffCinemaService.java` |
| **Sửa bản đồ rạp / tìm đường (Geo/Map)** | `CINESTAR/docs/CINEMA_LOCATION_BUSINESS_FLOW.md`, `CINEMA_ROUTING_ARCHITECTURE.md` → `geo/GeoController.java`, `OsrmRouter.java`, `PhotonGeocoder.java` |
| **Chạy demo / nạp dữ liệu / kiểm thử** | `seed-data/README.md` → `reports/business-policy-implementation/09-remaining-issues.md` & `10-final-summary.md` |

### 2.3. Nguyên Tắc Bắt Buộc & Cạm Bẫy Cần Tránh

- **Không sửa 1 rạp rồi quên 2 rạp còn lại:** 3 project dùng chung lõi `BookingService`, `MomoService`, `ShowtimeService`, `TicketController`, `StaffCinemaService`, `SecurityConfig`. Khi sửa quy tắc chung, phải kiểm tra và đồng bộ trên cả 3 project (lưu ý `LOTTE` dùng package `com.sandbox.lotte`, còn `CGV` và `CINESTAR` dùng `com.sandbox.cinema`).
- **Không suy diễn từ tài liệu cũ:** Luôn đối chiếu `reports/business-policy-implementation/02-implementation-mapping.md` để biết policy nào đã được implement vào code.
- **Không tích hợp cổng thanh toán thật:** `MomoService` chủ đích chỉ cho phép endpoint `test-payment.momo.vn`. Mọi hoàn tiền đều là mô phỏng (không gọi MoMo refund API thật).
- **Cookie `SameSite=Strict`:** Frontend dev server bắt buộc proxy `/api` về backend cùng origin (`vite.config.ts`) để cookie phiên hoạt động.
- **Kiểm tra trạng thái tồn đọng trước khi kết luận:** Xem `reports/business-policy-implementation/09-remaining-issues.md` (ví dụ: UI admin phân công `staff_cinemas` đang chờ bổ sung; cần restart backend để nạp `V21`/`V22` và chạy lại Playwright E2E).

---

## 3. Tổng Quan Kiến Trúc & Thông Số Kỹ Thuật 3 Project

### 3.1. Bảng So Sánh Kỹ Thuật

| Hạng mục | `CINESTAR/` (ex-NEMA) | `CGV/` (ex-LUMIO) | `LOTTE/` |
|---|---|---|---|
| **Định vị nghiệp vụ** | Lõi đặt vé tinh gọn (Core Cinema) | Đầy đủ nhất: Loại vé, độ tuổi, voucher đa điều kiện, tích + tiêu điểm, hạng thành viên, thông báo | Đặt vé + Voucher đơn giản + Tích điểm/hạng + Khuyến mãi + Import dữ liệu |
| **Backend Port** | `8088` | `8089` | `8091` |
| **Frontend Port** | `5180` (proxy → `8088`) | `5181` (proxy → `8089`) | `5183` (proxy → `8091`) |
| **Session Cookie** | `CINESTAR_SESSION` | `CGV_SESSION` | `LOTTE_SANDBOX_SESSION` |
| **Java Package** | `com.sandbox.cinema` | `com.sandbox.cinema` | `com.sandbox.lotte` |
| **DB mặc định / Demo** | `cinema` / `cinestar_demo` | `lumio` / `cgv_demo` | `lotte` / `lotte_demo` |
| **Flyway mới nhất** | `V22__business_policies.sql` | `V22__business_policies.sql` | `V21__business_policies.sql` |
| **Thời gian giữ ghế (`app.hold-minutes`)** | `5` phút | `8` phút | `5` phút |
| **Múi giờ nghiệp vụ** | `Asia/Ho_Chi_Minh` (DB lưu `timestamptz`) | `Asia/Ho_Chi_Minh` | `Asia/Ho_Chi_Minh` |
| **Tiền tệ** | `INT` VND (số nguyên) | `INT` VND | `INT` VND |

### 3.2. Tài Khoản Demo & Lệnh Vận Hành Nhanh

- **Tài khoản seed (`seed-data/README.md`):**
  - `admin@`, `staff@`, `customer@` kèm domain: `cgv.local`, `cinestar.local`, `lotte.sandbox`
  - Mật khẩu chung: `Demo@12345`
- **Khởi chạy backend demo:** `.\seed-data\scripts\run-demo.ps1 cgv|cinestar|lotte`
- **Seed & kiểm tra toàn vẹn dữ liệu:**
  - `python seed-data/scripts/seed.py --brand cgv|cinestar|lotte --dry-run|--apply`
  - `python seed-data/validators/integrity.py`

---

## 4. Tác Nhân, Xác Thực & Phân Quyền (Actors & RBAC)

| Tác nhân | Role / Cơ chế | Phạm vi quyền hạn thực tế (sau 14 chính sách) |
|---|---|---|
| **Khách vãng lai** | Anonymous | Xem phim công khai (ẩn `ARCHIVED`), danh sách rạp/bản đồ/chỉ đường, lịch chiếu, sơ đồ ghế, combo. **Không** giữ ghế được. |
| **Khách hàng** | `CUSTOMER` (Session Cookie) | Giữ ghế, chọn combo, thanh toán (demo/MoMo test), hủy đơn `PENDING`, xem đơn & vé của chính mình. Bảo vệ IDOR: `lockOwned`/`detailFor` trả `404` nếu truy cập đơn người khác. `CGV` & `LOTTE` có thêm voucher, tự hoàn vé, thành viên. |
| **Nhân viên rạp** | `STAFF` | Truy cập `/api/staff/**`: kiểm tra & soát vé, xem suất hôm nay, tra đơn theo mã. **Phân quyền theo rạp (`F-014 / MR-05`):** chỉ được thao tác trên các rạp đã được Admin gán trong bảng `staff_cinemas`; nếu chưa gán hoặc sai rạp → `403 STAFF_CINEMA_FORBIDDEN`. |
| **Quản trị viên** | `ADMIN` | Toàn quyền `/api/admin/**` + `/api/staff/**`: CRUD phim/rạp/phòng/ghế/suất/giá/combo/voucher, gán/thu hồi rạp cho staff (`staff_cinemas`), hoàn tiền đơn, xem thống kê/analytics & đối soát `NOT_APPLIED`. |
| **Cổng MoMo (Test)** | Không phiên — xác thực bằng **HMAC-SHA256** | Gọi `/api/payments/momo/return` và `/api/payments/momo/ipn`. So sánh chữ ký bằng hằng thời gian (constant-time); sai chữ ký sẽ bị bỏ qua. |
| **Scheduler hệ thống** | `@Scheduled expireAll` | Chạy mỗi `30s` (`app.expiry-sweep-ms`), chuyển đơn `PENDING_PAYMENT` quá hạn sang `EXPIRED` và nhả ghế (`booking_seats.active = false`). |

---

## 5. Chi Tiết Toàn Bộ Nghiệp Vụ & End-to-End Flows

### Sơ Đồ Luồng Đặt Vé Tổng Quát (End-to-End Happy Path)

```mermaid
flowchart LR
    A["1. Tìm phim / Rạp / Bản đồ"] --> B["2. Chọn suất chiếu"]
    B --> C["3. Xem sơ đồ ghế & Hold ghế<br/>(POST /api/bookings/hold)"]
    C --> D["4. Tùy chỉnh đơn (PENDING)<br/>Combo / Loại vé* / Voucher* / Điểm*"]
    D --> E{"5. Tổng tiền = 0đ?"}
    E -- "Có (hoặc 1–999đ điều chỉnh về 0đ)" --> F["Confirm Free"]
    E -- "Không (>= 1.000đ)" --> G["Thanh toán MoMo Test<br/>hoặc Demo Simulator"]
    F --> H["6. Booking CONFIRMED<br/>Sinh vé VALID + Cộng điểm*"]
    G -- "Thành công & đúng tiền & còn hạn" --> H
    H --> I["7. Soát vé tại rạp<br/>[starts_at - 60m, ends_at)"]
    H -. "Hủy / Hoàn hợp lệ<br/>(trước khi soát)" .-> J["8. Booking REFUNDED<br/>Hủy vé + Nhả ghế + Hoàn voucher/điểm*"]
```
*(Ghi chú: các bước có dấu `*` chỉ áp dụng cho `CGV` và/hoặc `LOTTE` tùy tính năng.)*

---

### Flow 1: Danh Mục Phim, Rạp, Bản Đồ (Geo/Map) & Lịch Chiếu

1. **Quản lý Phim (`MovieController`):**
   - Trạng thái: `NOW_SHOWING`, `COMING_SOON`, `SPECIAL`, `ARCHIVED` (`LOTTE` có thêm `ENDED`).
   - Xóa phim đã có suất chiếu → chuyển sang `ARCHIVED` (xóa mềm); chưa có suất → xóa cứng.
   - **Chính sách `F-021 / SD-15`:** Phim `ARCHIVED` bị ẩn khỏi danh sách công khai, chặn tạo suất chiếu mới và chặn giữ ghế/bán vé (`409 MOVIE_ARCHIVED`), nhưng vẫn giữ nguyên vé & lịch sử đơn đã mua.
   - **Chính sách `F-008 / SD-08`:** Phim có `age_rating = 'C'` (cấm phổ biến) bị chặn tạo suất và chặn giữ ghế trên cả 3 rạp.
   - Riêng `CGV`: phim tham chiếu có `duration_minutes = null` bị chặn xếp lịch (`DURATION_UNKNOWN`).

2. **Rạp, Phòng chiếu, Ghế & Bảo vệ dữ liệu đang hoạt động (`CinemaController`):**
   - Phân cấp: `cinemas` → `halls` → `seats` (`STANDARD`, `VIP`, `COUPLE`, cờ `active`).
   - **Chính sách `F-012 / SD-10`:** Trả `409` và chặn mọi thao tác phá vỡ đơn đang hoạt động:
     - Tắt phòng chiếu đang có đơn/suất hoạt động → `409 ROOM_HAS_ACTIVE_BOOKINGS`.
     - Ẩn suất chiếu đã có vé thanh toán → `409 SHOWTIME_HAS_PAID_TICKETS`.
     - Khóa hoặc đổi loại ghế đã bán/đang giữ → `409 SEAT_ALREADY_SOLD`.

3. **Tìm rạp, Bản đồ & Chỉ đường (`geo/` + `CinemaFinderPage.tsx`):**
   - Cả 3 project đều có hệ thống định vị: `GeoController`, `PhotonGeocoder` (tìm kiếm địa chỉ), `OsrmRouter` (tính khoảng cách & tuyến đường), `TileProxyController` (proxy bản đồ).
   - Luồng người dùng: cấp vị trí GPS hoặc nhập địa chỉ → tìm rạp gần nhất → xem khoảng cách/tuyến đường → bấm vào rạp (`CinemaPage`) để xem lịch chiếu theo ngày.

4. **Lịch chiếu (`ShowtimeService`):**
   - Tạo suất mới phải thỏa: giờ chiếu ở tương lai, phòng `active`, phim không `ARCHIVED` / không `C`, `ends_at = starts_at + duration`.
   - **Chống chồng lịch (BR-16):** Khóa dòng `halls` (`lockById`) để tuần tự hóa tạo đồng thời; kiểm tra không chồng bất kỳ suất nào (kể cả chưa publish) trong khoảng `[starts_at - 15', ends_at + 15']` (15 phút dọn phòng mỗi đầu).
   - **Sửa/Xóa suất (BR-17, BR-18):** Suất đã có claim ghế sống không được đổi phim/phòng/giờ; suất đã có đơn không được xóa.
   - **Truy vấn công khai (`/api/showtimes`):** Chỉ trả suất đã publish, chưa bắt đầu (`starts_at > now`), phim không `ARCHIVED`, rạp & phòng `active`.

---

### Flow 2: Sơ Đồ Ghế & Giữ Ghế Đồng Thời (Seat Map & Concurrency Hold)

1. **Hiển thị sơ đồ ghế (`ShowtimeService.seatMap`):**
   - Trạng thái trả về cho từng ghế:
     - `BLOCKED`: ghế đang tắt (`seats.active = false`).
     - `BOOKED`: thuộc đơn `CONFIRMED`.
     - `HELD`: thuộc đơn `PENDING_PAYMENT` còn hạn (`hold_expires_at > now`).
     - `AVAILABLE`: ghế trống (kể cả khi claim cũ đã quá hạn nhưng job 30s chưa kịp quét).
   - Kèm cờ `mine = true` nếu ghế đang được chính user hiện tại giữ.

2. **Luồng Giữ ghế (`POST /api/bookings/hold` → `BookingService.hold`):**
   - **Kiểm tra đầu vào:** 1–8 ghế, không trùng lặp (`BR-01`, `MAX_SEATS = 8`); suất published, chưa bắt đầu, rạp/phòng active, phim hợp lệ (`BR-02`); ghế thuộc đúng phòng, đang active, đã cấu hình giá (`BR-03`). Nếu gửi `cinemaId`, phải khớp rạp của suất (`CINEMA_MISMATCH`).
   - **Quy tắc 1 đơn PENDING / khách / suất (`BR-04`):** Dùng PostgreSQL advisory lock + partial unique index `uq_bookings_one_pending`. Khi khách giữ ghế mới cho cùng suất, hệ thống tự động hủy đơn `PENDING_PAYMENT` cũ của khách ở suất đó (`releasePendingOfUser`) và nhả ghế cũ.
   - **Nhả claim quá hạn (Lazy expiry):** Trước khi chèn, nhả các `booking_seats` hết hạn của đúng các ghế đang chọn (`expireStaleHolds`).
   - **Chống Double-Booking (Bất biến cốt lõi):** Chèn `bookings` (`PENDING_PAYMENT`, `hold_expires_at = now + hold-minutes`) và `booking_seats` kèm **snapshot giá ghế** (`booking_seats.price`). Unique partial index `uq_booking_seats_live ON booking_seats(showtime_id, seat_id) WHERE active` đảm bảo 2 khách giữ cùng ghế đồng thời → **đúng 1 thành công, 1 nhận `409 SEAT_UNAVAILABLE`**.

3. **3 Cơ chế Hết hạn Giữ ghế:**
   - Lazy trong `hold()` cho ghế bị tranh chấp.
   - Kiểm tra trực tiếp `requireLivePending` khi user thao tác trên đơn (`HOLD_EXPIRED`).
   - Background job `expireAll` chạy mỗi 30 giây.

---

### Flow 3: Tùy Chỉnh Đơn Hàng (Combo, Loại Vé & Quy Tắc Độ Tuổi)

Mọi thao tác dưới đây chỉ thực hiện được khi đơn đang `PENDING_PAYMENT`, còn hạn, và **chưa bị đóng băng do có `momo_orders` ở trạng thái `CREATED`** (nếu có → trả lỗi `PAYMENT_IN_PROGRESS`).

1. **Combo Bắp Nước (`PUT /api/bookings/{id}/concessions`):**
   - Số lượng 0–20 mỗi món, không trùng món, món phải `available = true` (`BR-07`). Snapshot `unit_price` vào `booking_concessions`.
   - **Khác biệt giữa rạp:**
     - `CGV`: gọi `CommerceService.recompute` (tự gỡ voucher nếu tổng mới không còn đạt đơn tối thiểu).
     - `LOTTE`: đổi combo sẽ **xóa voucher đang áp** (khách cần áp lại nếu muốn).
     - `CINESTAR`: chỉ cộng lại `total = seats_total + concessions_total`.

2. **Loại Vé & Chính Sách Độ Tuổi (Riêng `CGV` — `PUT /api/bookings/{id}/ticket-types`):**
   - 4 loại vé trong `ticket_types`: `ADULT` (0%), `STUDENT` (-20%), `CHILD` (-30%), `SENIOR` (-30%).
   - Công thức giá từng ghế: `round(base_price × (100 - pct) / 100 / 1000) × 1000`.
   - **Chính sách Độ tuổi (`MovieAgeRestrictionPolicy`, `F-008 / SD-08`):** Thực thi ở **cả `setTicketTypes` và bước thanh toán**:
     - Hỗ trợ phân loại: `P, K, T13, T16, T18, C`.
     - Chặn vé `CHILD` cho phim `T13`, `T16`, `T18`.
     - **Đơn toàn vé `CHILD`:**
       - Phim `K` (dưới 13 tuổi cần người giám hộ): **chặn hoàn toàn** (`GUARDIAN_REQUIRED_FOR_K`).
       - Phim `P` (mọi lứa tuổi): **cho phép**, tự động gắn cờ `child_only_warning` & `requires_counter_verification` để hiển thị cảnh báo cho nhân viên tại màn hình soát vé (`StaffPage.tsx`).

---

### Flow 4: Tính Giá, Voucher, Điểm & Điều Chỉnh Ngưỡng MoMo

1. **Giá vé cơ bản (`TicketPrice`):**
   - Cấu hình theo `(showtime_id, seat_type)`. Mặc định khi tạo suất: `STANDARD = 75.000đ`, `VIP = 95.000đ`, `COUPLE = 180.000đ`. Admin sửa qua `PUT /api/admin/showtimes/{id}/prices` (0 – 5.000.000đ). Đổi giá không ảnh hưởng đơn đã hold vì giá đã snapshot.

2. **Công thức Tổng Tiền (`bookings.total`):**
   - `CINESTAR`: `total = seats_total + concessions_total`
   - `LOTTE`: `total = max(0, seats_total + concessions_total - discount)`
   - `CGV`: `total = max(0, seats_total + concessions_total - discount_total - points_used × 1000)`

3. **Quy tắc Đơn `1đ – 999đ` (`CGV` & `LOTTE`):**
   - Cổng MoMo yêu cầu số tiền tối thiểu `1.000đ`. Nếu sau khi áp voucher/điểm mà tổng đơn rơi vào `[1..999]` VND, hệ thống **tự động điều chỉnh `total` về `0đ`**, lưu vết vào `original_amount` và `adjustment_amount`, và cho phép xác nhận qua luồng **`confirm-free`**.

4. **Vòng đời & So sánh Voucher (`CGV` vs `LOTTE`):**

| Đặc điểm | `CGV` (`CommerceService`) | `LOTTE` (`BookingService`) |
|---|---|---|
| **Kiểu giảm giá** | `PERCENT` (≤100%, có trần `max_discount`) hoặc `FIXED` | `PERCENT` hoặc `AMOUNT` |
| **Điều kiện áp dụng** | Thời hạn (`starts_at`/`ends_at`), `min_order`, `usage_limit`, `per_user_limit`, hạng thành viên, thứ trong tuần, phim, rạp | Thời hạn (`valid_until`), `min_order`, `max_redemptions`, `per_user_limit` (mặc định `1`, admin cấu hình — `F-004/SD-07`) |
| **Thời điểm giữ/trừ lượt** | Kiểm tra & trừ lượt lúc xác nhận thanh toán (`FOR UPDATE` trên dòng voucher) + snapshot khi áp | Giữ lượt ngay khi áp mã (kiểm tra atomic `FOR UPDATE` tính cả lượt đang giữ + đã thanh toán) |
| **Snapshot khi Admin tắt voucher (`F-007`)** | Lưu `voucher_discount_snapshot`, `voucher_reserved_at`, `voucher_reservation_expires_at`. Đơn đang giữ hợp lệ vẫn thanh toán được; đơn mới bị chặn | Lưu `voucher_discount_snapshot`, `voucher_reserved_at`, `voucher_reservation_expires_at`. Đơn đang giữ hợp lệ vẫn thanh toán được; đơn mới bị chặn |
| **Trả lượt khi Hủy/Hết hạn/Hoàn** | Hoàn vé chuyển bản ghi sang `REVERSED` và giảm `used_count` (idempotent) | Tính động từ trạng thái đơn → tự động trả lượt khi `EXPIRED`/`CANCELLED`/`REFUNDED` hoặc gỡ mã |

*(Lưu ý: `LOTTE` có thêm bảng `promotions` để admin đăng bài tin khuyến mãi công khai — bảng này chỉ hiển thị nội dung, không tự động trừ tiền.)*

---

### Flow 5: Thanh Toán, MoMo Test & Đối Soát (`Payment & Reconciliation`)

1. **Payment Cutoff (Cả 3 rạp):**
   - Mọi yêu cầu tạo thanh toán mới hoặc xác nhận thanh toán khi `now >= showtime.starts_at` đều bị chặn với **`409 SHOWTIME_STARTED`**.

2. **3 Kênh Xác Nhận Đơn:**
   - **Confirm Free (`total == 0`):** Xác nhận trực tiếp không qua cổng thanh toán (kể cả đơn 1đ–999đ đã điều chỉnh về 0đ).
   - **Demo Payment Simulator (`POST /api/demo-payments/{id}/simulate`):** Nhận `outcome` (`SUCCESS` / `FAILED` / `CANCELLED`) + `Idempotency-Key`. *Lưu ý: đây là cơ chế sandbox demo.*
   - **MoMo Test Gateway (`MomoController` / `MomoService`):**
     1. **Tạo lệnh (`POST /api/payments/momo/{bookingId}`):** Khóa đơn `PENDING`, kiểm tra `amount ∈ [1.000; 50.000.000]`, sinh `orderId = PREFIX + bookingId + "-" + millis`, ký HMAC-SHA256, gọi `https://test-payment.momo.vn/v2/gateway/api/create`.
     2. **Gia hạn giữ ghế & Đóng băng giỏ (`BR-06`):** Thành công → lưu `momo_orders(status = CREATED)`, gia hạn `hold_expires_at` lên **≥ 15 phút**, đóng băng giỏ hàng (mọi thao tác sửa combo/voucher/điểm bị chặn với `PAYMENT_IN_PROGRESS`; vẫn được phép hủy đơn).
     3. **Nhận kết quả (`GET /return`, `POST /ipn`, hoặc `POST /{id}/check`):**
        - Xác minh chữ ký HMAC-SHA256 (so sánh constant-time).
        - `SELECT ... FOR UPDATE` trên `momo_orders`. Nếu status khác `CREATED` (trừ trường hợp `FAILED → PAID` khi thành công đến sau) → bỏ qua (idempotent).
        - Đối chiếu số tiền MoMo trả về phải khớp `momo_orders.amount`.
        - Gọi `BookingService.applyGatewayResult` trong transaction riêng **`REQUIRES_NEW`** (để bản ghi `momo_orders` không bao giờ bị rollback dù xác nhận đơn thất bại):
          - Nếu đơn còn `PENDING_PAYMENT`, còn hạn, chưa tới giờ chiếu và `bookings.total == amount` → `momo_orders = PAID`, `bookings = CONFIRMED`, sinh vé, ghi `payments` (`momo-<orderId>-paid`).
          - Nếu đã nhận tiền từ MoMo nhưng đơn đã `EXPIRED`/`CANCELLED` hoặc sai tiền (`AMOUNT_MISMATCH`) → đánh dấu `momo_orders = NOT_APPLIED` để Admin xử lý hoàn tiền thủ công tại màn hình đối soát **`ReconciliationPage.tsx`** (`NOT_APPLIED → REFUNDED`).

3. **Chuẩn hóa bảng `payments` (`F-015` — Cả 3 rạp):**
   - `tx_type IN ('PAYMENT', 'REFUND')`
   - `tx_status IN ('PENDING', 'SUCCESS', 'FAILED')`
   - `amount` **luôn lưu số dương** (dùng `tx_type` để phân biệt thu/chi).

---

### Flow 6: Phát Hành Vé & Soát Vé Tại Rạp (Ticket Issuance & Check-in)

1. **Phát hành vé:**
   - Ngay khi đơn chuyển sang `CONFIRMED`, mỗi `booking_seats` active sinh đúng **1 bản ghi `tickets(status = VALID)`** nhờ ràng buộc `UNIQUE(booking_seat_id)` + `ON CONFLICT DO NOTHING` (`BR-10`).
   - Mã vé có dạng `<PREFIX>-<base64url 18-byte random>` (`CINESTAR`/`NEMA`, `CGV`/`LUMIO`, `LTS-DEMO-`), không chứa thông tin cá nhân (PII); mọi xác minh đều đi qua backend.

2. **Quy trình Soát vé (`TicketController` — `/api/staff/tickets/verify` & `/redeem`):**
   - **Phân quyền rạp (`F-014 / MR-05`):** Kiểm tra `StaffCinemaService` xem nhân viên có được phân công tại rạp của vé đó không → nếu không, trả `403 STAFF_CINEMA_FORBIDDEN`.
   - **Cửa sổ thời gian soát vé (`F-013 / SD-11`):** Khung hợp lệ là **`[starts_at - 60 phút, ends_at)`** (sử dụng `Clock` có thể inject để test):
     - Trước `starts_at - 60m` → trả **`TOO_EARLY`**.
     - Trong khung `[starts_at - 60m, ends_at)` → soát thành công **`REDEEMED`** (`tickets.status = USED`).
     - Từ `ends_at` trở đi → trả **`EXPIRED`**.
   - **Chống Race Condition (Soát đồng thời & Soát vs Hoàn tiền):**
     - Luồng soát và luồng hoàn **cùng khóa dòng `bookings` trước (`FOR UPDATE`)**, nên chỉ 1 bên thắng.
     - Trạng thái `USED` là trạng thái cuối (terminal), không bao giờ bị ghi đè thành `CANCELLED`.
     - Hai máy quét cùng quét 1 QR → đúng 1 máy thành công, máy kia báo đã sử dụng.
   - **Cảnh báo tại quầy (`CGV`):** `StaffPage.tsx` hiển thị loại vé thực tế (cần kiểm tra giấy tờ với `STUDENT`/`CHILD`/`SENIOR`) và cảnh báo `child_only_warning` / `requires_counter_verification` nếu là đơn toàn `CHILD` phim `P`.

---

### Flow 7: Hủy Đơn & Hoàn Tiền (Cancellation & Refund)

1. **Hủy đơn `PENDING_PAYMENT`:**
   - Khách hoặc Admin hủy → `bookings.status = CANCELLED`, nhả toàn bộ ghế (`booking_seats.active = false`), giải phóng voucher đang giữ (`LOTTE`).

2. **Hoàn tiền đơn `CONFIRMED` (toàn bộ là mô phỏng, không gọi MoMo Refund API):**
   - **Khách tự hoàn (`POST /api/bookings/{id}/refund`):**
     - `CINESTAR`: **Không hỗ trợ** (chỉ Admin hoàn).
     - `CGV`: Cho phép trước giờ chiếu **≥ 60 phút**.
     - `LOTTE`: Cho phép trước giờ chiếu **≥ 120 phút**.
   - **Admin hoàn (`POST /api/admin/bookings/{id}/cancel`):**
     - Cả 3 rạp: Cho phép khi suất chiếu chưa kết thúc (`now < ends_at`) và **chưa có bất kỳ vé nào ở trạng thái `USED`** (`BR-13`).
   - **Chặn hoàn một phần (Cả 3 rạp):**
     - Mọi yêu cầu hoàn số tiền nhỏ hơn `bookings.total` hoặc chọn lẻ ghế/vé đều bị từ chối với **`400 PARTIAL_REFUND_NOT_SUPPORTED`**.
   - **Hiệu ứng nguyên tử (Atomic Side-effects) khi Hoàn thành công:**
     1. Khóa dòng `bookings` (`FOR UPDATE`), kiểm tra không có vé `USED`.
     2. Chuyển `bookings.status = REFUNDED`, `tickets.status = CANCELLED`, `booking_seats.active = false` (nhả ghế cho người khác mua).
     3. Ghi dòng giao dịch vào `payments` với `tx_type = 'REFUND'`, `tx_status = 'SUCCESS'`, `amount = bookings.total` (dương).
     4. `CGV` & `LOTTE`: Trả lượt voucher, thu hồi điểm đã tích (cho phép ghi nhận số dư âm/công nợ điểm — xem Flow 8), trả lại điểm đã tiêu (`CGV`), tính lại hạng thành viên (`SD-05`), gửi thông báo in-app (`CGV`).

---

### Flow 8: Thành Viên & Tích Điểm (Membership & Loyalty)

| Cơ chế | `CGV` (`CommerceService`) | `LOTTE` (`BookingService`) | `CINESTAR` |
|---|---|---|---|
| **Bảng hạng** | `MEMBER` (0), `SILVER` (2tr), `GOLD` (4tr), `PLATINUM` (8tr) theo `users.annual_spend` | `MEMBER`, `VIP` (≥1.500đ), `VVIP` (≥4.000đ) theo `memberships.points` | Không có |
| **Tích điểm khi `CONFIRMED`** | `floor((paidSeats × ticket% + paidFnb × fnb%) / 100 / 1000)` theo hạng. Unique `uq_loyalty_booking_kind` chống cộng 2 lần | `floor(total / 1000)` điểm | Không có |
| **Tiêu điểm** | Có (`PUT /api/bookings/{id}/points`, 1 điểm = 1.000đ). Trừ atomic khi `CONFIRMED` | Không có | Không có |
| **Thu hồi điểm khi hoàn (`F-016 / SD-04`)** | Bỏ sàn `0`: trừ thẳng điểm đã tích vào `users.points` + ghi sổ cái `loyalty_transactions` (chấp nhận số dư âm / công nợ điểm nếu khách đã tiêu trước đó) | Bỏ sàn `0`: trừ thẳng điểm vào `memberships.points` + ghi sổ cái `loyalty_ledger` | Không có |
| **Hạ/nâng hạng sau hoàn (`SD-05`)** | Tính lại `annual_spend`, hạ/nâng hạng tương ứng và ghi lịch sử vào `membership_tier_history` | Tính lại hạng theo `points` mới sau khi hoàn | Không có |
| **Thông báo in-app** | Có (`notifications`, `GET /api/me/notifications`) | Không có | Không có |

---

### Flow 9: Quản Trị, Thống Kê, Đối Soát & Audit Log

- **Admin Pages (`admin/AdminPages.tsx`, `AnalyticsPage.tsx`, `ReconciliationPage.tsx`):**
  - CRUD Phim, Rạp, Phòng, Ghế, Suất chiếu, Giá vé, Combo, Voucher (`CGV`/`LOTTE`), Khuyến mãi (`LOTTE`).
  - API phân công rạp cho nhân viên (`staff_cinemas` — đã xong ở Backend, UI admin đang ở danh sách pending).
  - **Thống kê (`AdminStatsController`, `AdminAnalyticsController`):** Doanh thu tính từ `sum(total)` của các đơn `CONFIRMED` (đơn `REFUNDED` tự loại trừ).
  - **Đối soát (`ReconciliationPage.tsx`):** Hiển thị và xử lý các đơn MoMo `NOT_APPLIED` (tiền đã về nhưng không áp được vào đơn) sang trạng thái `REFUNDED` (một lần).
  - **Audit Logs (`audit_logs`):** Ghi nhận `actor_id`, `action`, `entity`, `entity_id`, `details` cho các hành động giữ ghế, thanh toán, hủy, hoàn, soát vé, CRUD admin.

---

## 6. Ma Trận So Sánh Tổng Hợp 3 Rạp (Trạng Thái Hiện Tại)

| Nghiệp vụ | `CINESTAR` | `CGV` | `LOTTE` |
|---|---|---|---|
| **Giữ ghế (concurrency, BR-01..BR-05)** | Có (5 phút) | Có (8 phút) | Có (5 phút) |
| **Bản đồ rạp & chỉ đường (Geo/OSRM)** | Có | Có | Có |
| **Combo bắp nước** | Có | Có | Có (đổi combo xóa voucher) |
| **Loại vé (ADULT/STUDENT/CHILD/SENIOR)** | Không | Có | Không |
| **Giới hạn độ tuổi & Đơn toàn CHILD** | Chặn phim `C` | Đầy đủ `P/K/T13/T16/T18/C` + cảnh báo đơn toàn `CHILD` | Chặn phim `C` |
| **Voucher + Snapshot (F-007)** | Không | Có (đa điều kiện + `per_user_limit`) | Có (`per_user_limit` mặc định 1) |
| **Điều chỉnh đơn 1đ–999đ → 0đ** | N/A | Có (`confirm-free`) | Có (`confirm-free`) |
| **MoMo Test + Payment Cutoff (`starts_at`)** | Có | Có | Có |
| **Khách tự hoàn vé** | Không | Trước 60 phút | Trước 120 phút |
| **Admin hoàn vé (không hoàn lẻ)** | Trước `ends_at`, chưa `USED` | Trước `ends_at`, chưa `USED` | Trước `ends_at`, chưa `USED` |
| **Soát vé `[starts_at - 60m, ends_at)`** | Có | Có (+ cảnh báo `CHILD`/ID) | Có |
| **Phân quyền Staff theo rạp (`staff_cinemas`)** | Có (BE) | Có (BE) | Có (BE) |
| **Thành viên, Điểm âm (F-016) & Hạ hạng (SD-05)** | Không | Có (tích + tiêu + `tier_history`) | Có (chỉ tích + hạ hạng theo điểm) |
| **Bảng `payments` chuẩn hóa (F-015)** | Có | Có | Có |

---

## 7. Sơ Đồ Máy Trạng Thái (State Machines) & Bất Biến Cốt Lõi

### 7.1. Booking State Machine
```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: hold() (tối đa 1 đơn/khách/suất)
    PENDING_PAYMENT --> CONFIRMED: MoMo PAID / Demo SUCCESS / confirm-free (total = 0)
    PENDING_PAYMENT --> CANCELLED: Khách/Admin hủy hoặc hold mới cùng suất (BR-04)
    PENDING_PAYMENT --> EXPIRED: Quá hold_expires_at (lazy / job 30s)
    CONFIRMED --> REFUNDED: Hoàn toàn bộ (chưa có vé USED, đúng cutoff)
```

### 7.2. MoMo Payment State Machine (`momo_orders`)
```mermaid
stateDiagram-v2
    [*] --> CREATED: create() (đóng băng giỏ, hold >= 15')
    CREATED --> PAID: HMAC hợp lệ + đúng tiền + đơn còn hạn & chưa starts_at
    CREATED --> FAILED: HMAC hợp lệ báo thất bại
    FAILED --> PAID: Thành công đến sau + đơn còn hợp lệ
    CREATED --> NOT_APPLIED: Đã nhận tiền nhưng đơn hết hạn / sai tiền
    FAILED --> NOT_APPLIED: Thành công đến muộn, không áp được
    NOT_APPLIED --> REFUNDED: Admin đối soát hoàn tiền (1 lần)
```

### 7.3. Ticket State Machine (`tickets`)
```mermaid
stateDiagram-v2
    [*] --> VALID: Đơn CONFIRMED (1 vé / 1 booking_seat)
    VALID --> USED: Staff redeem trong [starts_at - 60m, ends_at)
    VALID --> CANCELLED: Đơn REFUNDED / CANCELLED
```

### 7.4. Danh Sách Bất Biến Bắt Buộc (Invariants — Cấm Phá Vỡ)

1. **Không bao giờ bán trùng ghế:** `uq_booking_seats_live (showtime_id, seat_id) WHERE active` là tường lửa cuối cùng ở DB.
2. **Không vượt quá 1 đơn `PENDING_PAYMENT` cho mỗi `(user, showtime)`:** `uq_bookings_one_pending` + advisory lock.
3. **Mọi giá trị tiền gửi sang MoMo phải bằng `bookings.total`:** Giỏ bị đóng băng khi có `momo_orders = CREATED`; kiểm tra lại số tiền khi `applyGatewayResult`.
4. **Không mất dấu tiền đã thu:** `applyGatewayResult` chạy trong `REQUIRES_NEW`; nếu không áp được vào đơn phải ghi `NOT_APPLIED`.
5. **Vé `USED` là trạng thái cuối & loại trừ hoàn tiền:** Soát vé và hoàn tiền cùng khóa dòng `bookings`; đơn có bất kỳ vé `USED` nào tuyệt đối không thể hoàn.
6. **Không hoàn một phần:** Mọi giao dịch hoàn phải bằng 100% `bookings.total`.
7. **Không tạo/xác nhận thanh toán sau giờ chiếu (`starts_at`):** Bắt buộc chặn `409 SHOWTIME_STARTED`.
8. **Không để rò rỉ quyền giữa các rạp của `STAFF`:** Mọi endpoint `/api/staff/**` phải kiểm tra `staff_cinemas`.

---

## 8. Bản Đồ Tra Cứu Nhanh Tài Liệu & Code Entrypoints

### 8.1. Tài liệu nên đọc tiếp khi cần đi sâu

- **Chính sách mới nhất (Ưu tiên #1):**
  - `reports/business-policy-implementation/01-business-policy-decisions.md` — tóm tắt 14 chính sách.
  - `reports/business-policy-implementation/02-implementation-mapping.md` — bảng map chính sách → tên file Java/SQL.
  - `reports/business-policy-implementation/09-remaining-issues.md` & `10-final-summary.md` — trạng thái test & việc còn lại.
- **Tài liệu sửa lỗi & máy trạng thái (Ưu tiên #2):**
  - `docs/business/repair/BOOKING_STATE_MACHINE.md`
  - `docs/business/repair/PAYMENT_STATE_MACHINE.md`
  - `docs/business/repair/TICKET_STATE_MACHINE.md`
  - `docs/business/repair/VOUCHER_LIFECYCLE.md`
  - `docs/business/repair/CONCURRENCY_TEST_REPORT.md`
- **Đặc tả chi tiết 30 file (Tham khảo cấu trúc nền):**
  - `docs/business/05-business-rules-catalog.md` (danh mục BR-01..BR-28)
  - `docs/business/06-booking-spec.md` → `15-admin-staff-spec.md` (chi tiết từng phân hệ)
  - `docs/business/18-concurrency-test-scenarios.md`, `20-ui-api-db-traceability.md`, `21-database-audit.md`, `22-security-access-audit.md`

### 8.2. Code Entrypoints Chính (Áp dụng cho cả 3 project)

*(Thay `<PROJ>` bằng `CGV`, `CINESTAR`, hoặc `LOTTE`; thay `<PKG>` bằng `com/sandbox/cinema` cho CGV/CINESTAR hoặc `com/sandbox/lotte` cho LOTTE.)*

| Nghiệp vụ | Backend (`<PROJ>/backend/src/main/java/<PKG>/`) | Frontend (`<PROJ>/frontend/src/pages/`) |
|---|---|---|
| **Auth & Security** | `auth/AuthController.java`, `security/SecurityConfig.java`, `security/RateLimitFilter.java` | `PublicPages.tsx` |
| **Phim & Độ tuổi** | `movie/MovieController.java`, `CGV/.../movie/MovieAgeRestrictionPolicy.java` | `PublicPages.tsx`, `HomePage.tsx` |
| **Rạp, Phòng, Ghế, Staff** | `cinema/CinemaController.java`, `cinema/StaffCinemaService.java` | `CinemaPage.tsx`, `admin/AdminPages.tsx` |
| **Bản đồ & Chỉ đường** | `geo/GeoController.java`, `geo/OsrmRouter.java`, `geo/PhotonGeocoder.java` | `CinemaFinderPage.tsx` |
| **Lịch chiếu & Giá** | `showtime/ShowtimeService.java`, `showtime/ShowtimeController.java` | `ShowtimesPage.tsx`, `CinemaPage.tsx` |
| **Đặt vé, Giữ ghế, Hoàn** | `booking/BookingService.java`, `booking/BookingController.java` | `BookingPages.tsx` |
| **Voucher, Điểm, Hạng** | `CGV: loyalty/CommerceService.java` · `LOTTE: booking/BookingService.java`, `promo/SandboxController.java` | `CGV: MemberPages.tsx` · `LOTTE: LottePages.tsx` |
| **Thanh toán MoMo** | `payment/MomoService.java`, `payment/MomoController.java` | `BookingPages.tsx`, `admin/ReconciliationPage.tsx` |
| **Soát vé tại rạp** | `ticket/TicketController.java` | `staff/StaffPage.tsx` |
| **Thống kê & Quản trị** | `admin/AdminStatsController.java`, `admin/AdminAnalyticsController.java` | `admin/AnalyticsPage.tsx`, `admin/AdminPages.tsx` |
| **Database Schema** | `<PROJ>/backend/src/main/resources/db/migration/` (`V1` → `V21/V22`) | — |
