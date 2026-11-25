# Làm việc trong repository chung

- Mỗi service sở hữu code, dependencies, lockfile, cấu hình và tài liệu trong thư mục riêng. Không tạo repo Git lồng nhau.
- MiMi hiện nằm trong `mimi-ai/`. Trước khi sửa MiMi, đọc [hướng dẫn MiMi](mimi-ai/AGENTS.md) và [kiến trúc](mimi-ai/docs/architecture.md). Đường dẫn trong hướng dẫn MiMi tính từ `mimi-ai/`.
- Người dùng yêu cầu tắt ponytail; không tự áp dụng skill/workflow ponytail.
- Backend và voice thật chưa triển khai. Định hướng ở [voice architecture](mimi-ai/docs/voice-architecture.md) là kế hoạch, không phải khả năng đã tích hợp.
- Chạy lệnh MiMi từ `mimi-ai/`: `npm run check` và các test phù hợp. Giữ nguyên thay đổi đang có của người dùng.
