# Bàn giao — Bamboo Bean Sandbox (MoMo Tech Contest 2026)

Viết ngày **2026-11-29**. Đọc file này trước, rồi đọc `mimi-ai-context.md` và `docs/progress.md`.

Đây là bản ghi trạng thái để một agent khác (hoặc bất kỳ ai) tiếp tục công việc mà
không cần đọc lại cả lịch sử chat.

---

## 1. Dự án là gì

Môi trường giả lập (sandbox) đặt đồ uống của **Bamboo Bean Coffee** (thương hiệu hư cấu, đổi
từ Highlands ngày 30/11/2026 để tránh vi phạm thương hiệu), dựng theo luồng đặt đồ uống qua ví MoMo. Mục đích: **cung cấp dữ liệu và API cho trợ lý AI "MiMi"**.

**Quan trọng:** phần AI do bên MiMi làm. Phía chúng ta **chỉ cung cấp dữ liệu và API**,
không làm AI, không làm chat.

Hạn nộp: **03/12/2026**.

Thư mục gốc: `D:\highland`

---

## 2. Người dùng — quy tắc phải tuân theo

Đây là các quy tắc người dùng đã nói rõ. Vi phạm là làm sai.

| Quy tắc | Chi tiết |
|---|---|
| **Chỉ đụng vào `D:\highland`** | Không xóa, không sửa bất cứ gì ngoài thư mục này. Trước đó agent đã tự xóa thư mục Temp của Windows và người dùng rất tức. Mọi việc xóa ở chỗ khác: **phải hỏi và chờ đồng ý**. |
| **Không dùng Docker để build app** | `docker compose up --build` để lại lớp cache trên ổ C; 6 lần build đã ngốn 20,8 GB. Chỉ dùng Docker cho **container PostgreSQL**. Backend và web chạy trực tiếp (jar + Vite). |
| **Không thêm cache mới** | Maven `.m2` và Playwright đã tải xong. Không chuyển sang ổ khác (phải tải lại, tốn gấp đôi). |
| **Trả lời bằng tiếng Việt, cực ngắn, từ dễ** | Người dùng chọn chế độ trả lời "Answer Only". Câu ngắn, từ đơn giản, không mở bài, không kết bài. Dùng bảng khi có thể. |
| **Làm nhanh, việc nhỏ** | Người dùng không thích job chạy lâu và đã từng hủy worker. Chia việc nhỏ. |
| **Xong mỗi phần thì commit + ghi `docs/progress.md`** | |
| **UI phải giống app thật** | Giống app đặt đồ uống thật trên MoMo, dùng ảnh thật, API bản đồ thật — không giả lập cho qua. |
| **Test local có DB thật trước** | Rồi mới làm deploy và bảo mật. |
| **Bản đồ phải đúng chủ quyền Việt Nam** | Hoàng Sa, Trường Sa là của Việt Nam. Xem mục 6. |

Ổ C hiện còn ~22 GB trống. Ổ D còn ~102 GB.

---

## 3. Cách chạy

### Bật (3 phần)

```powershell
# 1. DB — PostgreSQL 16 trong Docker, cổng 5432, dữ liệu giữ lại
docker start highlands-pg
# Nếu container chưa có:
docker run -d --name highlands-pg -p 127.0.0.1:5432:5432 `
  -e POSTGRES_DB=highlands -e POSTGRES_USER=highlands -e POSTGRES_PASSWORD=highlands-local `
  -v highlands-pgdata:/var/lib/postgresql/data postgres:16

# 2. Backend — cổng 8080
cd D:\highland\backend
$env:TEMP='D:\highland\.tmp'; $env:TMP=$env:TEMP
$env:MAVEN_OPTS="-Djava.io.tmpdir=D:\highland\.tmp"
$env:SPRING_PROFILES_ACTIVE='shared'
$env:DB_URL='jdbc:postgresql://localhost:5432/highlands'
$env:DB_USERNAME='highlands'; $env:DB_PASSWORD='highlands-local'
$env:SANDBOX_ENFORCE_OPENING_HOURS='false'; $env:SANDBOX_PROGRESS_STEP_SECONDS='3'
$env:SANDBOX_ADMIN_KEY='local-dev-admin-key'
mvn -o -q -DskipTests package
Start-Process java -ArgumentList '-jar','target\bamboobean-sandbox-0.1.0-SNAPSHOT.jar' -WindowStyle Hidden

# 3. Web — cổng 5173
cd D:\highland\frontend
$env:TEMP='D:\highland\.tmp'; $env:TMP=$env:TEMP; $env:npm_config_cache="$env:TEMP\npm-cache"
Start-Process powershell -WindowStyle Hidden -ArgumentList '-Command','npm run dev -- --strictPort'
```

