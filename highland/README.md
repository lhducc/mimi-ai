# Highlands Sandbox cho MiMi

> Tích hợp MiMi (02/12/2026): web sandbox mặc định chuyển sang **5175** (dev/preview và checkout URL) để MiMi dùng5173, FUTA dùng5174. Dùng cổng5175 thay cho5173 trong các lệnh/link web cũ dưới đây. API vẫn8080. Xem `../mimi-ai/docs/highlands-futa-integration.md` cho cách chạy chung và ranh giới phiên sandbox.

Môi trường giả lập đặt đồ uống của **Highlands Coffee** — bản giả lập, không phải hệ thống thật — dùng cho MiMi (MoMo Tech Contest 2026).

| Thư mục | Nội dung |
|---|---|
| [`backend/`](backend/README.md) | API Spring Boot: catalog, giỏ hàng, đơn hàng, thanh toán giả lập, admin |
| [`frontend/`](frontend/README.md) | Web React duy nhất: khách, admin (`/admin/`), shipper (`/shipper/`) và cổng thanh toán giả lập |
| [`docs/mimi-integration.md`](docs/mimi-integration.md) | Hướng dẫn MiMi Agent gọi API |
| [`docs/mimi-tool-schemas.json`](docs/mimi-tool-schemas.json) | Schema tool cho adapter MiMi Agent |
| [`docs/mimi-ui-contract.md`](docs/mimi-ui-contract.md) | Bản contract Dynamic UI đang chờ team duyệt |
| [`docs/api-v2-contract.md`](docs/api-v2-contract.md) | Đặc tả API đầy đủ (mục 8: khác biệt khi triển khai) |
| `mimi-ai-context.md` | Bối cảnh sản phẩm |

## Một web, ba khu vực

`frontend/` là một app Vite trên **một cổng (5173)** với ba entry HTML và một trang đăng nhập chung `/dang-nhap`. Sau khi đăng nhập hệ thống chuyển theo vai trò.

| URL | Khu vực | Tài khoản demo |
|---|---|---|
| http://localhost:5173/ | Khách hàng | `0900000201` / `user123` |
| http://localhost:5173/admin/ | Quản trị | `0900000001` / `admin123` |
| http://localhost:5173/shipper/ | Shipper (PWA) | `0900000101` / `shipper123` |
| http://localhost:5173/dang-nhap | Đăng nhập chung | cả ba tài khoản trên |

## Chạy nhanh (máy mới, sau khi clone)

Cần: **Java 21**, **Maven 3.9+**, **Node 20+** (22 khuyên dùng). Mọi lệnh chạy từ thư mục gốc của repo.
Dữ liệu demo (10 quán, 43 món, mã ưu đãi, tài khoản) **tự nạp khi DB trống** lúc backend khởi động; ảnh món,
quán, banner, avatar nằm sẵn trong `backend/src/main/resources/static/images`. Bản đồ mặc định dùng TrackAsia
(key demo công khai), không cần cấu hình.

### Cách 1: backend với H2 trong bộ nhớ (không cần cài DB)

```powershell
cd backend
mvn -DskipTests package
java -jar target/highlands-sandbox-0.1.0-SNAPSHOT.jar      # cổng 8080, dữ liệu mất khi tắt
```

Khóa admin mặc định (profile `local`): `local-dev-admin-key`. Mở cửa 24/24 cho demo: đặt thêm
`SANDBOX_ENFORCE_OPENING_HOURS=false` trước khi chạy jar.

### Cách 2: backend với PostgreSQL trong Docker (dữ liệu giữ lại)

```powershell
docker run -d --name highlands-pg -p 127.0.0.1:5432:5432 -e POSTGRES_DB=highlands -e POSTGRES_USER=highlands -e POSTGRES_PASSWORD=highlands-local -v highlands-pgdata:/var/lib/postgresql/data postgres:16
# lần sau: docker start highlands-pg

cd backend
$env:SPRING_PROFILES_ACTIVE=shared; $env:DB_URL=jdbc:postgresql://localhost:5432/highlands
$env:DB_USERNAME=highlands; $env:DB_PASSWORD=highlands-local; $env:SANDBOX_ADMIN_KEY=local-dev-admin-key
$env:SANDBOX_ENFORCE_OPENING_HOURS=false; $env:SANDBOX_PROGRESS_STEP_SECONDS=3
mvn -DskipTests package
java -jar target/highlands-sandbox-0.1.0-SNAPSHOT.jar
```

(Tên DB/container `highlands` là tên nội bộ cũ, giữ lại để không mất dữ liệu; người dùng không thấy.)

### Web (cổng 5173)

```powershell
cd frontend
npm ci
npm run dev                    # http://localhost:5173/ — tự proxy /api và ảnh sang backend 8080
npm run e2e                    # Playwright, cần backend 8080 với SANDBOX_ADMIN_KEY=local-dev-admin-key
```

Muốn đổi bản đồ: tạo `frontend/.env.local` với `VITE_MAP_STYLE_URL` / `VITE_MAP_ATTRIBUTION` (xem `.env.example`).
Máy ít dung lượng ổ C (Windows): trỏ `TEMP`, `TMP`, `npm_config_cache` và `-Djava.io.tmpdir` về `.tmp` trong repo
(thư mục này đã nằm trong `.gitignore`), xem `HANDOFF.md` mục 3.

## Chạy bằng Docker

```powershell
copy .env.example .env         # tùy chọn
docker compose up -d --build   # postgres + api + web
# Mở http://localhost:8088/  (/admin/ và /shipper/ cùng cổng)
docker compose down            # dừng, giữ dữ liệu (không dùng -v)
```

Trên máy chủ, đặt giá trị thật cho `DB_PASSWORD`, `SANDBOX_ADMIN_KEY`, `SANDBOX_CORS_ORIGINS` và `SANDBOX_FRONTEND_URL` trong `.env` (không commit file này).

> Demo Sandbox. Highlands Coffee là bản giả lập, không phải hệ thống thật dùng cho demo MoMo Tech Contest 2026. Tên món là tên đồ uống phổ biến; giá, cửa hàng, tọa độ và đơn hàng là dữ liệu tự tạo. Không xử lý tiền thật.
