# Báo Cáo Nhất Quán Thành Phần (Component Consistency Report)

Kiểm tra toàn bộ button, input, select, tab, pagination dot và badge trên 77 route:

| Chỉ số | LOTTE (Before → After) | LUMIO (Before → After) | NEMA (Before → After) |
|---|---|---|---|
| Lệch chiều cao control cùng hàng (1–6px) | 0 → **0** | 4 → **0** | 5 → **0** |
| Vùng chạm mobile < 36px (số view có lỗi) | 10 → **5** | 12 → **9** | 12 → **4** |
| Control bị cắt chữ (`scrollWidth > clientWidth`) | 0 → **0** | 0 → **0** | 0 → **0** |
| Ảnh lỗi (`naturalWidth === 0`) | 0 → **0** | 0 → **0** | 0 → **0** |

## Cải thiện thành phần dùng chung

- **Pagination dots (LOTTE `LottePages.tsx`, LUMIO `HomePage.tsx`):** Mở rộng vùng bấm từ `10×10px` / `16×6px` lên nút `36×36px` (`h-9 w-9`) bọc chấm hiển thị bên trong, giữ nguyên thẩm mỹ nhưng dễ bấm trên mobile.
- **Nút "Sao chép địa chỉ" (LOTTE & NEMA `CinemaPage.tsx`):** Tăng chiều cao từ `20px` lên `min-h-9 py-1.5` (`≥ 36px`).
- **Tab "Vé của tôi" (LOTTE `BookingPages.tsx`):** Tăng từ `33px` lên `min-h-10 py-2` (`40px`).
- **Nút lọc phim (LUMIO & NEMA `PublicPages.tsx`):** Chuẩn hoá `h-[38px]` khớp hoàn toàn với input tìm kiếm.