Không còn script khởi động: thư mục `scripts/` (bản `dev-all.ps1` cũ chạy H2 trong bộ nhớ)
đã bỏ. Chạy đúng 3 bước trên.

**Tên nội bộ cũ còn giữ (cố ý):** sau khi đổi thương hiệu sang Bamboo Bean Coffee
(30/11/2026), tên DB/user `highlands`, mật khẩu `highlands-local`, container `highlands-pg`,
volume `highlands-pgdata`, project compose `highlands-sandbox` (và volume `highlands-pg`,
`highlands-uploads` của compose), key localStorage `hl_*`, class `hl-marker` và thư mục
`D:\highland` vẫn giữ tên cũ để không mất dữ liệu, không tốn ổ và không đăng xuất người dùng.
Người dùng không nhìn thấy các tên này. Package Java là `com.mimi.bamboobean`, jar là
`bamboobean-sandbox-0.1.0-SNAPSHOT.jar`.

### Tắt

```powershell
Get-Process java, node | Stop-Process -Force
docker stop highlands-pg        # giữ dữ liệu
```

### Đường dẫn và tài khoản

| Khu vực | Link | Tài khoản |
|---|---|---|
| Khách | http://localhost:5173/ | `0900000201` / `user123` |
| Quán | http://localhost:5173/quan/ | `0900000301`–`310` / `store123` |
| Shipper | http://localhost:5173/shipper/ | `0900000101` / `shipper123` |
| Admin | http://localhost:5173/admin/ | `0900000001` / `admin123` |
| API Swagger | http://localhost:8080/swagger-ui.html | — |
| Đăng nhập chung | http://localhost:5173/dang-nhap | — |

**10 tài khoản quán** (mật khẩu `store123`). Seed gán theo id cửa hàng tăng dần (A→Z):

| SĐT | Cửa hàng (`store_id`) | SĐT | Cửa hàng (`store_id`) |
|---|---|---|---|
| `0900000301` | Cộng Hòa (`bb-cong-hoa`) | `0900000306` | **Pasteur** (`bb-pasteur`) |
| `0900000302` | Điện Biên Phủ (`bb-dien-bien-phu`) | `0900000307` | Phú Mỹ Hưng (`bb-phu-my-hung`, tạm đóng) |
| `0900000303` | Landmark 81 (`bb-landmark-81`) | `0900000308` | Quang Trung (`bb-quang-trung`) |
| `0900000304` | Lý Thường Kiệt (`bb-ly-thuong-kiet`) | `0900000309` | Thảo Điền (`bb-thao-dien`) |
| `0900000305` | Nguyễn Huệ (`bb-nguyen-hue`) | `0900000310` | Võ Văn Ngân (`bb-vo-van-ngan`) |

**5 shipper** `0900000101`–`105` / `shipper123`. Seed để **cả 5 đều Online sẵn**. Khi đơn
sang Chờ lấy, máy tự gán shipper online, rảnh và **gần quán nhất** — nên shipper nhận đơn
chưa chắc là `0900000101`. Xem ai được gán ở trang đơn của khách hoặc `/admin/`, rồi đăng
nhập đúng số đó.

Chỉ **một** web, **một** cổng. Đăng nhập xong tự chuyển theo vai trò. 4 vai trò:
`CUSTOMER`, `STORE`, `SHIPPER`, `ADMIN`.

Khách `0900000201` là hạng Vàng, ~1.600 điểm, 3 địa chỉ, 6 đơn cũ. Khách thứ hai:
`0900000202` / `user123` (hạng thấp, để thử mã `GOLDONLY` báo lỗi).

