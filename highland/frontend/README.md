# Bamboo Bean Sandbox — Web (khách, admin, shipper, quán)

Một app React 19 + Vite + TypeScript, **một cổng 5173**, bốn entry HTML. API theo `docs/api-v2-contract.md`.

| Khu vực | URL | Mã nguồn | Vai trò |
|---|---|---|---|
| Khách | `/` | `src/` (App.tsx, pages, components) | mọi người, đăng nhập tùy chọn |
| Admin | `/admin/` | `src/admin/` (React Router basename `/admin`) | ADMIN |
| Shipper | `/shipper/` | `src/shipper/` (basename `/shipper`, PWA scope `/shipper/`) | SHIPPER |
| Quán | `/quan/` | `src/store/` (basename `/quan`) | STORE |

Mỗi khu vực chỉ import stylesheet của mình (`src/styles.css`, `src/admin/styles.css`, `src/shipper/styles.css`, `src/store/styles.css`). Entry: `index.html`, `admin/index.html`, `shipper/index.html`, `quan/index.html`.

## Đăng nhập chung

- Một trang `/dang-nhap` cho mọi vai trò. Token lưu ở `localStorage` khóa `hl_token`, user ở `hl_user` (`src/shared/session.ts`).
- Sau đăng nhập: CUSTOMER về `/` (hoặc trang `?next=`), ADMIN sang `/admin/`, SHIPPER sang `/shipper/`, STORE sang `/quan/` (đổi khu vực bằng `window.location.assign`).
- `/admin/`, `/shipper/` và `/quan/` không có token thì chuyển về `/dang-nhap?next=...`; sai vai trò hiện trang 403 có liên kết về trang chủ. Đăng xuất ở admin/shipper/quán xóa token và về `/dang-nhap`.
- Header khách hiện "Quản trị" cho ADMIN, "Ứng dụng shipper" cho SHIPPER và "Màn hình quán" cho STORE.

## Chạy

```powershell
# (tùy chọn, Windows ít dung lượng ổ C) chạy từ thư mục gốc repo:
# $env:TEMP="$PWD\.tmp"; $env:TMP=$env:TEMP; $env:npm_config_cache="$env:TEMP\npm-cache"
cd frontend
npm ci
npm run dev        # http://localhost:5173, proxy /api /images /uploads -> http://localhost:8080
npm run build      # tsc -b + vite build, ra dist/ (dist/admin, dist/shipper, dist/quan)
npm run e2e        # Playwright, cần backend 8080
```

Dev: plugin trong `vite.config.ts` trả đúng `index.html` cho `/admin/*`, `/shipper/*` và `/quan/*` (deep link như `/admin/orders`). Production: `nginx.conf` có `try_files` riêng cho từng tiền tố; `Dockerfile` build 2 giai đoạn.

Đổi backend khi dev bằng `VITE_BACKEND_URL`. Khi build tĩnh và backend khác origin, đặt `VITE_API_BASE_URL` và thêm origin vào `SANDBOX_CORS_ORIGINS`.

Tài khoản demo: khách `0900000201`/`user123`, admin `0900000001`/`admin123`, shipper `0900000101`/`shipper123`, quán `0900000301`/`store123`.

## Khu vực khách

| Đường dẫn | Nội dung |
|---|---|
| `/` | Thực đơn, mã ưu đãi, tìm món không dấu |
| `/thuc-don/:categoryId` | Danh mục, popup chọn size, đá, đường, topping |
| `/gio-hang` | Giỏ hàng, tự lấy hoặc giao, địa chỉ, đặt hàng |
| `/thanh-toan/:paymentId?token=` | Cổng thanh toán giả lập (`checkout_url` trỏ tới đây) |
| `/don-hang`, `/don-hang/:orderId` | Lịch sử và theo dõi đơn |
| `/khuyen-mai`, `/vi-voucher`, `/cua-hang`, `/dia-chi`, `/thanh-vien`, `/tai-khoan` | Khuyến mãi, ví voucher, cửa hàng, sổ địa chỉ, hạng thành viên, tài khoản |

Giá trên popup chỉ để xem trước. Giá trong giỏ và đơn luôn lấy từ backend.

## Khu vực admin (`/admin/`)

| Đường dẫn | Nội dung |
|---|---|
| `/admin/` | KPI, doanh thu theo ngày, đơn theo giờ/trạng thái, top sản phẩm; lọc theo ngày |
| `/admin/orders` | Bảng lọc, phân trang, drawer chi tiết, chuyển bước, hủy, gán shipper, giả lập shipper |
| `/admin/live` | Bản đồ Leaflet/OSM: cửa hàng, shipper online, đơn đang giao |
| `/admin/products`, `/categories`, `/option-groups` | CRUD sản phẩm (upload ảnh), danh mục, topping |
| `/admin/stores`, `/promotions`, `/shippers` | Cửa hàng (chọn vị trí trên bản đồ), khuyến mãi, shipper |
| `/admin/customers`, `/reviews`, `/settings`, `/demo` | Khách, đánh giá, phí giao/hạn thanh toán, reset sandbox |

