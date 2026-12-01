# Cách chạy

3 phần: DB trong Docker, backend chạy jar, web chạy Vite. **Không build ảnh Docker.**

Mở 3 cửa sổ PowerShell, mỗi phần một cửa sổ.

---

## 1. Database — PostgreSQL 16 trong Docker

Lần đầu, tạo container:

```powershell
docker run -d --name futa-pg -p 127.0.0.1:5433:5432 `
  -e POSTGRES_DB=futa -e POSTGRES_USER=futa -e POSTGRES_PASSWORD=futa-local `
  -v futa-pgdata:/var/lib/postgresql/data postgres:16
```

Lần sau, chỉ cần bật lại:

```powershell
docker start futa-pg
```

Chờ nó sẵn sàng:

```powershell
docker exec futa-pg pg_isready -U futa -d futa
```

## 2. Backend — cổng 8081

```powershell
cd D:\bus\backend
New-Item -ItemType Directory -Force -Path D:\bus\.tmp | Out-Null
$env:TEMP = 'D:\bus\.tmp'; $env:TMP = $env:TEMP
$env:MAVEN_OPTS = "-Djava.io.tmpdir=D:\bus\.tmp"
$env:SPRING_PROFILES_ACTIVE = 'shared'
$env:DB_URL = 'jdbc:postgresql://localhost:5433/futa'
$env:DB_USERNAME = 'futa'
$env:DB_PASSWORD = 'futa-local'
$env:SANDBOX_ADMIN_KEY = 'local-dev-admin-key'
mvn -o -q -DskipTests package
java -jar target\futa-sandbox-0.1.0-SNAPSHOT.jar
```

Chờ tới khi báo sẵn sàng. Kiểm tra:

```powershell
Invoke-RestMethod http://localhost:8081/actuator/health
```

Phải trả `status: UP`.

Lần sau không cần `mvn package` nữa, trừ khi sửa code backend.

## 3. Web — cổng 5174

```powershell
cd D:\bus\frontend
$env:TEMP = 'D:\bus\.tmp'; $env:TMP = $env:TEMP
$env:npm_config_cache = 'D:\highland\.tmp\npm-cache'
npm install
npm run dev -- --strictPort
```

Lần sau không cần `npm install` nữa.

---

## Chạy không cần Docker

Backend dùng H2 trong bộ nhớ. Dữ liệu mất khi tắt.

```powershell
cd D:\bus\backend
$env:TEMP = 'D:\bus\.tmp'; $env:TMP = $env:TEMP
Remove-Item Env:SPRING_PROFILES_ACTIVE, Env:DB_URL, Env:DB_USERNAME, Env:DB_PASSWORD -ErrorAction SilentlyContinue
$env:SANDBOX_ADMIN_KEY = 'local-dev-admin-key'
mvn -o -q -DskipTests package
java -jar target\futa-sandbox-0.1.0-SNAPSHOT.jar
```

---

## Đường dẫn và tài khoản

| Khu vực | Link | Tài khoản |
|---|---|---|
| Khách | http://localhost:5174/ | `0900000301` / `user123` |
| Khách hạng Member | | `0900000302` / `user123` |
| Khách mới | | `0900000303` / `user123` |
| Quầy vé | http://localhost:5174/quay/ | `0900000101`–`103` / `staff123` |
| Tài xế | http://localhost:5174/tai-xe/ | `0900000201`–`206` / `driver123` |
| Admin | http://localhost:5174/admin/ | `0900000001` / `admin123` |
| Swagger | http://localhost:8081/swagger-ui.html | — |

Bật app lên là **có đủ dữ liệu mẫu và ảnh mẫu**, không cần nạp gì thêm.

---

## Tắt

```powershell
Get-Process java, node | Stop-Process -Force
docker stop futa-pg
```

## Nạp lại dữ liệu mẫu

Vào trang admin, mục **Công cụ demo**, bấm nút nạp lại. Hoặc:

```powershell
$api = "http://localhost:8081/api/v1"
$t = (Invoke-RestMethod "$api/auth/login" -Method Post -ContentType "application/json" -Body '{"phone":"0900000001","password":"admin123"}').token
Invoke-RestMethod "$api/admin/reset" -Method Post -Headers @{ Authorization = "Bearer $t" }
```

Rồi nhấn **Ctrl + Shift + R** trên trình duyệt.

## Xóa sạch database

Mất hết dữ liệu, không lấy lại được. Bật app lên nó tự nạp lại dữ liệu mẫu.

```powershell
Get-Process java, node | Stop-Process -Force
docker rm -f futa-pg
docker volume rm futa-pgdata
```

Rồi làm lại bước 1.

---

## Xem database

```powershell
docker exec -it futa-pg psql -U futa -d futa
```

`\dt` xem danh sách bảng, `\q` thoát.

---

## Lưu ý máy dev

Ổ C gần đầy. Luôn đặt `$env:TEMP` sang `D:\bus\.tmp` trước khi chạy `mvn` hoặc `npm`.

**Không build ảnh Docker.** Mỗi lần `docker compose up --build` để lại một lớp cache trên ổ
C; sáu lần build từng ngốn 20,8 GB. Docker chỉ dùng cho container `futa-pg`.

Cổng 8080, 5173 và 5432 là của dự án `D:\highland`. Đừng chiếm.
