# Báo Cáo Căn Chỉnh & Bố Cục (Layout & Alignment Report)

Đo trực tiếp bounding-box trên DOM thật ở tất cả 77 route. Phát hiện các sai lệch chiều cao `1–6px` giữa các phần tử anh em cùng hàng và tràn ngang bố cục:

| Ứng dụng | Lệch chiều cao 1–6px (Before → After) | Tràn ngang >1px (Before → After) | Control bị cắt chữ (Before → After) |
|---|---|---|---|
| **LOTTE Cinema** | 0 → **0** | 4 → 4 | 0 → **0** |
| **LUMIO Cinema** | 4 → **0** | 4 → 4 | 0 → **0** |
| **NEMA Cinema** | 5 → **0** | 5 → 5 | 0 → **0** |

## Chi tiết lỗi căn chỉnh đã khắc phục

- **LUMIO & NEMA (`/movies`, viewport 1920/1440/1280/1024):** Nhóm nút lọc (`button.rounded-full.border`, đo thực tế `34px`) lệch `4px` so với ô tìm kiếm `#movie-q` (`38px`) trong cùng `div.mb-6.flex`. Đã đồng bộ lên `h-[38px]` → **0 lỗi lệch chiều cao** trên cả 3 ứng dụng.
- **Admin Sidebar (`/admin`, mobile/tablet):** Thêm `min-w-0` cho `<nav>` trong `AdminLayout` trên cả 3 ứng dụng để tránh grid track giãn theo chiều rộng danh sách tab. Các bảng `min-w-[600px]` trong `AdminDashboard` vẫn ghi nhận tràn trên mobile (`360–390px`) do phần tử `<section>` chứa bảng nằm trực tiếp trong grid — ghi nhận ở mục tồn đọng để bọc riêng lớp `overflow-x-auto` quanh `<table>` ở vòng kế tiếp.
