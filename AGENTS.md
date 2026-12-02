# Làm việc trong repository chung

- Mỗi service sở hữu code, dependencies, lockfile, cấu hình và tài liệu trong thư mục riêng. Không tạo repo Git lồng nhau.
- MiMi hiện nằm trong `mimi-ai/`. Trước khi sửa MiMi, đọc [hướng dẫn MiMi](mimi-ai/AGENTS.md) và [kiến trúc](mimi-ai/docs/architecture.md). Đường dẫn trong hướng dẫn MiMi tính từ `mimi-ai/`.
- Người dùng yêu cầu tắt ponytail; không tự áp dụng skill/workflow ponytail.
- Backend nghiệp vụ local đã triển khai theo [backend nghiệp vụ](mimi-ai/docs/backend-business.md); FE vẫn dùng demo local và chưa nối API này. Voice end-to-end, đối tác và thanh toán thật chưa tích hợp. Phân biệt khả năng đã kiểm thử với định hướng trong [voice architecture](mimi-ai/docs/voice-architecture.md).
- Chạy lệnh MiMi từ `mimi-ai/`: `npm run check` và các test phù hợp. Giữ nguyên thay đổi đang có của người dùng.
- Cập nhật 02/12/2026: Highlands/FUTA đã tích hợp sandbox và UI theo ngữ cảnh, có kiểm thử DeepSeek/voice tổng hợp. Xem `mimi-ai/docs/highlands-futa-integration.md` để biết phạm vi thực tế; không suy thành auth đối tác, mic người thật hoặc thanh toán production đã hoàn tất.

## Bố cục cinema — 02/12/2026

- Sandbox CGV/CINESTAR/LOTTE và các tài liệu/seed/QA liên quan nằm trong `cinema/`. Xem `cinema/README.md`; đường dẫn trong tài liệu cinema cũ tính từ thư mục này. MiMi vẫn nằm riêng tại `mimi-ai/`.
- MiMi đã có adapter đọc API cinema sandbox; không suy ra đã nối API giữ ghế, đặt vé hay thanh toán.
