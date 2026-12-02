# Báo Cáo Responsive (8 Viewports)

Kiểm thử đầy đủ 8 viewport chuẩn: `1920×1080`, `1440×900`, `1280×800`, `1024×768`, `768×1024`, `390×844`, `375×812`, `360×800` trên các trang cốt lõi và cặp `1440×900` + `390×844` cho toàn bộ 77 route.

## LOTTE Cinema
- **Các trang công khai & khách hàng (`/`, `/movies`, `/cinemas`, `/login`, `/concessions`, `/my-tickets`):** **0 lỗi tràn ngang** ở cả 8 viewport.
- **Trang quản trị (`/admin`):** Còn 4 view tràn ngang do bảng audit log `min-w-[600px]`:
  - `/admin` @ `768x1024`: tràn `+25px` (selector: `a.shrink-0.rounded-md`)
  - `/admin` @ `390x844`: tràn `+403px` (selector: `a.shrink-0.rounded-md`)
  - `/admin` @ `375x812`: tràn `+418px` (selector: `a.shrink-0.rounded-md`)
  - `/admin` @ `360x800`: tràn `+433px` (selector: `a.shrink-0.rounded-md`)

## LUMIO Cinema
- **Các trang công khai & khách hàng (`/`, `/movies`, `/cinemas`, `/login`, `/concessions`, `/my-tickets`):** **0 lỗi tràn ngang** ở cả 8 viewport.
- **Trang quản trị (`/admin`):** Còn 4 view tràn ngang do bảng audit log `min-w-[600px]`:
  - `/admin` @ `768x1024`: tràn `+31px` (selector: `a.shrink-0.rounded-md`)
  - `/admin` @ `390x844`: tràn `+409px` (selector: `a.shrink-0.rounded-md`)
  - `/admin` @ `375x812`: tràn `+424px` (selector: `a.shrink-0.rounded-md`)
  - `/admin` @ `360x800`: tràn `+439px` (selector: `a.shrink-0.rounded-md`)

## NEMA Cinema
- **Các trang công khai & khách hàng (`/`, `/movies`, `/cinemas`, `/login`, `/concessions`, `/my-tickets`):** **0 lỗi tràn ngang** ở cả 8 viewport.
- **Trang quản trị (`/admin`):** Còn 5 view tràn ngang do bảng audit log `min-w-[600px]`:
  - `/admin` @ `1024x768`: tràn `+18px` (selector: `section.card.p-5`)
  - `/admin` @ `768x1024`: tràn `+50px` (selector: `section.card.p-5`)
  - `/admin` @ `390x844`: tràn `+428px` (selector: `a.shrink-0.rounded-md`)
  - `/admin` @ `375x812`: tràn `+443px` (selector: `a.shrink-0.rounded-md`)
  - `/admin` @ `360x800`: tràn `+458px` (selector: `a.shrink-0.rounded-md`)