### Xem DB

```powershell
docker exec -it highlands-pg psql -U highlands -d highlands
# \dt xem bảng, \q thoát
```

Dữ liệu mẫu: 6 danh mục, 43 món (1 hết hàng), 10 cửa hàng TP.HCM, 13 mã ưu đãi,
5 shipper, 3 khách, 10 tài khoản quán, 3 địa chỉ, 11 đơn, 7 đánh giá.

---

## 4. Cấu trúc

```
D:\highland
├── backend/            Spring Boot, Java. Flyway V1–V6. H2 (mặc định) hoặc PostgreSQL (profile shared)
├── frontend/           React + Vite + TypeScript. 1 app, 4 entry: khách, /quan/, /shipper/, /admin/
│   ├── e2e/            Playwright
│   └── src/
│       ├── mapTiles.ts        nguồn bản đồ + 5 kiểu + biến môi trường
│       ├── mapBase.ts         gắn bản đồ nền vào Leaflet
│       ├── mapSovereignty.ts  SỬA CHỦ QUYỀN — đọc mục 6
│       ├── components/MapView.tsx    bản đồ khách
│       ├── admin/map.tsx             bản đồ admin
│       └── shipper/components.tsx    bản đồ shipper
├── docs/
│   ├── api-v2-contract.md     đặc tả API đầy đủ. Mục 9 = OSRM, 10 = vai trò STORE, 11 = dữ liệu cho MiMi
│   ├── mimi-integration.md    thứ tự MiMi gọi API, bảng mã lỗi
│   ├── mimi-tool-schemas.json 30 tool cho adapter MiMi Agent (v1.2.0)
│   ├── mimi-api-handoff.md    tài liệu bàn giao API cho bạn làm phía MiMi
│   ├── mimi-ui-contract.md    đề xuất Dynamic UI — CHỜ team AI và Frontend duyệt
│   └── progress.md            nhật ký tiến độ
├── docker-compose.yml  cả stack (web nginx + api + postgres) ở cổng 8088 — KHÔNG dùng để dev nữa
├── .env.example
├── mimi-ai-context.md
└── HANDOFF.md          file này
```

---

## 5. Đã làm xong

Tất cả đã commit. `git status` sạch. Commit mới nhất: `9c0d3ee`.

| Commit | Việc |
|---|---|
| `46891bd` | Dọn repo: xóa `deploy/`, compose trùng, file rác |
| `10470b9` | Sửa lỗi `/api/api/v1/...` và đường dẫn ảnh banner trong bản Docker |
| `9bd8357` | **Đường đi thật qua OSRM**: km, phút, phí ship, thu nhập shipper theo đường phố. Shipper chạy dọc polyline. Chọn quán gần nhất. Bản đồ admin vẽ đường thật |
| `96d9b3c` | **Vai trò STORE** + màn hình quán `/quan/`: 3 cột (Đơn mới / Đang pha / Chờ lấy), Nhận đơn, Pha xong, Từ chối, báo hết món, công tắc trực, chuông + rung. Quán đang trực thì bộ đếm KHÔNG tự đẩy đơn |
| `c864854` | Đặc tả mục 11 cho MiMi |
| `d491907` | **Mục 11 — dữ liệu cho MiMi** (8 phần, xem dưới) |
| `9b76067` | Bỏ trang `/cua-hang` riêng. Chọn quán ngay trên thanh đầu trang trong lúc đặt món |
| `e37dc88` | Gom nguồn bản đồ về một chỗ, cho đổi bằng biến môi trường |
| `7cb7586` | **Sửa chủ quyền bản đồ** — đọc mục 6 |
| `9c0d3ee` | Bản đồ đẹp hơn: nền positron, đường có viền trắng, ghim giọt nước |

### Mục 11 — 8 phần dữ liệu cho MiMi (đã xong)

