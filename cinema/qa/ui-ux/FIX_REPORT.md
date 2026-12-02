# Báo Cáo Khắc Phục Lỗi (Autonomous UI/UX Fix Report)

Tất cả bản vá chỉ tác động tới tầng thiết kế/UI (CSS tokens, layout classes, ARIA/accessibility, guard query ở frontend), **không thay đổi logic backend, API contract hay nghiệp vụ đặt vé**.

## Danh sách tệp nguồn đã sửa

### LOTTE Cinema
1. `LOTTE/frontend/src/styles/tokens.css` — Tối ưu `--color-signal` (`#ee1c25` → `#c81018`) và `--color-mute` (`#777777` → `#595959`) đạt chuẩn tương phản WCAG AA (`≥ 5.6:1`).
2. `LOTTE/frontend/src/components/ui.tsx` — Đổi badge phân loại độ tuổi sang tone `-700` đạt WCAG AA.
3. `LOTTE/frontend/src/components/Layout.tsx` — Chỉnh `aria-label` logo.
4. `LOTTE/frontend/src/pages/admin/AdminPages.tsx` — Thêm `min-w-0` và `tabIndex={0}` cho thanh điều hướng & vùng cuộn bảng quản trị.
5. `LOTTE/frontend/src/pages/LottePages.tsx` — Tăng vùng chạm pagination dots lên `36×36px`, thêm `tabIndex={0}` cho `AdminTable`, và thêm `enabled: !!user` cho `MembershipPage` để loại bỏ lỗi console 401.
6. `LOTTE/frontend/src/pages/BookingPages.tsx` — Thêm `tabIndex={0}` cho stepper đặt vé, nâng chiều cao tab "Vé của tôi" lên `40px`.
7. `LOTTE/frontend/src/pages/CinemaPage.tsx` — Nâng vùng chạm nút "Sao chép địa chỉ" lên `min-h-9`.
8. `LOTTE/frontend/src/pages/PublicPages.tsx` — Thêm `underline` cho liên kết đăng ký trong đoạn văn bản.

### LUMIO Cinema (`CGV/frontend`)
1. `CGV/frontend/src/index.css` — Tối ưu `--color-signal` (`#e85a3c` → `#c43e22`), `--color-warn` (`#b7791f` → `#925c0e`), `--color-mute` (`#526468`) đạt chuẩn tương phản WCAG AA.
2. `CGV/frontend/src/pages/admin/AdminPages.tsx` — Sửa lỗi chữ tối trên nền tối (`bg-violet text-fg` → `text-white`), thêm `min-w-0` và `tabIndex={0}`.
3. `CGV/frontend/src/pages/HomePage.tsx` — Mở rộng vùng chạm carousel dots lên `36×36px`.
4. `CGV/frontend/src/pages/MemberPages.tsx` — Thêm `aria-label` cho `role="progressbar"` và `tabIndex={0}` cho các bảng cuộn ngang.
5. `CGV/frontend/src/pages/CinemaFinderPage.tsx` — Bỏ `aria-label` lệch văn bản hiển thị trên thẻ rạp.
6. `CGV/frontend/src/pages/PublicPages.tsx` — Đồng bộ nút lọc phim `h-[38px]` khớp với input tìm kiếm (xóa lệch `4px`) và thêm `underline` cho link đăng ký.

### NEMA Cinema
1. `NEMA/frontend/src/pages/admin/AdminPages.tsx` — Thêm `min-w-0` và `tabIndex={0}` cho sidebar & vùng cuộn bảng.
2. `NEMA/frontend/src/pages/CinemaFinderPage.tsx` — Chuyển `aria-label` sang `title` ở nút định vị GPS và bỏ `aria-label` lệch trên thẻ rạp (đưa axe WCAG về **0 vi phạm**).
3. `NEMA/frontend/src/pages/PublicPages.tsx` — Đồng bộ nút lọc phim `h-[38px]` (xóa lệch `4px`) và thêm `underline` cho link đăng ký.
4. `NEMA/frontend/src/pages/CinemaPage.tsx` — Nâng vùng chạm nút "Sao chép địa chỉ" lên `min-h-9`.

## Kiểm chứng build
- `npm run build` (`tsc -b && vite build`): **PASS (exit 0)** trên cả 3 ứng dụng.
