# Sandbox cinema

Ba hệ thống rạp độc lập nằm trong `CGV/`, `CINESTAR/`, `LOTTE/`. Mỗi hệ thống giữ backend, frontend, dependencies và cấu hình riêng; không có Git repo lồng nhau.

Các đường dẫn trong hướng dẫn cinema cũ được tính từ thư mục `cinema/`. Chạy `cd cinema` từ gốc repository trước khi dùng các lệnh đó.

| Thành phần | Đường dẫn |
| --- | --- |
| CGV | [CGV/README.md](CGV/README.md), API 8089 |
| Cinestar | [CINESTAR/README.md](CINESTAR/README.md), API 8088 |
| Lotte | [LOTTE/README.md](LOTTE/README.md), API 8091 |
| Dữ liệu và SQL dump | [seed-data/README.md](seed-data/README.md), [khôi phục DB](seed-data/sql/README.md) |
| Đặc tả và hướng dẫn | [AI_CINEMA_PROJECTS_GUIDE.md](AI_CINEMA_PROJECTS_GUIDE.md), `docs/business/` |
| Báo cáo | `reports/`, `qa/ui-ux/` |

## Kết nối MiMi

MiMi vẫn nằm tại `../mimi-ai/`; không chạy npm của MiMi từ thư mục này. Vite của MiMi proxy `/partner-cinema/cinestar`, `/partner-cinema/cgv`, `/partner-cinema/lotte` tới API tương ứng. Backend voice đọc API tại localhost cùng các cổng trên. Dùng `MIMI_LIVE_PARTNER_CINEMA=0` ở tiến trình backend để tắt adapter HTTP khi cần kiểm thử fixture.

Adapter hiện chỉ đọc danh mục, lịch, sơ đồ ghế và bắp nước. MiMi chưa gọi API giữ ghế, đặt vé hoặc thanh toán của các sandbox. Catalog được nạp từ API sandbox không có nghĩa availability được giữ chỗ hoặc giao dịch đối tác thật đã được thực hiện.

Proxy Vite chỉ dùng khi chạy dev. Khi deploy phải cấu hình reverse proxy tương đương cho `/partner-cinema/*` và `/api/session` (WebSocket); build tĩnh riêng chưa đủ để dùng voice hoặc đọc API cinema.
