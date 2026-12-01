# Làm việc trong repository chung

- Mỗi service sở hữu code, dependencies, lockfile, cấu hình và tài liệu trong thư mục riêng. Không tạo repo Git lồng nhau.
- MiMi hiện nằm trong `mimi-ai/`. Trước khi sửa MiMi, đọc [hướng dẫn MiMi](mimi-ai/AGENTS.md) và [kiến trúc](mimi-ai/docs/architecture.md). Đường dẫn trong hướng dẫn MiMi tính từ `mimi-ai/`.
- Người dùng yêu cầu tắt ponytail; không tự áp dụng skill/workflow ponytail.
- Backend nghiệp vụ local đã triển khai theo [backend nghiệp vụ](mimi-ai/docs/backend-business.md); FE vẫn dùng demo local và chưa nối API này. Voice end-to-end, đối tác và thanh toán thật chưa tích hợp. Phân biệt khả năng đã kiểm thử với định hướng trong [voice architecture](mimi-ai/docs/voice-architecture.md).
- Chạy lệnh MiMi từ `mimi-ai/`: `npm run check` và các test phù hợp. Giữ nguyên thay đổi đang có của người dùng.
