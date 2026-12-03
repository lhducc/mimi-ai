# FUTA Bus Sandbox

Môi trường giả lập đặt vé xe khách **Phương Trang (FUTA Bus Lines)**, dựng theo luồng đặt vé xe qua ví MoMo. Mục đích: cung cấp **dữ liệu và API** cho trợ lý AI **MiMi**.

> **Demo Sandbox.** Mọi dữ liệu và thanh toán đều giả lập, không có tiền thật. Không có AI hay chat trong dự án này: phần AI do bên MiMi làm, ta chỉ cung cấp dữ liệu và API.

## Công nghệ

| Phần | Công nghệ |
|---|---|
| Backend | Java 21, Spring Boot, Flyway, Swagger (springdoc). Cổng **8081** |
| Cơ sở dữ liệu | PostgreSQL 16 trong container `futa-pg` (cổng **5433**), hoặc H2 trong bộ nhớ khi chạy `-H2` |
| Web | Vite 6, React 19, TypeScript, react-router-dom 7. Cổng **5174** |
| Bản đồ | Leaflet + MapLibre, nền OpenFreeMap (miễn phí, không cần khóa API), đường đi từ OSRM công khai |
| Khác | recharts (biểu đồ admin), qrcode (mã QR vé) |

Docker **chỉ** dùng để chạy container PostgreSQL. Không build ảnh Docker, không dùng `docker compose`.

### Phạm vi demo đến 12/12/2026

Danh mục đặt vé gồm TP.HCM và chín điểm đến Đà Lạt, Cần Thơ, Nha Trang, Đà Nẵng, Buôn Ma Thuột, Quy Nhơn, Rạch Giá, Cà Mau và Tây Ninh. Lịch sinh cho cả hai chiều, với chuyến tăng cường cuối tuần trên bốn tuyến. Flyway V5 giới hạn danh mục của DB đang chạy, giữ các chuyến và đơn đã có. Khởi động lại backend để chạy migration và bổ sung lịch trong cửa sổ 14 ngày. Kiểm tra API tới hết 12/12 theo múi giờ Việt Nam sau khi triển khai.

Chuyến tự sinh có ghế đã bán mô phỏng với số lượng và vị trí cố định theo mã chuyến. Khi khởi động, backend cũng bổ sung cho các chuyến demo tương lai chưa có ghế bán, chỉ dùng ghế trống và chừa ít nhất bốn ghế.

## Chạy thử

Yêu cầu: JDK 21, Maven (có sẵn `~/.m2`, chạy offline), Node.js, Docker Desktop (chỉ để chạy
container PostgreSQL).

**Lệnh đầy đủ ở `RUN.md`.** Tóm tắt: 3 cửa sổ PowerShell.

```powershell
# 1. Database
docker start futa-pg

# 2. Backend, cổng 8081
cd D:\bus\backend
$env:TEMP = 'D:\bus\.tmp'; $env:TMP = $env:TEMP
$env:SPRING_PROFILES_ACTIVE = 'shared'
$env:DB_URL = 'jdbc:postgresql://localhost:5433/futa'
$env:DB_USERNAME = 'futa'; $env:DB_PASSWORD = 'futa-local'
$env:SANDBOX_ADMIN_KEY = 'local-dev-admin-key'
mvn -o -q -DskipTests package
java -jar target\futa-sandbox-0.1.0-SNAPSHOT.jar

# 3. Web, cổng 5174
cd D:\bus\frontend
$env:TEMP = 'D:\bus\.tmp'; $env:TMP = $env:TEMP
npm run dev -- --strictPort
```

Bật app lên là **có đủ dữ liệu mẫu và ảnh mẫu**, không cần nạp gì thêm. Flyway tạo bảng,
`SeedService` nạp dữ liệu, ảnh nằm trong jar.

**Không build ảnh Docker.** Docker chỉ dùng cho container `futa-pg`.

Cổng 8080, 5173 và 5432 thuộc dự án khác (`D:\highland`), đừng dùng.

Chạy tay từng phần (khi cần):

```powershell
$env:TEMP='D:\bus\.tmp'; $env:TMP=$env:TEMP
$env:MAVEN_OPTS="-Djava.io.tmpdir=D:\bus\.tmp"
$env:npm_config_cache='D:\highland\.tmp\npm-cache'

# Backend (PostgreSQL thật)
$env:SPRING_PROFILES_ACTIVE='shared'
$env:DB_URL='jdbc:postgresql://localhost:5433/futa'
$env:DB_USERNAME='futa'; $env:DB_PASSWORD='futa-local'
cd D:\bus\backend; mvn -o -q -DskipTests package
java -jar target\<tên-file>.jar

# Web
cd D:\bus\frontend; npm run dev -- --strictPort
```

Xem DB: `docker exec -i futa-pg psql -U futa -d futa -c "select 1"`.
Biến cấu hình: xem `.env.example` và `backend/src/main/resources/application.yml`.

## Bốn khu vực