## Khu vực shipper (`/shipper/`)

Mobile-first, có manifest PWA (`public/shipper/manifest.webmanifest`, icon `public/shipper/icon.svg`), trên máy tính hiển thị cột 430px ở giữa. Bản đồ Leaflet + OpenStreetMap.

| Đường dẫn | Nội dung |
|---|---|
| `/shipper/` | Bật/tắt nhận đơn, thống kê hôm nay, việc chờ nhận |
| `/shipper/job/:id` | Bản đồ, "Đã lấy hàng" rồi "Đã giao", COD, gọi khách, chỉ đường, báo giao thất bại |
| `/shipper/lich-su`, `/thu-nhap`, `/ca-nhan` | Lịch sử, thu nhập, cá nhân (giả lập GPS, đăng xuất) |

- Khi online gửi `POST /shipper/me/location` mỗi 5 giây (GPS thật, hoặc giả lập nếu bị từ chối hoặc bật "Giả lập GPS"). Poll việc chờ nhận mỗi 4 giây, có đơn mới thì bíp.
- Giới hạn: đường trên bản đồ là đường thẳng.

## Khu vực quán (`/quan/`)

Dành cho máy tính bảng nằm ngang (nút to, chạm bằng ngón tay), vẫn dùng được trên điện thoại (các cột xếp dọc) và máy tính. Một trang duy nhất, `src/store/` (`App.tsx`, `api.ts`, `format.ts`, `styles.css`). API theo mục 10 của `docs/api-v2-contract.md`.

- Ba cột **Đơn mới / Đang pha / Chờ lấy**. Thẻ đơn: mã, giờ đặt, đồng hồ đếm từ lúc đặt (đỏ sau 10 phút), món kèm tùy chọn và ghi chú, tự lấy hay giao, tên khách, tổng tiền.
- Nút "Nhận đơn" (`/accept`), "Pha xong" (`/ready`), "Từ chối" (`/reject`, chọn lý do: hết món, quá tải, sắp đóng cửa, lý do khác).
- "Báo hết món" (`PATCH /store/products/{id}`): từ hộp từ chối (lý do "Hết món" liệt kê món của đơn) hoặc nút "⋯ Hết món" trên thanh trên (tìm món rồi Báo hết / Bán lại). Món dùng chung nên tắt ở mọi cửa hàng.
- Công tắc **Đang trực / Nghỉ** (`POST /store/me/duty`). Thanh trên: tên quán, số đơn và doanh thu hôm nay, tắt/bật tiếng, đăng xuất.
- Poll `/store/me` và 3 danh sách mỗi 4 giây. Có đơn mới thì phát chuông và rung (nút tắt tiếng nhớ trong `localStorage`; trình duyệt chỉ cho phát âm sau lần chạm đầu tiên). Lỗi mạng hoặc máy chủ chưa có API: nhãn đỏ trên thanh trên, đơn đang hiện được giữ nguyên.

## E2E

Một `playwright.config.ts`, `baseURL http://localhost:5173`, `workers: 1` vì các spec reset chung một backend. Lần đầu: `npx playwright install chromium`.

- `e2e/storefront.spec.ts`: khách (đặt hàng, thanh toán, voucher, địa chỉ, theo dõi, đánh giá).
- `e2e/admin/admin.spec.ts`: đăng nhập chung, dashboard, sản phẩm, khuyến mãi, gán shipper, duyệt mọi trang.
- `e2e/shipper/shipper.spec.ts` (project `shipper-mobile`, iPhone 13): nhận đơn, lấy hàng, giao xong, đăng xuất.
- `e2e/store/store.spec.ts`: quán nhận đơn, pha xong (khách thấy "Sẵn sàng"), từ chối, mất mạng giữ đơn, Đang trực/Nghỉ, báo hết món, đăng xuất, chụp ảnh `test-results/store-*.png`. Dùng backend Docker: `$env:E2E_BACKEND='http://localhost:8088'` và chạy dev server với `VITE_BACKEND_URL` cùng địa chỉ.
- `e2e/roles.spec.ts`: chuyển hướng theo vai trò sau đăng nhập (kể cả STORE sang `/quan/`), khách bị chặn ở `/admin/`, `/shipper/` và `/quan/`.
- `e2e/screenshots.spec.ts` (`$env:SHOTS=1`): chụp màn hình vào `test-results/`.
