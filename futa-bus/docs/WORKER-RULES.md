# Luật chung cho mọi worker — ĐỌC TRƯỚC KHI LÀM

Dự án: sandbox đặt vé xe khách Phương Trang (FUTA Bus Lines) ở `D:\bus`.
Mục đích: cung cấp dữ liệu và API cho trợ lý AI **MiMi**. Phần AI do MiMi làm, không phải ta.

**Đặc tả là `D:\bus\docs\api-contract.md`. Đọc hết trước khi viết dòng code nào.**
Mọi đường dẫn, tên trường, enum, mã lỗi, bảng phí hủy, bảng mã giảm giá và số lượng dữ liệu
mẫu đều ở trong đó. Làm đúng theo nó.

---

## 1. Luật môi trường — là luật của người dùng, không được phá

| Luật | Chi tiết |
|---|---|
| **Chỉ đụng vào `D:\bus`** | Không xóa, không sửa bất cứ gì ngoài thư mục này. Đọc `D:\highland` thì được. Trước đó một agent đã tự xóa thư mục Temp của Windows và người dùng rất tức. |
| **Không build ảnh Docker** | Không `docker build`, không `docker compose`. Docker **chỉ** để chạy một container PostgreSQL tên `futa-pg`. 6 lần build Docker trước đó đã ngốn 20,8 GB ổ C. |
| **File nháp để ở `D:\bus\.tmp`** | Ổ C gần đầy (~24 GB). Trước khi chạy Maven hoặc npm phải đặt:<br>`$env:TEMP='D:\bus\.tmp'; $env:TMP=$env:TEMP`<br>`$env:MAVEN_OPTS="-Djava.io.tmpdir=D:\bus\.tmp"`<br>`$env:npm_config_cache='D:\highland\.tmp\npm-cache'` |
| **Không thêm cache mới** | Dùng lại `~/.m2` và npm cache có sẵn. Không chuyển, không tải lại. |
| **KHÔNG VIẾT TEST** | Người dùng nói rõ: "không cần viết test". Không tạo `src/test`, không tạo file `.spec.ts`. |
| **Làm nhanh** | Người dùng không thích job chạy lâu và đã từng hủy worker. Làm xong từng phần rồi báo, đừng dồn tới cuối. |

## 2. Hạ tầng đang chạy

| Thứ | Giá trị |
|---|---|
| Container DB | `futa-pg`, image `postgres:16`, đã chạy |
| DB | host `127.0.0.1`, cổng **5433**, db `futa`, user `futa`, mật khẩu `futa-local` |
| Volume | `futa-pgdata` |
| Backend | cổng **8081** |
| Web | cổng **5174** |
| Xem DB | `docker exec -i futa-pg psql -U futa -d futa -c "..."` |

Cổng 8080 và 5173 đang bị dự án `D:\highland` dùng. **Không được chiếm hai cổng đó.**

Chạy backend với PostgreSQL thật:

```powershell
$env:SPRING_PROFILES_ACTIVE='shared'
$env:DB_URL='jdbc:postgresql://localhost:5433/futa'
$env:DB_USERNAME='futa'; $env:DB_PASSWORD='futa-local'
```

## 3. Ai sở hữu file nào — tuyệt đối không sửa file của người khác

5 worker chạy **song song ngay lúc này**. Sửa file của worker khác là làm mất việc của họ.

| Worker | Sở hữu |
|---|---|
| **A — Backend** | `backend/src/main/java/**`, `backend/src/main/resources/db/migration/**`, và `pom.xml` (chỉ để thêm dependency thật cần) |
| **B — Web khách** | `frontend/index.html`, `frontend/src/main.tsx`, `frontend/src/App.tsx`, `frontend/src/pages/**`, `frontend/src/customer/**`, `frontend/src/customer.css`, `frontend/public/**` |
| **C — Web admin + quầy + tài xế** | `frontend/src/admin/**`, `frontend/src/quay/**`, `frontend/src/taixe/**`, `frontend/admin/index.html`, `frontend/quay/index.html`, `frontend/tai-xe/index.html` |
| **D — Ảnh thật** | `backend/src/main/resources/static/images/**` |
| **E — Tài liệu MiMi** | `docs/mimi-integration.md`, `docs/mimi-tool-schemas.json`, `docs/progress.md`, `README.md`, `RUN.md` |

### File dùng chung — ĐÃ VIẾT SẴN, KHÔNG AI ĐƯỢC SỬA