Một app web, một cổng `5174`. Phân quyền theo tài khoản sau khi đăng nhập; vào sai khu vực sẽ thấy trang 403.

| Khu vực | URL | Ai vào |
|---|---|---|
| Khách | http://localhost:5174/ | Khách hàng |
| Phòng vé | http://localhost:5174/quay/ | STAFF |
| Tài xế | http://localhost:5174/tai-xe/ | DRIVER (dùng được trên điện thoại) |
| Admin | http://localhost:5174/admin/ | ADMIN |
| Đăng nhập chung | http://localhost:5174/dang-nhap | Tất cả; xong tự chuyển theo vai trò |

Khác: API `http://localhost:8081/api/v1`, Swagger `http://localhost:8081/swagger-ui.html`, health `http://localhost:8081/actuator/health`.

## Tài khoản thử

| Vai trò | Số điện thoại | Mật khẩu | Ghi chú |
|---|---|---|---|
| Admin | `0900000001` | `admin123` | |
| Phòng vé | `0900000101`–`103` | `staff123` | |
| Tài xế | `0900000201`–`206` | `driver123` | |
| Khách | `0900000301` | `user123` | Hạng Vàng, ~6.000 điểm, 5 đơn cũ |
| Khách | `0900000302` | `user123` | Hạng Member, 0 điểm (thử mã `GOLDONLY`) |
| Khách | `0900000303` | `user123` | Khách mới (thử mã `NEWUSER`) |

Có 11 mã giảm giá, trong đó `TETFUTA`, `HE2026`, `FLASH50` cố ý lỗi để thử thông báo lỗi. Chi tiết ở `docs/mimi-integration.md`.

## Cấu trúc thư mục

```
D:\bus
├─ backend\                 Spring Boot (Java 21), API và dữ liệu mẫu
│  └─ src\main\resources\   application.yml, db\migration (Flyway), static\images (ảnh thật)
├─ frontend\                Vite + React: khách, quay, tai-xe, admin
│  ├─ src\                  customer\, admin\, quay\, taixe\, pages\, api\, auth\, components\
│  ├─ admin\ quay\ tai-xe\  điểm vào HTML của từng khu vực
│  └─ public\
├─ docs\                    Tài liệu (xem dưới)
├─ RUN.md                   Lệnh chạy, tắt, nạp lại dữ liệu
├─ HANDOFF.md               Bàn giao: đã làm gì, còn gì
├─ .env.example             Mẫu biến môi trường
└─ .tmp\                    File nháp, tự tạo khi chạy (không commit)
```

## Tài liệu API

| File | Nội dung |
|---|---|
| `docs/api-contract.md` | Đặc tả API đầy đủ, **nguồn sự thật** |
| `docs/mimi-integration.md` | Dành cho đội MiMi: thứ tự gọi API, `issues[]`, bảng mã lỗi, hủy vé và hoàn tiền, webhook và chữ ký, 13 nhu cầu của MiMi, tài khoản và mã giảm giá |
| `docs/mimi-tool-schemas.json` | Định nghĩa tool cho adapter MiMi Agent. Tool tạo đơn, thanh toán, hủy vé, đổi chuyến buộc người dùng xác nhận. Không đưa `simulate` và `/admin/*` cho Agent |
| `docs/WORKER-RULES.md` | Luật môi trường và phân công file khi làm dự án |
| `docs/progress.md` | Nhật ký tiến độ |
| Swagger | `/swagger-ui.html` khi backend đang chạy |

## Bản đồ đúng chủ quyền Việt Nam

**Hoàng Sa và Trường Sa là của Việt Nam.** Dữ liệu OpenStreetMap ghi sai (tên Trung Quốc làm tên chính, đơn vị hành chính "Sansha"/"Xisha" phủ lên Hoàng Sa, vùng biển ghi "South China Sea"). Web xử lý trong `frontend/src/mapSovereignty.ts`: xóa ranh giới sai, bỏ tên biển của OSM, ưu tiên tên tiếng Việt (`name:vi`), và thêm nhãn **BIỂN ĐÔNG**, **Quần đảo Hoàng Sa (Việt Nam)**, **Quần đảo Trường Sa (Việt Nam)**. Các file liên quan: `mapTiles.ts`, `mapBase.ts`, `mapSovereignty.ts` trong `frontend/src`. **Không sửa các file này.**

Muốn dùng nhà cung cấp bản đồ Việt Nam (VietMap, Goong, Map4D), điền `VITE_MAP_STYLE_URL` và `VITE_MAP_ATTRIBUTION` trong `.env`.

## Quy ước

- Mọi giá tiền chỉ tính ở backend. Web không tự cộng trừ.
- Tiền VND số nguyên; thời gian ISO-8601 UTC; giờ địa phương `Asia/Ho_Chi_Minh`.
- Không viết test (theo yêu cầu của người dùng).
- Không thêm cache mới; dùng lại `~/.m2` và cache npm sẵn có.