1. Gợi ý mã giảm cho giỏ, kèm "thêm bao nhiêu nữa thì giảm nhiều hơn".
2. Món bán chạy, món hay đặt, đặt lại đơn cũ.
3. Tìm cửa hàng theo tên, tỉnh, quận, đang mở cửa (`/store-areas` trả danh sách tỉnh/quận).
4. Địa điểm giao gần đây.
5. Hẹn giờ nhận hàng (15 phút – 7 ngày, bước 5 phút). Mã lỗi `SCHEDULED_TOO_SOON`,
   `SCHEDULED_TOO_FAR`, `SCHEDULED_STORE_CLOSED`.
6. Dùng điểm để giảm tiền.
7. Mã đơn dạng `ddMMyy-XXXNNNN`, ví dụ `291129-ABC1234`.
8. Thông báo cho khách + webhook đẩy sang MiMi.

Web có 6 thành phần mới: `PromoSuggestions`, `PointsRedeem`, `ScheduleChooser`,
`StoreFilters`, `NotificationBell`, `MenuExtras`.

### Đường dẫn API hay dùng

Base cho catalog là `/api/v1/beverage` (KHÔNG phải `/api/v1/catalog`).

```
GET  /api/v1/beverage/stores?openNow=true&city=&district=&q=
GET  /api/v1/beverage/store-areas
GET  /api/v1/beverage/products/trending
GET  /api/v1/me/recent-locations      (cần Bearer token)
GET  /api/v1/me/notifications         (cần Bearer token)
POST /api/v1/auth/login               body {"phone":"...","password":"..."}
GET  /api/v1/store/orders             (vai trò STORE)
GET  /actuator/health
```

---

## 6. Chủ quyền bản đồ — ĐỌC KỸ TRƯỚC KHI SỬA BẢN ĐỒ

Người dùng yêu cầu bản đồ không vi phạm chủ quyền Việt Nam. **Hoàng Sa và Trường Sa là
của Việt Nam.**

### Vì sao phải sửa — bằng chứng trên dữ liệu OSM thật (Overpass API, 29/11/2026)

| Vấn đề | Bằng chứng |
|---|---|
| Tên chính của Hoàng Sa là tiếng Trung | `relation/2417005`: `name` = 西沙群岛, `name:en` = "Paracel Islands", `name:vi` = "Quần đảo Hoàng Sa" |
| Đơn vị hành chính Trung Quốc phủ lên Hoàng Sa | `relation/2833102` "Sansha" (admin_level 5), `relation/6753150` "Xisha District" (admin_level 6) |
| Hai cái đó KHÔNG mang thẻ maritime/disputed/claimed_by | nên bản đồ vẽ chúng như ranh giới bình thường |
| Vùng biển ghi "South China Sea" | lớp `water_name` |
| Nhiều bãi đá Trường Sa lấy tên tiếng Trung làm tên chính | ví dụ `relation/13684924` Đá Chữ Thập: `name` = 永暑礁 |

### Đang dùng: TrackAsia (từ 30/11/2026)

Bản đồ mặc định là **TrackAsia** (nhà cung cấp Việt Nam, key demo `public_key` miễn phí),
đặt sẵn trong `frontend/src/mapTiles.ts` — clone về là chạy, không cần `.env`. Đã kiểm tra: tên
đường tiếng Việt; Biển Đông có nhãn "Biển Đông", "Quần Đảo Hoàng Sa (Việt Nam)", "Quần Đảo
Trường Sa (Việt Nam)"; không có "South China Sea", "Sansha", "Paracel", không có ranh giới nước
ngoài trên biển.

| Chỗ | Nội dung |
|---|---|
| `frontend/src/mapTiles.ts` | `TRACKASIA_STYLE` + attribution "© TrackAsia © OpenStreetMap" là mặc định; `VITE_MAP_STYLE_URL` / `VITE_MAP_ATTRIBUTION` chỉ để ghi đè |
| `frontend/vite.config.ts` | `optimizeDeps: { exclude: ['maplibre-gl'] }` — nếu Vite pre-bundle thì dev trả 504 cho file worker, bản đồ trắng |
| `frontend/src/mapBase.ts` | import `maplibre-gl/dist/maplibre-gl-worker.mjs?url` + `setWorkerUrl(...)` — nếu không, bản build production không có file worker, bản đồ trắng |