| File | Có gì |
|---|---|
| `frontend/src/api/client.ts` | `api.*` gọi mọi endpoint, `api.raw<T>(path, opts)` cho đường dẫn tự do, `ApiError`, `errorMessage`, và hàm tiện: `money`, `hhmm`, `dayLabel`, `duration`, `fold` |
| `frontend/src/api/types.ts` | Mọi kiểu TypeScript, đã khớp đặc tả |
| `frontend/src/auth/AuthContext.tsx` | `AuthProvider`, `useAuth`, `HOME_BY_ROLE` |
| `frontend/src/components/Shared.tsx` | `DemoBanner`, `Spinner`, `Empty`, `Alert`, `Forbidden`, `RequireRole`, `Img`, `routeImg`/`busImg`/`stationImg`/`promoImg`, `useCountdown`, `ERROR_LABELS` |
| `frontend/src/components/MapView.tsx` | Bản đồ Leaflet |
| `frontend/src/theme.css` | Màu FUTA (cam `#f58220`, xanh `#003d7a`) và mọi class dùng chung: `.btn`, `.panel`, `.chip`, `.alert`, `.field`, `.tag`, `.map-*` |
| `frontend/src/mapTiles.ts`, `mapBase.ts`, `mapSovereignty.ts` | Bản đồ đúng chủ quyền Việt Nam |
| `frontend/vite.config.ts`, `package.json`, `tsconfig.json` | Đã cấu hình 4 entry và proxy sang 8081 |
| `backend/pom.xml`, `backend/src/main/resources/application.yml` | Đã xong |
| `docs/api-contract.md` | Đặc tả, đã chốt |

Thiếu hàm gọi API? Dùng `api.raw<T>(path, opts)`. **Đừng sửa `client.ts`.**
Cần mảnh UI riêng? Tạo file mới trong thư mục của mình.

## 4. Thư viện đã cài sẵn

react 19, react-dom 19, vite 6, react-router-dom 7, leaflet, maplibre-gl,
@maplibre/maplibre-gl-leaflet, recharts (biểu đồ), qrcode (mã QR), typescript 5.7.

Đừng cài thêm nếu không thật cần.

## 5. Đường dẫn ảnh — quy ước cứng

Worker D đang đặt ảnh đúng các đường dẫn này. Backend phục vụ `static/` tại `/images/...`.

```
/images/routes/<routeId>.jpg       vd /images/routes/rt-sg-dalat.jpg
/images/buses/<busTypeId>.jpg      vd /images/buses/bt-sleeper-40.jpg
/images/stations/<stationId>.jpg   vd /images/stations/st-sg-mien-dong.jpg
/images/promos/<CODE>.jpg          vd /images/promos/FUTA10.jpg
/images/hero-1.jpg  hero-2.jpg  hero-3.jpg
/images/seats/sleeper.jpg  limousine.jpg  seat45.jpg
```

Id viết kiểu slug, chữ thường, nối bằng gạch ngang, và **giữ nguyên không đổi**.

## 6. Bản đồ phải đúng chủ quyền Việt Nam

**Hoàng Sa và Trường Sa là của Việt Nam.** Dữ liệu OpenStreetMap ghi sai:

- `relation/2417005` Hoàng Sa: tên chính là tiếng Trung (西沙群岛).
- `relation/2833102` "Sansha" (cấp 5) và `relation/6753150` "Xisha District" (cấp 6) là đơn
  vị hành chính Trung Quốc phủ lên Hoàng Sa, **không** mang thẻ tranh chấp.
- Vùng biển ghi "South China Sea".

`frontend/src/mapSovereignty.ts` đã xử lý: xóa ranh giới sai, bỏ tên biển của OSM, ưu tiên
`name:vi`, và thêm nhãn **BIỂN ĐÔNG**, **Quần đảo Hoàng Sa (Việt Nam)**,
**Quần đảo Trường Sa (Việt Nam)**.

Tuyến xe chạy khắp nước nên chỗ này rất quan trọng. **Không sửa file đó.**
Bản đồ nền là OpenFreeMap: miễn phí, không cần khóa API, không giới hạn.

## 7. Kiểm tra trước khi báo xong

**Backend:** `cd D:\bus\backend; mvn -o -q -DskipTests package` phải trả về 0. Rồi chạy jar
với PostgreSQL thật và `curl` thử luồng chính, dán output thật vào báo cáo. Tắt jar khi xong
để không giữ cổng 8081.

**Web:** `cd D:\bus\frontend; npm run build` và `npx tsc --noEmit -p tsconfig.json`.
`tsconfig.json` quét cả `src`, nên bạn sẽ thấy lỗi từ file của worker khác đang viết nửa vời.
**Nếu lỗi chỉ nằm ở file bạn không sở hữu: ghi ra trong báo cáo rồi đi tiếp. Đừng sửa.**

Backend có thể chưa chạy khi bạn làm web. Cứ viết đúng theo `api-contract.md`. Nếu cổng 8081
có trả lời thì mở `npm run dev` (cổng 5174) bấm thử và sửa chỗ hỏng.

## 8. Báo cáo

Nói rõ: đã làm được gì, phần nào **đã chạy thử thật** trong lần làm này, phần nào chưa, và
chỗ nào trong đặc tả **chưa xong**. Đừng nói một thứ chạy được nếu bạn chưa chạy nó.
