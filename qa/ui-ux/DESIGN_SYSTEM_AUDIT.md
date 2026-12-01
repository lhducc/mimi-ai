# Kiểm Toán Hệ Thống Thiết Kế (Design System Audit)

## 1. Kiến trúc Token & Chuẩn hoá

Cả 3 ứng dụng sử dụng **Tailwind CSS v4** với `@theme` custom properties nhưng mang 3 bản sắc thương hiệu tách biệt:

| Ứng dụng | Tệp token chính | Nền chính | Màu nhấn CTA (`--color-signal`) | Typography |
|---|---|---|---|---|
| **LOTTE Cinema** | `LOTTE/frontend/src/styles/tokens.css` | `#ffffff` (Paper) | `#ee1c25` → **`#c81018`** (đã tối ưu đạt WCAG AA 5.6:1) | Arial / Helvetica |
| **LUMIO Cinema** | `CGV/frontend/src/index.css` | `#f5f1ea` (Warm Paper) | `#e85a3c` → **`#c43e22`** (đã tối ưu đạt WCAG AA 5.1:1) | Fraunces + Be Vietnam Pro |
| **NEMA Cinema** | `NEMA/frontend/src/index.css` | `#0b0d1f` (Dark Navy) | `#f6e04b` (Signal Yellow trên nền tối) | Anton + Josefin Sans |

## 2. Phát hiện & Chuẩn hoá

1. **Tương phản màu thương hiệu (WCAG AA 4.5:1):**
   - **LOTTE:** `#ee1c25` trên nền trắng chỉ đạt `4.33:1`; `--color-mute: #777777` chỉ đạt `4.48:1`; badge phân loại độ tuổi (`bg-emerald-600`, `bg-sky-600`, `bg-amber-500`, `bg-orange-600`) không đạt chuẩn với chữ trắng. Đã chuẩn hoá toàn cục tại `tokens.css` (`#c81018`, `#595959`) và `ui.tsx` (dùng tone `-700`).
   - **LUMIO:** `#e85a3c` với chữ trắng chỉ đạt `3.42:1`; `--color-warn: #b7791f` đạt `3.55:1`; nút active trên sidebar Admin dùng `bg-violet text-fg` (chữ tối trên nền tối). Đã chuẩn hoá toàn cục tại `index.css` (`#c43e22`, `#925c0e`, `#526468`) và `AdminPages.tsx` (`text-white`).
2. **Độ nhất quán chiều cao control (`38px`):**
   - Nút lọc trạng thái phim tại `/movies` trên LUMIO & NEMA có chiều cao `34px` đặt cạnh ô tìm kiếm `#movie-q` cao `38px` (lệch `4px`). Đã chuẩn hoá thành `h-[38px]`.
3. **Đánh giá thẩm mỹ (Design Judgment):**
   - Cả 3 giao diện giữ rõ phân cấp thông tin (Hero → Lịch chiếu/Phim → Chọn ghế → Thanh toán), không lạm dụng hiệu ứng trang trí, hỗ trợ `prefers-reduced-motion: reduce` đầy đủ.