Phần chặn lớp OSM bên dưới chỉ bật khi style là OpenFreeMap (`MAP_NEEDS_SOVEREIGNTY_FIX`
kiểm tra URL chứa `openfreemap.org`). Muốn quay về OpenFreeMap: đặt
`VITE_MAP_STYLE_URL=https://tiles.openfreemap.org/styles/positron` trong `frontend/.env.local`
(bản Docker: truyền khi build web, xem `docker-compose.yml` / `.env.example`).

### Cách dự phòng: OpenFreeMap + chặn lớp

Dùng **OpenFreeMap** (openfreemap.org): miễn phí, **không cần đăng ký, không cần API key,
không giới hạn**, cho dùng thương mại, bắt buộc ghi nguồn. Bản đồ **vector**, vẽ trên máy
người xem, nên sửa được danh sách lớp trước khi vẽ.

`frontend/src/mapSovereignty.ts` làm 5 việc, lọc theo **source-layer và thuộc tính dữ
liệu**, KHÔNG theo tên lớp — nên đổi kiểu bản đồ vẫn đúng:

1. Lớp `boundary`: chỉ giữ biên giới quốc gia trên đất liền
   (`admin_level == 2`, `maritime != 1`, `disputed != 1`, không có `claimed_by`).
   Mọi lớp boundary khác **xóa hẳn** — đó là chỗ chứa Sansha và Xisha District.
2. Lớp `place`: bỏ nhãn class `island`, `archipelago`, `state`, `province`, `continent`.
3. Lớp `water_name`: bỏ class `ocean`, `sea`.
4. Mọi nhãn còn lại: ưu tiên `name:vi`.
5. Thêm nhãn tự viết (GeoJSON trong code, không lấy từ OSM):
   - **BIỂN ĐÔNG** tại 113.5E, 14.0N
   - **Quần đảo Hoàng Sa (Việt Nam)** tại 112.0E, 16.5N
   - **Quần đảo Trường Sa (Việt Nam)** tại 114.0E, 9.6N

Mất: ranh giới tỉnh/huyện và tên tỉnh. App đặt đồ uống không cần.
Giữ: biên giới quốc gia đất liền, tên nước, thành phố, quận, phường, tên đường.

### Chỗ yếu của cách này

Đây là **chặn từng lớp sai**. Nếu OSM thêm lớp sai mới thì phải chặn tiếp.

Cách đúng từ gốc: dùng nhà cung cấp Việt Nam. Code đã để sẵn đường cắm key, chỉ cần đặt
biến môi trường khi build web — **không phải sửa code**:

```
VITE_MAP_STYLE_URL=https://maps.vietmap.vn/maps/styles/tm/style.json?apikey=KHOA
VITE_MAP_ATTRIBUTION=© VietMap
```

Với style không phải OpenFreeMap, phần sửa lớp **tự tắt** (xem `MAP_NEEDS_SOVEREIGNTY_FIX`).

Nhà cung cấp Việt Nam: **VietMap** (đăng ký ở https://maps.vietmap.vn/, miễn phí 60.000
transaction, không cần thẻ; họ cấp 2 key — lấy **Tilemap key**), **Goong** (goong.io),
**Map4D** (map4d.vn). VietMap phục vụ bản đồ đường phố dạng **vector** (style.json); dạng
PNG chỉ có ảnh vệ tinh — nên vẫn dùng MapLibre như hiện tại, không phải viết lại.

Google Maps: đúng chủ quyền khi đặt `region: 'VN'`, nhưng cần thẻ thanh toán và **phải bỏ
Leaflet, viết lại bằng Google Maps JS API** (dùng ảnh tile Google trong Leaflet là vi phạm
điều khoản Google). Ước lượng ~2 giờ.

### 5 kiểu bản đồ miễn phí

Đổi bằng `VITE_MAP_STYLE_URL` trong `.env`:

| Tên | URL | Trông thế nào |
|---|---|---|
| `positron` | `https://tiles.openfreemap.org/styles/positron` | Xám nhạt, sạch — **đang dùng** |
| `liberty` | `https://tiles.openfreemap.org/styles/liberty` | Nhiều màu, giống OSM quen thuộc |
| `bright` | `https://tiles.openfreemap.org/styles/bright` | Nhiều màu, đậm hơn |
| `dark` | `https://tiles.openfreemap.org/styles/dark` | Nền tối |
| `fiord` | `https://tiles.openfreemap.org/styles/fiord` | Xám xanh |

