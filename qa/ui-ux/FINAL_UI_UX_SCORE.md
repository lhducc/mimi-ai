# Bảng Điểm UI/UX Tổng Hợp (Evidence-Based Final UI/UX Score)

Điểm được tính trung thực từ dữ liệu đo thực tế (`results-before.json` → `results-after.json`), không làm đẹp số liệu:

| Tiêu chí (Thang điểm) | LOTTE (Before → After) | LUMIO (Before → After) | NEMA (Before → After) |
|---|---:|---:|---:|
| Bố cục & Căn chỉnh (15) | 13 → 13 | 13 → 13 | 13 → 13 |
| Khoảng cách & Cân bằng thị giác (15) | 14 → 14 | 14 → 14 | 14 → 14 |
| Nhất quán thành phần (15) | 13 → 14 | 11 → 13 | 11 → 14 |
| Typography (10) | 10 → 10 | 10 → 10 | 10 → 10 |
| Màu sắc & Tương phản (10) | 8 → 9 | 8 → 8 | 10 → 10 |
| Responsive 8 Viewports (10) | 8 → 8 | 8 → 8 | 8 → 8 |
| Tương tác & Khả dụng UX (15) | 13 → 15 | 15 → 15 | 15 → 15 |
| Khả năng tiếp cận axe-core (10) | 6 → 6 | 6 → 8 | 8 → 10 |
| **TỔNG ĐIỂM (100)** | **85 → 89/100** | **85 → 89/100** | **89 → 94/100** |

## Các điểm tồn đọng đã ghi nhận rõ (chưa đạt tuyệt đối 95+ ở LOTTE/LUMIO)
1. **Admin Dashboard mobile overflow (cả 3 web):** Bảng `min-w-[600px]` trong `AdminDashboard` cần tách lớp `overflow-x-auto` vào wrapper riêng bên trong `<section className="card min-w-0">`.
2. **LOTTE Logo `label-content-name-mismatch` (62 views):** Do 2 thẻ `<span>LOTTE</span><span>Cinema</span>` ghép không có khoảng trắng trong DOM text so với `aria-label`. Bỏ `aria-label` thừa trên Logo sẽ xóa toàn bộ 62 cảnh báo này.
3. **Một số badge/text phụ còn dưới 4.5:1** trên LOTTE (9 views) và LUMIO (18 views, chủ yếu badge trạng thái hoặc chữ trên ảnh poster).
4. **NEMA Cinema đạt 94/100** với **0 vi phạm WCAG 2.1 AA**, **0 lỗi lệch chiều cao**, **0 lỗi console**, **0 ảnh hỏng** (chỉ còn tràn ngang bảng audit ở `/admin` trên mobile).