Thư viện: `maplibre-gl` + `@maplibre/maplibre-gl-leaflet` (đã cài). Leaflet vẫn giữ, nên
mọi code bản đồ cũ chạy nguyên.

Định tuyến (đường đi, km, phút) dùng **OSRM public**, không cần key, có cache ở backend.
Lỗi OSRM thì quay về đường chim bay × 1,3 (**code có nhưng chưa thử thật**).

---

## 7. Chưa làm

| Việc | Ghi chú |
|---|---|
| **Chạy lại bộ test** | 52 `@Test` trong 6 file; e2e có 13 spec. **Chưa chạy lại sau khi thêm mục 11, bộ chọn quán trên đầu trang và bản đồ mới.** Người dùng nói "không cần test đâu, code xong đi đã" — nhưng nên chạy trước khi nộp |
| **Rate limiting** | Mục 14.5 của `mimi-ai-context.md`. Chưa có. Ai cũng spam API được |
| **Hoàn tiền thật** | Hủy đơn đã trả tiền chỉ đánh dấu `REFUND_PENDING` |
| **Bảo mật trước khi mở công khai** | 1) Đổi mật khẩu mẫu `admin123`/`shipper123`/`user123`/`store123`. 2) Đổi `SANDBOX_ADMIN_KEY` thành khóa dài ngẫu nhiên. 3) Thêm rate limit. 4) Gắn đơn với tài khoản — hiện ai có mã đơn là xem và hủy được |
| **CI/CD GitHub Actions lên EC2** | Chưa có. Kế hoạch: build ảnh Docker → đẩy GHCR → SSH vào EC2 → `docker compose pull && up -d`. Quyết định: giữ **nginx chung trên EC2** (không tách Vercel), đặt **Cloudflare** phía trước cho HTTPS/CDN/ẩn IP |
| **Deploy public** | Người dùng phải tự tạo repo GitHub, EC2, và điền secrets (`EC2_HOST`, `EC2_USER`, `EC2_SSH_KEY`, mật khẩu DB, admin key) |
| **`mimi-ui-contract.md`** | Chờ team AI Agent và Frontend duyệt |
| Chi tiết nhỏ | Trang Cửa hàng cũ đã xóa nên hook định vị dùng chung đã ổn. `/quan/` chưa có icon riêng. Tiếng chuông quán chỉ phát sau cú chạm đầu tiên (luật trình duyệt). Thẻ ưu đãi in điều kiện hai lần. ~12 ảnh món chỉ gần đúng — nguồn trong `backend/src/main/resources/static/images/CREDITS.md` |

### Hai lưu ý kỹ thuật

- `.tmp` trong project là thư mục nháp, ~0,5 GB, không nằm trong git. Có `img` (ảnh tải
  về, đã dùng xong) và `npm-cache`. Xóa được, lần sau build chậm hơn chút.
- Bộ e2e gọi `POST /api/v1/admin/reset` trên backend đang chạy, nên **không chạy hai bộ
  test cùng lúc trên một backend**. 2 test chụp ảnh chỉ chạy khi đặt `SHOTS=1`.
- Build web ra cảnh báo chunk > 500 kB vì `maplibre-gl` nặng (~1,2 MB, gzip 339 kB).
  Không phải lỗi. Muốn nhẹ thì code-split.

---

## 8. Luồng test tay

Làm đúng thứ tự, mỗi bước tạo dữ liệu cho bước sau.

**Bước 0.** Mở `/quan/`, đăng nhập `0900000306` / `store123` (quán **Pasteur**), bật
**Đang trực**, để tab mở. Không làm bước này thì máy tự đẩy đơn sau 3 giây.

**Bước 1 — bản đồ.** Mở `/`, bấm tên quán trên thanh đầu trang, thu nhỏ bản đồ hết mức.
Phải thấy **BIỂN ĐÔNG**, **Quần đảo Hoàng Sa (Việt Nam)**, **Quần đảo Trường Sa (Việt
Nam)**. Không được thấy "South China Sea", "Paracel Islands", "Sansha", "Xisha District",
hay bất kỳ đường ranh giới nào trong Biển Đông.

**Bước 2 — chọn quán.** Trong bảng đó: bấm "Dùng vị trí của tôi", gõ `pasteur` (không
dấu cũng ra), lọc quận, bật chip "Đang mở cửa". Chọn quán Pasteur.

**Bước 3 — thực đơn.** Đăng nhập `0900000201` / `user123`. Phải thấy dải **Bán chạy** và
**Bạn hay đặt**. Thêm 2 món.

**Bước 4 — giỏ.** Chọn Giao hàng + địa chỉ có sẵn. Phải thấy: bản đồ vẽ đường đi thật
(km, phút), khung gợi ý mã giảm kèm "thêm X nữa", khung dùng điểm. Nhập `FREESHIP`, phí
ship về 0.

**Bước 5 — trả tiền.** Đặt đơn, sang trang ví giả lập, thanh toán thành công. Mã đơn dạng
`291129-ABC1234`.

**Bước 6 — quán.** Về `/quan/`: đơn vào cột Đơn mới + chuông kêu. Nhận đơn → Đang pha.
Pha xong → Chờ lấy, shipper được gán ngay.

**Bước 7 — shipper.** Xem tên shipper được gán trên trang đơn của khách (máy chọn người
online, rảnh, gần quán nhất trong 5 shipper `0900000101`–`105`). Mở `/shipper/`, đăng nhập
đúng số đó / `shipper123` (seed đã Online sẵn). Đã lấy hàng → Đã giao.

**Bước 8 — khách.** Trang đơn: shipper chạy dọc đường phố (xanh = đã đi, đỏ = còn lại),
chuông thông báo có tin, đơn xong hiện form đánh giá, trang thành viên điểm tăng.

**Bước 9 — hẹn giờ.** Đơn thứ hai, chọn Tự lấy, giờ nhận sau 30 phút.

**Bước 10 — admin.** `/admin/`, `0900000001` / `admin123`. Dashboard có đơn mới, bản đồ
giao hàng vẽ đường thật. Thử tắt món, đổi giá, tạo mã.

**Bước 11 — thử cho lỗi.**

| Thử | Phải thấy |
|---|---|
| Mã `TETSALE` | Mã hết hạn |
| Mã `FLASH50` | Mã hết lượt |
| Mã `GOLDONLY` bằng `0900000202` | Cần hạng Vàng |
| Mã `FREESHIP` khi chọn Tự lấy | Mã chỉ cho đơn giao |
| Hẹn giờ sau 10 phút | `SCHEDULED_TOO_SOON` |
| Hẹn giờ sau 10 ngày | `SCHEDULED_TOO_FAR` |
| Khách mở `/admin/` | Trang 403 |
| Quán bấm Từ chối | Đơn hủy, khách có thông báo |

Mã ưu đãi để thử: `BBSANDBOX5` (5%, đơn ≥100k), `GIAM20K` (20k, đơn ≥99k), `FREESHIP`
(miễn ship, đơn giao ≥60k), `NEWUSER` (30%, đơn đầu), `TRAME` (15%, chỉ món trà),
`GOLDONLY` (10%, hạng Vàng), `HAPPYHOUR` (20%, theo giờ), `CHAOHE` (chưa tới ngày),
`TETSALE` (hết hạn), `FLASH50` (hết lượt).

---

## 9. Việc nên làm tiếp (theo thứ tự tôi khuyên)

1. **Chạy lại toàn bộ test** — backend `mvn -o test`, web `npm run e2e`. Chưa chạy lại
   sau 4 commit gần nhất. Đây là rủi ro lớn nhất trước hạn 03/12.
2. **Sửa 4 lỗ bảo mật** ở mục 7 — bắt buộc nếu web mở công khai.
3. **CI/CD GitHub Actions lên EC2 + Cloudflare**.
4. Lấy key VietMap để bản đồ đúng chủ quyền từ gốc thay vì chặn từng lớp.
5. Rate limiting.
